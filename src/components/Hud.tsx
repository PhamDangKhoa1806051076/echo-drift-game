import type { GameSnapshot } from '../game/types';
import { formatTime } from './format';

interface HudProps {
  snapshot: GameSnapshot;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleAimMode: () => void;
}

export function Hud({
  snapshot,
  onTogglePause,
  onToggleMute,
  onToggleAimMode,
}: HudProps) {
  const hpPct = Math.max(0, Math.min(100, (snapshot.hp / snapshot.maxHp) * 100));
  const xpPct = Math.max(
    0,
    Math.min(100, (snapshot.xp / Math.max(1, snapshot.xpToNext)) * 100)
  );
  const lowHp = hpPct < 30;

  return (
    <div className="hud">
      {/* Top Left: Vitals */}
      <div className="hud-panel hud-vitals">
        <div className="bar-label-row">
          <span className="level-pill">LV {snapshot.level}</span>
          <span className={`hp-text ${lowHp ? 'hp-text--danger' : ''}`}>
            {snapshot.hp} / {snapshot.maxHp}
          </span>
        </div>
        <div className="bar bar--hp">
          <div
            className={`bar-fill bar-fill--hp ${lowHp ? 'bar-fill--danger' : ''}`}
            style={{ width: `${hpPct}%` }}
          />
        </div>
        <div className="bar bar--xp">
          <div className="bar-fill bar-fill--xp" style={{ width: `${xpPct}%` }} />
        </div>
      </div>

      {/* Top Center: Timer + Boss bar */}
      <div className="hud-center">
        <div className="hud-timer-box">
          <span className="wave-chip">
            {snapshot.endless ? 'ENDLESS' : `WAVE ${snapshot.wave}`}
          </span>
          <span className="timer-value">
            {formatTime(snapshot.time)}
            {!snapshot.endless && (
              <span className="timer-target">
                {' '}
                / {formatTime(snapshot.targetTime)}
              </span>
            )}
          </span>
        </div>

        {snapshot.boss && (
          <div
            className={`boss-bar-wrap ${snapshot.boss.isFinal ? 'boss-bar-wrap--final' : ''}`}
          >
            <div className="boss-bar-header">
              <span>{snapshot.boss.name}</span>
              <span className="mono">
                {snapshot.boss.hp.toLocaleString()} /{' '}
                {snapshot.boss.maxHp.toLocaleString()}
              </span>
            </div>
            <div className="bar bar--boss">
              <div
                className="bar-fill bar-fill--boss"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (snapshot.boss.hp / snapshot.boss.maxHp) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top Right: Score & Quick Controls */}
      <div className="hud-right">
        <div className="hud-panel hud-stats">
          <div className="stat-item">
            <span className="stat-label">ĐIỂM</span>
            <strong className="stat-value mono">
              {snapshot.score.toLocaleString()}
            </strong>
          </div>
          <div className="stat-item">
            <span className="stat-label">HẠ</span>
            <strong className="stat-value mono">{snapshot.kills}</strong>
          </div>
        </div>
        <div className="hud-icon-row">
          <button
            className="icon-btn"
            onClick={onToggleAimMode}
            title="Chuyển chế độ ngắm"
          >
            {snapshot.aimMode === 'auto' ? 'AIM:A' : 'AIM:M'}
          </button>
          <button
            className="icon-btn"
            onClick={onToggleMute}
            title={snapshot.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {snapshot.muted ? 'MUTE' : 'SFX'}
          </button>
          <button
            className="icon-btn"
            onClick={onTogglePause}
            title="Tạm dừng (P)"
          >
            II
          </button>
        </div>
      </div>

      {/* Floating Wave / Boss Banner */}
      {snapshot.banner && (
        <div
          className="banner-alert"
          style={{ borderColor: snapshot.banner.color }}
        >
          <div className="banner-title" style={{ color: snapshot.banner.color }}>
            {snapshot.banner.text}
          </div>
          <div className="banner-sub">{snapshot.banner.subtext}</div>
        </div>
      )}

      {/* Bottom Center: Echo Dash indicator */}
      <div className="hud-dash">
        <span className="dash-label">
          ECHO DASH <kbd>SPACE</kbd>
        </span>
        <div className="dash-pips">
          {Array.from({ length: snapshot.dashMaxCharges }).map((_, idx) => {
            const filled = idx < snapshot.dashCharges;
            const recharging = idx === snapshot.dashCharges;
            const widthPct = filled
              ? 100
              : recharging
                ? snapshot.dashRechargeProgress * 100
                : 0;
            return (
              <div
                key={idx}
                className={`dash-pip ${filled ? 'dash-pip--ready' : ''}`}
              >
                <div className="dash-pip-fill" style={{ width: `${widthPct}%` }} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
