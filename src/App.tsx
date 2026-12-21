import { useEffect, useRef, useState } from 'react';
import { EndScreen } from './components/EndScreen';
import { Hud } from './components/Hud';
import { PauseModal } from './components/PauseModal';
import { StartScreen } from './components/StartScreen';
import { UpgradeModal } from './components/UpgradeModal';
import { GameEngine } from './game/engine';
import type { GameSnapshot, UpgradeId } from './game/types';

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
  const handlePauseToggle = () => {
    const engine = engineRef.current;
    if (!engine || !snapshot) return;
    engine.setPaused(snapshot.phase !== 'paused');
  };
  const handleToggleMute = () => engineRef.current?.toggleMute();
  const handleToggleAimMode = () => engineRef.current?.toggleAimMode();
  const handleSelectUpgrade = (id: UpgradeId) =>
    engineRef.current?.selectUpgrade(id);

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
          onToggleMute={handleToggleMute}
          onToggleAimMode={handleToggleAimMode}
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
            onToggleAimMode={handleToggleAimMode}
          />
        )}

      {snapshot?.phase === 'levelup' && (
        <UpgradeModal
          level={snapshot.level}
          choices={snapshot.upgradeChoices}
          onSelect={handleSelectUpgrade}
        />
      )}

      {snapshot?.phase === 'paused' && (
        <PauseModal
          snapshot={snapshot}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={handleStart}
          onMenu={handleMenu}
          onToggleMute={handleToggleMute}
          onToggleAimMode={handleToggleAimMode}
        />
      )}

      {snapshot &&
        (snapshot.phase === 'gameover' || snapshot.phase === 'victory') && (
          <EndScreen
            snapshot={snapshot}
            onRestart={handleStart}
            onContinueEndless={handleContinueEndless}
            onMenu={handleMenu}
          />
        )}
    </div>
  );
}

export default App;
