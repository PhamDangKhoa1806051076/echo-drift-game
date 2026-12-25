import { useCallback, useEffect, useRef, useState } from 'react';
import { EndScreen } from './components/EndScreen';
import { HeroSelectScreen } from './components/HeroSelectScreen';
import { Hud } from './components/Hud';
import { MapSelectScreen } from './components/MapSelectScreen';
import { PauseModal } from './components/PauseModal';
import { RecordsScreen } from './components/RecordsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { ShrineScreen } from './components/ShrineScreen';
import { StartScreen } from './components/StartScreen';
import { UpgradeModal } from './components/UpgradeModal';
import { loadGameImages } from './game/assets';
import {
  fetchCloudProfile,
  mergeSaveWithCloud,
  onCloudAuthChange,
  pushProfileNow,
  renameCloudPlayer,
  restoreCloudUser,
  setActiveCloudIdentity,
  signInCloud,
  signOutCloud,
  signUpCloud,
  syncLocalRunsToCloud,
} from './game/cloud';
import type { CloudAuthState } from './game/cloud';
import { listRuns } from './game/database';
import { GameEngine } from './game/engine';
import { loadSave, persistSave } from './game/storage';
import { isCloudConfigured } from './game/supabase';
import type {
  DungeonMapId,
  GameSettings,
  GameSnapshot,
  HeroClassId,
  MetaUpgradeId,
  UpgradeId,
} from './game/types';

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

  const syncWithCloud = useCallback(async (user: import('@supabase/supabase-js').User) => {
    const engine = engineRef.current;
    if (!engine) return;
    setCloudState((prev) => ({ ...prev, user, syncing: true, lastError: null }));
    try {
      const remote = await fetchCloudProfile(user.id);
      const fallbackName =
        (typeof user.user_metadata?.display_name === 'string' &&
          user.user_metadata.display_name) ||
        user.email?.split('@')[0] ||
        'Lữ Khách';
      const displayName = remote?.display_name || fallbackName;
      setActiveCloudIdentity(user, displayName);

      const local = engine.getSave();
      const merged = remote ? mergeSaveWithCloud(local, remote) : local;
      engine.applyCloudSave(merged);
      persistSave(merged);
      const pushRes = await pushProfileNow(merged, displayName);
      const runs = await listRuns().catch(() => []);
      await syncLocalRunsToCloud(runs);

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
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let cancelled = false;
    void Promise.all([loadGameImages(), loadSave()]).then(([images, save]) => {
      if (cancelled) return;
      engineRef.current = new GameEngine(canvas, container, images, save, {
        onSnapshot: setSnapshot,
      });
      if (isCloudConfigured) {
        void restoreCloudUser().then((user) => {
          if (!cancelled && user) {
            void syncWithCloud(user);
          }
        });
      }
    });

    const unsub = onCloudAuthChange((user) => {
      if (!user) {
        setActiveCloudIdentity(null);
        setCloudState((prev) => ({
          ...prev,
          user: null,
          displayName: 'Lữ Khách',
          syncing: false,
          lastError: null,
        }));
      }
    });

    return () => {
      cancelled = true;
      unsub();
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [syncWithCloud]);

  const handleStart = () => engineRef.current?.startNewRun();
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
  const handleReroll = () => engineRef.current?.rerollUpgrades();
  const handleTriggerSkill = () => engineRef.current?.triggerSignatureSkill();
  const handleActivateOverdrive = () =>
    engineRef.current?.activateOverdrive();

  const handleCloudSignIn = async (email: string, password: string) => {
    const { user, error } = await signInCloud(email, password);
    if (error) return error;
    if (user) await syncWithCloud(user);
    return null;
  };

  const handleCloudSignUp = async (
    email: string,
    password: string,
    displayName: string
  ) => {
    const { user, needsEmailConfirm, error } = await signUpCloud(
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
    await signOutCloud();
  };

  const handleCloudRename = async (name: string) => {
    const engine = engineRef.current;
    if (!engine) return 'Game chưa sẵn sàng.';
    const res = await renameCloudPlayer(name, engine.getSave());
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
          onOpenHeroes={handleOpenHeroes}
          onOpenMaps={handleOpenMaps}
          onOpenShrine={handleOpenShrine}
          onOpenRecords={handleOpenRecords}
          onOpenSettings={handleOpenSettings}
        />
      )}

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

      {snapshot &&
        (snapshot.phase === 'playing' ||
          snapshot.phase === 'paused' ||
          snapshot.phase === 'levelup') && (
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
