import type { GameSnapshot } from '../game/types';

interface PauseModalProps {
  snapshot: GameSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onToggleMute: () => void;
  onToggleAimMode: () => void;
}

export function PauseModal({
  snapshot,
  onResume,
  onRestart,
  onMenu,
  onToggleMute,
  onToggleAimMode,
}: PauseModalProps) {
  return (
    <div className="overlay overlay--dim">
      <div className="dialog-card">
        <div className="dialog-eyebrow">TẠM DỪNG</div>
        <h2 className="dialog-title">Nghỉ tay chút nhé</h2>

        <div className="dialog-actions">
          <button className="btn btn--primary btn--full" onClick={onResume}>
            <span>TIẾP TỤC</span>
            <kbd>P / Esc</kbd>
          </button>

          <div className="menu-secondary-row">
            <button className="btn btn--ghost" onClick={onToggleAimMode}>
              Ngắm: <strong>{snapshot.aimMode === 'auto' ? 'Tự động' : 'Chuột'}</strong>
            </button>
            <button className="btn btn--ghost" onClick={onToggleMute}>
              Âm thanh: <strong>{snapshot.muted ? 'Tắt' : 'Bật'}</strong>
            </button>
          </div>

          <button className="btn btn--secondary btn--full" onClick={onRestart}>
            Chơi lại từ đầu
          </button>
          <button className="btn btn--subtle btn--full" onClick={onMenu}>
            Về màn hình chính
          </button>
        </div>
      </div>
    </div>
  );
}
