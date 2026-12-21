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
    <div className="overlay overlay--open-scrim">
      <div className="pause-open">
        <div className="end-eyebrow">TẠM DỪNG</div>
        <h2 className="end-title">Nghỉ tay chút nhé</h2>

        <div className="pause-settings-list">
          <button className="pause-setting-row" onClick={onToggleAimMode}>
            <span>Chế độ ngắm</span>
            <strong>{snapshot.aimMode === 'auto' ? 'Tự động' : 'Theo chuột'}</strong>
          </button>
          <button className="pause-setting-row" onClick={onToggleMute}>
            <span>Hiệu ứng âm thanh (SFX)</span>
            <strong>{snapshot.muted ? 'Tắt' : 'Bật'}</strong>
          </button>
          <button className="pause-setting-row" onClick={onToggleBgm}>
            <span>Nhạc nền (BGM)</span>
            <strong>{snapshot.bgmMuted ? 'Tắt' : 'Bật'}</strong>
          </button>
          <button className="pause-setting-row" onClick={onToggleShake}>
            <span>Rung màn hình</span>
            <strong>{snapshot.screenShake ? 'Bật' : 'Tắt'}</strong>
          </button>
          <button className="pause-setting-row" onClick={onToggleDamageNumbers}>
            <span>Số sát thương</span>
            <strong>{snapshot.showDamageNumbers ? 'Hiện' : 'Ẩn'}</strong>
          </button>
        </div>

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
