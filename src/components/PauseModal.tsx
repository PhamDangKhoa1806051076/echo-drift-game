import type { GameSnapshot } from '../game/types';

interface PauseModalProps {
  snapshot: GameSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onToggleAimMode: () => void;
  onToggleShake: () => void;
  onToggleDamageNumbers: () => void;
}

export function PauseModal({
  snapshot,
  onResume,
  onRestart,
  onMenu,
  onToggleMute,
  onToggleBgm,
  onToggleAimMode,
  onToggleShake,
  onToggleDamageNumbers,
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
              SFX: <strong>{snapshot.muted ? 'Tắt' : 'Bật'}</strong>
            </button>
          </div>

          <div className="menu-secondary-row">
            <button className="btn btn--ghost" onClick={onToggleBgm}>
              Nhạc nền: <strong>{snapshot.bgmMuted ? 'Tắt' : 'Bật'}</strong>
            </button>
            <button className="btn btn--ghost" onClick={onToggleShake}>
              Rung màn: <strong>{snapshot.screenShake ? 'Bật' : 'Tắt'}</strong>
            </button>
          </div>

          <button className="btn btn--ghost btn--full" onClick={onToggleDamageNumbers}>
            Số sát thương:{' '}
            <strong>{snapshot.showDamageNumbers ? 'Hiện' : 'Ẩn'}</strong>
          </button>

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
