import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { EndScreen } from './components/EndScreen';
import { Hud } from './components/Hud';
import { PauseModal } from './components/PauseModal';
import { RelicModal } from './components/RelicModal';
import { StartScreen } from './components/StartScreen';
import { UpgradeModal } from './components/UpgradeModal';
import { loadGameImages } from './game/assets';
import type { CloudAuthState } from './game/cloud';
import { listRuns, setRunSavedListener } from './game/database';
import { GameEngine } from './game/engine';
import { loadSave, persistSave, setSavePersistedListener } from './game/storage';
import { isCloudConfigured } from './game/supabase';
import type {
  DungeonMapId,
  GameSettings,
  GameSnapshot,
  HeroClassId,
  MetaUpgradeId,
  RelicId,
  UpgradeId,
} from './game/types';

// Lazy-load secondary screens so the initial boot bundle stays lean
const HeroSelectScreen = lazy(() =>
  import('./components/HeroSelectScreen').then((m) => ({
    default: m.HeroSelectScreen,
  }))
);
const MapSelectScreen = lazy(() =>
  import('./components/MapSelectScreen').then((m) => ({
    default: m.MapSelectScreen,
  }))
);
const ShrineScreen = lazy(() =>
  import('./components/ShrineScreen').then((m) => ({
    default: m.ShrineScreen,
  }))
);
const RecordsScreen = lazy(() =>
  import('./components/RecordsScreen').then((m) => ({
    default: m.RecordsScreen,
  }))
);
const SettingsScreen = lazy(() =>
  import('./components/SettingsScreen').then((m) => ({
    default: m.SettingsScreen,
  }))
);

