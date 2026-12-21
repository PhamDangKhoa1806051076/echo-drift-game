import type { AimMode, GameSnapshot } from '../game/types';
import { formatTime } from './format';

interface StartScreenProps {
  snapshot: GameSnapshot;
  onStart: () => void;
  onToggleMute: () => void;
  onToggleAimMode: (mode?: AimMode) => void;
}

export function StartScreen({
  snapshot,
  onStart,
  onToggleMute,
  onToggleAimMode,
}: StartScreenProps) {
  return (
    <div className="overlay overlay--menu">
      <div className="menu-card">
        <div className="menu-hero-badge">
          <img
            src="/assets/player.png"
            alt="Chrono Ranger"
            className="menu-hero-img"
          />
        </div>
        <div className="menu-eyebrow">ASHEN RUINS · 2D ACTION ROGUELITE</div>
        <h1 className="menu-title">
          ECHO <span>DRIFT</span>
        </h1>
        <p className="menu-tagline">
          Hóa thân thành <strong>Chrono Ranger</strong> giữa sân đá tàn tích cổ.
          Lướt để để lại <strong>Bóng Echo</strong>, nhại đòn đánh và giải phóng
          dư chấn thời gian quét sạch bầy quái.
        </p>

        <div className="menu-actions">
          <button className="btn btn--primary" onClick={onStart}>
            <span>BẮT ĐẦU CHƠI</span>
            <kbd>Enter</kbd>
          </button>

          <div className="menu-secondary-row">
            <button
              className="btn btn--ghost"
              onClick={() => onToggleAimMode()}
              title="Đổi chế độ ngắm bắn"
            >
              Ngắm: <strong>{snapshot.aimMode === 'auto' ? 'Tự động' : 'Theo chuột'}</strong>
            </button>
            <button
              className="btn btn--ghost"
              onClick={onToggleMute}
              title="Bật/tắt âm thanh"
            >
              Âm thanh: <strong>{snapshot.muted ? 'Tắt' : 'Bật'}</strong>
            </button>
          </div>
        </div>

        <div className="controls-strip">
          <span>
            <kbd>WASD</kbd> Di chuyển
          </span>
          <span>
            <kbd>SPACE</kbd> Echo Dash
          </span>
          <span>
            <kbd>1-3</kbd> Chọn thẻ
          </span>
          <span>
            <kbd>P</kbd> Tạm dừng
          </span>
        </div>

        {(snapshot.highScore > 0 || snapshot.wins > 0) && (
          <div className="menu-records">
            <div>
              <span className="record-label">Kỷ lục điểm</span>
              <strong className="record-value">
                {snapshot.highScore.toLocaleString()}
              </strong>
            </div>
            <div>
              <span className="record-label">Thời gian tốt nhất</span>
              <strong className="record-value">
                {formatTime(snapshot.bestTime)}
              </strong>
            </div>
            <div>
              <span className="record-label">Chiến thắng</span>
              <strong className="record-value">{snapshot.wins}</strong>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
