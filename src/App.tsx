import { useEffect, useRef, useState } from 'react';
import { EndScreen } from './components/EndScreen';
import { HeroSelectScreen } from './components/HeroSelectScreen';
import { Hud } from './components/Hud';
import { MapSelectScreen } from './components/MapSelectScreen';
import { PauseModal } from './components/PauseModal';
import { ShrineScreen } from './components/ShrineScreen';
import { StartScreen } from './components/StartScreen';
import { UpgradeModal } from './components/UpgradeModal';
import { GameEngine } from './game/engine';
import type {
  DungeonMapId,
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

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const engine = new GameEngine(canvas, container, {
      onSnapshot: (next) => setSnapshot(next),
    });
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStart = () => engineRef.current?.startNewRun();
  const handleContinueEndless = () => engineRef.current?.continueEndless();
  const handleMenu = () => engineRef.current?.returnToMenu();
  const handleOpenHeroes = () => engineRef.current?.setPhase('heroes');
  const handleOpenMaps = () => engineRef.current?.setPhase('maps');
  const handleOpenShrine = () => engineRef.current?.setPhase('shrine');
  const handlePauseToggle = () => {
    const engine = engineRef.current;
    if (!engine || !snapshot) return;
    engine.setPaused(snapshot.phase !== 'paused');
  };
  const handleToggleMute = () => engineRef.current?.toggleMute();
  const handleToggleBgm = () => engineRef.current?.toggleBgmMute();
  const handleToggleAimMode = () => engineRef.current?.toggleAimMode();
  const handleToggleShake = () => engineRef.current?.toggleScreenShake();
  const handleToggleDamageNumbers = () =>
    engineRef.current?.toggleDamageNumbers();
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

  return (
    <div
      ref={containerRef}
      className={`game-shell ${
        snapshot?.phase === 'playing' && snapshot.aimMode === 'mouse'
          ? 'game-shell--aiming'
          : ''
      }`}
    >
      <canvas ref={canvasRef} className="game-canvas" />

      {snapshot?.phase === 'menu' && (
        <StartScreen
          snapshot={snapshot}
          onStart={handleStart}
          onOpenHeroes={handleOpenHeroes}
          onOpenMaps={handleOpenMaps}
          onOpenShrine={handleOpenShrine}
          onToggleMute={handleToggleMute}
          onToggleBgm={handleToggleBgm}
          onToggleAimMode={handleToggleAimMode}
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

      {snapshot &&
        (snapshot.phase === 'playing' ||
          snapshot.phase === 'paused' ||
          snapshot.phase === 'levelup') && (
          <Hud
            snapshot={snapshot}
            onTogglePause={handlePauseToggle}
            onToggleMute={handleToggleMute}
            onToggleBgm={handleToggleBgm}
            onToggleAimMode={handleToggleAimMode}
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
          onToggleMute={handleToggleMute}
          onToggleBgm={handleToggleBgm}
          onToggleAimMode={handleToggleAimMode}
          onToggleShake={handleToggleShake}
          onToggleDamageNumbers={handleToggleDamageNumbers}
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
          />
        )}
    </div>
  );
}

export default App;