type CloudModule = typeof import('./game/cloud');
let cloudPromise: Promise<CloudModule> | null = null;
function loadCloud(): Promise<CloudModule> {
  cloudPromise ??= import('./game/cloud');
  return cloudPromise;
}

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [cloudState, setCloudState] = useState<CloudAuthState>({
    configured: isCloudConfigured,
    user: null,
    displayName: 'Lữ Khách',
    syncing: false,
    lastSyncedAt: null,
    lastError: null,
  });

  const syncWithCloud = useCallback(
    async (user: import('@supabase/supabase-js').User) => {
      const engine = engineRef.current;
      if (!engine) return;
      const cloud = await loadCloud();
      setCloudState((prev) => ({ ...prev, user, syncing: true, lastError: null }));
      try {
        const remote = await cloud.fetchCloudProfile(user.id);
        const fallbackName =
          (typeof user.user_metadata?.display_name === 'string' &&
            user.user_metadata.display_name) ||
          user.email?.split('@')[0] ||
          'Lữ Khách';
        const displayName = remote?.display_name || fallbackName;
        cloud.setActiveCloudIdentity(user, displayName);

        const local = engine.getSave();
        const merged = remote ? cloud.mergeSaveWithCloud(local, remote) : local;
        engine.applyCloudSave(merged);
        persistSave(merged);
        const pushRes = await cloud.pushProfileNow(merged, displayName);
        const runs = await listRuns().catch(() => []);
        await cloud.syncLocalRunsToCloud(runs);

        setCloudState({
          configured: isCloudConfigured,
          user,
          displayName,
          syncing: false,
          lastSyncedAt: pushRes.ok ? Date.now() : null,
          lastError: pushRes.error,
        });
      } catch (err) {
        setCloudState((prev) => ({
          ...prev,
          syncing: false,
          lastError: err instanceof Error ? err.message : 'Lỗi đồng bộ cloud.',
        }));
      }
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let cancelled = false;
    let unsubAuth: (() => void) | null = null;

    // Load save first so progressive asset loader prioritizes the chosen hero sprite
    void loadSave().then(async (save) => {
      if (cancelled) return;
      const images = await loadGameImages(save.selectedClass, () => {
        if (!cancelled) engineRef.current?.refreshSprites();
      });
      if (cancelled) return;

      engineRef.current = new GameEngine(canvas, container, images, save, {
        onSnapshot: setSnapshot,
      });

      // Defer Supabase download until after the first frame paints
      if (isCloudConfigured) {
        const cloud = await loadCloud();
        if (cancelled) return;
        setSavePersistedListener((data) => cloud.queueProfileSync(data));
        setRunSavedListener((run) => {
          void cloud.pushRunToCloud(run).catch(() => {
            // Offline or signed out — run remains safely in IndexedDB
          });
        });
        unsubAuth = cloud.onCloudAuthChange((user) => {
          if (!user) {
            cloud.setActiveCloudIdentity(null);
            setCloudState((prev) => ({
              ...prev,
              user: null,
              displayName: 'Lữ Khách',
              syncing: false,
              lastError: null,
            }));
          }
        });
        const user = await cloud.restoreCloudUser();
        if (!cancelled && user) {
          void syncWithCloud(user);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubAuth?.();
      setSavePersistedListener(null);
      setRunSavedListener(null);
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [syncWithCloud]);

  const handleStart = () => engineRef.current?.startNewRun('standard');
  const handleStartDaily = () => engineRef.current?.startNewRun('daily');
  const handleContinueEndless = () => engineRef.current?.continueEndless();
  const handleMenu = () => engineRef.current?.returnToMenu();
  const handleOpenHeroes = () => engineRef.current?.setPhase('heroes');
  const handleOpenMaps = () => engineRef.current?.setPhase('maps');
  const handleOpenShrine = () => engineRef.current?.setPhase('shrine');
  const handleOpenRecords = () => engineRef.current?.setPhase('records');
  const handleOpenSettings = () => engineRef.current?.setPhase('settings');
  const handlePauseToggle = () => {
    const engine = engineRef.current;
    if (!engine || !snapshot) return;
    engine.setPaused(snapshot.phase !== 'paused');
  };
  const handleChangeSettings = (patch: Partial<GameSettings>) =>
    engineRef.current?.updateSettings(patch);
  const handleSelectClass = (id: HeroClassId) =>
    engineRef.current?.selectHeroClass(id);
  const handleUnlockClass = (id: HeroClassId) =>
    engineRef.current?.unlockHeroClass(id);
  const handleSelectMap = (id: DungeonMapId) =>
    engineRef.current?.selectMap(id);
  const handleBuyMeta = (id: MetaUpgradeId) =>
    engineRef.current?.buyMetaUpgrade(id);
  const handleResetMeta = () => engineRef.current?.resetMetaUpgrades();
  const handleSelectUpgrade = (id: UpgradeId) =>
    engineRef.current?.selectUpgrade(id);
  const handleSelectRelic = (id: RelicId) =>
    engineRef.current?.selectRelic(id);
  const handleSkipRelic = () => engineRef.current?.skipRelic();
  const handleReroll = () => engineRef.current?.rerollUpgrades();
  const handleTriggerSkill = () => engineRef.current?.triggerSignatureSkill();
  const handleActivateOverdrive = () =>
    engineRef.current?.activateOverdrive();

  const handleCloudSignIn = async (email: string, password: string) => {
    const cloud = await loadCloud();
    const { user, error } = await cloud.signInCloud(email, password);
    if (error) return error;
    if (user) await syncWithCloud(user);
    return null;
  };

  const handleCloudSignUp = async (
    email: string,
    password: string,
    displayName: string
  ) => {
    const cloud = await loadCloud();
    const { user, needsEmailConfirm, error } = await cloud.signUpCloud(
      email,
      password,
      displayName
    );
    if (error) return { error, note: null };
    if (needsEmailConfirm) {
      return {
        error: null,
        note: 'Đã gửi email xác nhận — kiểm tra hộp thư rồi đăng nhập nhé!',
      };
    }
    if (user) await syncWithCloud(user);
    return { error: null, note: null };
  };

  const handleCloudSignOut = async () => {
    const cloud = await loadCloud();
    await cloud.signOutCloud();
  };

  const handleCloudRename = async (name: string) => {
    const engine = engineRef.current;
    if (!engine) return 'Game chưa sẵn sàng.';
    const cloud = await loadCloud();
    const res = await cloud.renameCloudPlayer(name, engine.getSave());
    if (res.ok) {
      setCloudState((prev) => ({ ...prev, displayName: res.displayName }));
      return null;
    }
    return res.error ?? 'Không đổi tên được.';
  };

  const handleCloudSyncNow = async () => {
    if (cloudState.user) await syncWithCloud(cloudState.user);
  };

  const aiming =
    snapshot?.phase === 'playing' && snapshot.aimMode === 'mouse';
  const brightness = snapshot?.brightness ?? 1;

  return (
    <div
      ref={containerRef}
      className={`game-shell ${aiming ? 'game-shell--aiming' : ''} ${
        brightness !== 1 ? 'game-shell--tuned' : ''
      }`}
      style={{ ['--brightness' as string]: brightness }}
    >
      <canvas ref={canvasRef} className="game-canvas" />

      {!snapshot && <div className="loading-screen">Đang tải…</div>}

      {snapshot?.phase === 'menu' && (
        <StartScreen
          snapshot={snapshot}
          onStart={handleStart}
          onStartDaily={handleStartDaily}
          onOpenHeroes={handleOpenHeroes}
          onOpenMaps={handleOpenMaps}
          onOpenShrine={handleOpenShrine}
          onOpenRecords={handleOpenRecords}
          onOpenSettings={handleOpenSettings}
        />
      )}

      <Suspense fallback={null}>
        {snapshot?.phase === 'heroes' && (
          <HeroSelectScreen
            snapshot={snapshot}
            onSelectHero={handleSelectClass}
            onUnlockHero={handleUnlockClass}
            onBack={handleMenu}
            onContinueToMaps={handleOpenMaps}
          />
        )}

        {snapshot?.phase === 'maps' && (
          <MapSelectScreen
            snapshot={snapshot}
            onSelectMap={handleSelectMap}
            onStart={handleStart}
            onBack={handleOpenHeroes}
          />
        )}

        {snapshot?.phase === 'shrine' && (
          <ShrineScreen
            snapshot={snapshot}
            onBuyMeta={handleBuyMeta}
            onResetMeta={handleResetMeta}
            onStart={handleStart}
            onBack={handleMenu}
          />
        )}

        {snapshot?.phase === 'records' && (
          <RecordsScreen snapshot={snapshot} onBack={handleMenu} />
        )}

        {snapshot?.phase === 'settings' && (
          <SettingsScreen
            snapshot={snapshot}
            onChange={handleChangeSettings}
            onBack={handleMenu}
            cloud={{
              state: cloudState,
              onSignIn: handleCloudSignIn,
              onSignUp: handleCloudSignUp,
              onSignOut: handleCloudSignOut,
              onRename: handleCloudRename,
              onSyncNow: handleCloudSyncNow,
            }}
          />
        )}
      </Suspense>

      {snapshot &&
        (snapshot.phase === 'playing' ||
          snapshot.phase === 'paused' ||
          snapshot.phase === 'levelup' ||
          snapshot.phase === 'relic') && (
          <Hud
            snapshot={snapshot}
            onTogglePause={handlePauseToggle}
            onTriggerSkill={handleTriggerSkill}
            onActivateOverdrive={handleActivateOverdrive}
          />
        )}

      {snapshot?.phase === 'levelup' && (
        <UpgradeModal
          level={snapshot.level}
          choices={snapshot.upgradeChoices}
          rerollsLeft={snapshot.rerollsLeft}
          onSelect={handleSelectUpgrade}
          onReroll={handleReroll}
        />
      )}

      {snapshot?.phase === 'relic' && (
        <RelicModal
          choices={snapshot.relicChoices}
          onSelect={handleSelectRelic}
          onSkip={handleSkipRelic}
        />
      )}

      {snapshot?.phase === 'paused' && (
        <PauseModal
          snapshot={snapshot}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={handleStart}
          onMenu={handleMenu}
          onChangeSettings={handleChangeSettings}
        />
      )}

      {snapshot &&
        (snapshot.phase === 'gameover' || snapshot.phase === 'victory') && (
          <EndScreen
            snapshot={snapshot}
            onRestart={handleStart}
            onContinueEndless={handleContinueEndless}
            onMenu={handleMenu}
            onOpenShrine={handleOpenShrine}
            onOpenRecords={handleOpenRecords}
          />
        )}
    </div>
  );
}

export default App;
