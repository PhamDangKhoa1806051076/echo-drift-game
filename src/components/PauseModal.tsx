import type { GameSettings, GameSnapshot } from '../game/types';
import { SettingsPanel } from './SettingsScreen';

interface PauseModalProps {
  snapshot: GameSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onChangeSettings: (patch: Partial<GameSettings>) => void;
}

export function PauseModal({
  snapshot,
  onResume,
  onRestart,
  onMenu,
  onChangeSettings,
}: PauseModalProps) {
  return (
    <div className="overlay overlay--open-scrim">
      <div className="pause-open">
        <div className="end-eyebrow">TẠM DỪNG</div>
        <h2 className="end-title">Nghỉ tay chút nhé</h2>

        <SettingsPanel snapshot={snapshot} onChange={onChangeSettings} />

        <div className="end-actions-row">
          <button className="open-cta open-cta--primary" onClick={onResume}>
            <span>TIẾP TỤC</span>
            <kbd>P / Esc</kbd>
          </button>
        </div>

        <div className="end-links-row">
          <button className="text-toggle" onClick={onRestart}>
            ↻ Chơi lại từ đầu
          </button>
          <span className="toggle-dot">·</span>
          <button className="text-toggle" onClick={onMenu}>
            Về màn hình chính
          </button>
        </div>
      </div>
    </div>
  );
}
