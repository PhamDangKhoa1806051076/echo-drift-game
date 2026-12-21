import type { GameSnapshot } from '../game/types';
import { formatTime } from './format';

interface EndScreenProps {
  snapshot: GameSnapshot;
  onRestart: () => void;
  onContinueEndless: () => void;
  onMenu: () => void;
}

export function EndScreen({
  snapshot,
  onRestart,
  onContinueEndless,
  onMenu,
}: EndScreenProps) {
  const isVictory = snapshot.phase === 'victory';

  return (
    <div className="overlay overlay--dim">
      <div className={`dialog-card ${isVictory ? 'dialog-card--victory' : 'dialog-card--gameover'}`}>
        <div className="dialog-eyebrow">
          {isVictory ? 'HOÀN THÀNH SỨ MỆNH' : 'HỆ THỐNG NGỪNG HOẠT ĐỘNG'}
        </div>
        <h2 className="dialog-title">
          {isVictory ? 'CHIẾN THẮNG!' : 'GAME OVER'}
        </h2>

        {snapshot.isNewRecord && (
          <div className="new-record-badge">★ KỶ LỤC ĐIỂM MỚI</div>
        )}

        <div className="end-stats-grid">
          <div className="end-stat">
            <span>Điểm số</span>
            <strong className="mono">{snapshot.score.toLocaleString()}</strong>
          </div>
          <div className="end-stat">
            <span>Thời gian</span>
            <strong className="mono">{formatTime(snapshot.time)}</strong>
          </div>
          <div className="end-stat">
            <span>Quái đã hạ</span>
            <strong className="mono">{snapshot.kills}</strong>
          </div>
          <div className="end-stat">
            <span>Mảnh Linh Hồn</span>
            <strong className="mono end-shard-gain">
              +{snapshot.lastRunShards.toLocaleString()} ◈
            </strong>
          </div>
        </div>

        <div className="end-record-line">
          Tổng Mảnh Hồn: <strong className="mono">{snapshot.soulShards.toLocaleString()} ◈</strong>
          {' · '}
          Kỷ lục: <strong className="mono">{snapshot.highScore.toLocaleString()}</strong>
        </div>

        <div className="dialog-actions">
          {isVictory && (
            <button
              className="btn btn--endless btn--full"
              onClick={onContinueEndless}
            >
              TIẾP TỤC ENDLESS
            </button>
          )}
          <button className="btn btn--primary btn--full" onClick={onRestart}>
            <span>CHƠI LẠI</span>
            <kbd>Enter</kbd>
          </button>
          <button className="btn btn--subtle btn--full" onClick={onMenu}>
            Về màn hình chính (Đền Cổ)
          </button>
        </div>
      </div>
    </div>
  );
}
