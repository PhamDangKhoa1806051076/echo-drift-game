import type { GameSnapshot } from '../game/types';
import { formatTime } from './format';

interface EndScreenProps {
  snapshot: GameSnapshot;
  onRestart: () => void;
  onContinueEndless: () => void;
  onMenu: () => void;
  onOpenShrine: () => void;
  onOpenRecords: () => void;
}

export function EndScreen({
  snapshot,
  onRestart,
  onContinueEndless,
  onMenu,
  onOpenShrine,
  onOpenRecords,
}: EndScreenProps) {
  const isVictory = snapshot.phase === 'victory';

  return (
    <div className="overlay overlay--open-scrim">
      <div className="end-open">
        <div
          className={`end-eyebrow ${isVictory ? 'end-eyebrow--victory' : 'end-eyebrow--defeat'}`}
        >
          {isVictory ? 'HOÀN THÀNH SỨ MỆNH' : 'HỆ THỐNG NGỪNG HOẠT ĐỘNG'}
        </div>
        <h2 className="end-title">
          {isVictory ? 'CHIẾN THẮNG!' : 'GAME OVER'}
        </h2>

        {snapshot.isNewRecord && (
          <div className="new-record-line">★ KỶ LỤC ĐIỂM MỚI</div>
        )}

        {/* Open hairline-divided stats strip — no heavy 4 nested boxes */}
        <div className="end-stats-strip">
          <div className="end-stat-open">
            <span>Điểm số</span>
            <strong className="mono">{snapshot.score.toLocaleString()}</strong>
          </div>
          <div className="end-stat-sep" />
          <div className="end-stat-open">
            <span>Thời gian</span>
            <strong className="mono">{formatTime(snapshot.time)}</strong>
          </div>
          <div className="end-stat-sep" />
          <div className="end-stat-open">
            <span>Quái đã hạ</span>
            <strong className="mono">{snapshot.kills}</strong>
          </div>
          <div className="end-stat-sep" />
          <div className="end-stat-open">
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

        <div className="end-actions-row">
          {isVictory && (
            <button className="open-cta open-cta--endless" onClick={onContinueEndless}>
              TIẾP TỤC ENDLESS
            </button>
          )}
          <button className="open-cta open-cta--primary" onClick={onRestart}>
            <span>CHƠI LẠI</span>
            <kbd>Enter</kbd>
          </button>
        </div>

        <div className="end-links-row">
          <button className="text-toggle" onClick={onOpenShrine}>
            ◈ Vào Đền Cổ nâng cấp
          </button>
          <span className="toggle-dot">·</span>
          <button className="text-toggle" onClick={onOpenRecords}>
            Thành tích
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
