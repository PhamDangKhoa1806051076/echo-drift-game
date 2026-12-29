import type { GameSnapshot } from '../game/types';
import { formatTime } from './format';
import { GearButton } from './GearButton';
import { HeroPortrait } from './HeroPortrait';

interface HudProps {
  snapshot: GameSnapshot;
  onTogglePause: () => void;
  onTriggerSkill: () => void;
  onActivateOverdrive: () => void;
}

/** Bars resize with a transform, which the browser can animate without repainting. */
function fillTo(ratio: number) {
  return { transform: `scaleX(${Math.max(0, Math.min(1, ratio))})` };
}

export function Hud({
  snapshot,
  onTogglePause,
  onTriggerSkill,
  onActivateOverdrive,
}: HudProps) {
  const hpRatio = snapshot.hp / snapshot.maxHp;
  const lowHp = hpRatio < 0.3;
  const comboMult = Math.min(2.5, 1 + Math.floor(snapshot.combo / 5) * 0.1);
  const skillReady = snapshot.skillCooldownLeft <= 0.05;
  const odReady = !snapshot.overdriveActive && snapshot.overdriveCharge >= 100;
  const odRatio = snapshot.overdriveActive
    ? snapshot.overdriveTimer / Math.max(0.1, snapshot.overdriveDuration)
    : snapshot.overdriveCharge / 100;

  return (
    <div className={`hud ${snapshot.phase === 'paused' ? 'hud--paused' : ''}`}>
      {/* Top Left: Open floating Vitals */}
      <div className="hud-float hud-vitals-open">
        <HeroPortrait id={snapshot.selectedClass} size={60} />
        <div className="hud-vitals-bars">
          <div className="bar-label-row">
            <span className="level-tag mono">
              LV {snapshot.level}
              {snapshot.armorPct > 0 && (
                <em className="hud-armor-tag"> · ⛨{snapshot.armorPct}%</em>
              )}
            </span>
            <span className={`hp-text ${lowHp ? 'hp-text--danger' : ''}`}>
              {snapshot.hp} / {snapshot.maxHp}
              {snapshot.shieldHp > 0 && (
                <em className="hud-shield-tag"> +{snapshot.shieldHp}</em>
              )}
            </span>
          </div>
          <div className="bar bar--hp">
            <div
              className={`bar-fill bar-fill--hp ${lowHp ? 'bar-fill--danger' : ''}`}
              style={fillTo(hpRatio)}
            />
            {snapshot.maxShieldHp > 0 && snapshot.shieldHp > 0 && (
              <div
                className="bar-fill bar-fill--shield"
                style={fillTo(snapshot.shieldHp / snapshot.maxShieldHp)}
              />
            )}
          </div>
          <div className="bar bar--xp">
            <div
              className="bar-fill bar-fill--xp"
              style={fillTo(snapshot.xp / Math.max(1, snapshot.xpToNext))}
            />
          </div>
        </div>
      </div>

      {/* Top Center: Open Timer + Boss bar */}
      <div className="hud-center">
        <div className="hud-timer-open">
          <span className="wave-chip">
            {snapshot.endless
              ? 'ENDLESS'
              : snapshot.runMode === 'daily'
                ? `DAILY · W${snapshot.wave}`
                : `WAVE ${snapshot.wave}`}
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
          <div className="boss-bar-open">
            <div className="boss-bar-header">
              <span>
                {snapshot.boss.name}
                {snapshot.boss.enraged ? ' · PHA II' : ''}
              </span>
              <span className="mono">
                {snapshot.boss.hp.toLocaleString()} /{' '}
                {snapshot.boss.maxHp.toLocaleString()}
              </span>
            </div>
            <div className="bar bar--boss">
              <div
                className="bar-fill bar-fill--boss"
                style={fillTo(snapshot.boss.hp / snapshot.boss.maxHp)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top Right: Floating Score, Combo & Settings */}
      <div className="hud-right">
        <div className="hud-stats-open">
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

        {snapshot.combo >= 3 && (
          <div className="combo-open">
            <div className="combo-top">
              <span className="combo-count mono">{snapshot.combo}×</span>
              <span className="combo-mult mono">×{comboMult.toFixed(1)}</span>
            </div>
            <div className="combo-bar">
              <div
                className="combo-bar-fill"
                style={fillTo(snapshot.comboProgress)}
              />
            </div>
          </div>
        )}

        <GearButton label="Tạm dừng và cài đặt (P)" onClick={onTogglePause} />
        {snapshot.showFps && (
          <div className="hud-fps mono">{snapshot.fps || '–'} FPS</div>
        )}
      </div>

      {/* Floating Wave / Boss Banner (open hairline, no box) */}
      {snapshot.banner && (
        <div className="banner-open">
          <div className="banner-title" style={{ color: snapshot.banner.color }}>
            {snapshot.banner.text}
          </div>
          <div className="banner-sub">{snapshot.banner.subtext}</div>
        </div>
      )}

      {/* Bottom Open Action Bar: Echo Dash + Active Skill [F] + Overdrive [E] */}
      <div className="hud-action-dock">
        <div className="action-slot">
          <span className="action-label">
            {snapshot.canSwapEcho ? 'ĐỔI CHỖ' : 'ECHO'} <kbd>SPACE</kbd>
          </span>
          <div className="dash-pips">
            {Array.from({ length: snapshot.dashMaxCharges }).map((_, idx) => {
              const filled = idx < snapshot.dashCharges;
              const recharging = idx === snapshot.dashCharges;
              const ratio = filled
                ? 1
                : recharging
                  ? snapshot.dashRechargeProgress
                  : 0;
              return (
                <div
                  key={idx}
                  className={`dash-pip ${filled ? 'dash-pip--ready' : ''}`}
                >
                  <div className="dash-pip-fill" style={fillTo(ratio)} />
                </div>
              );
            })}
          </div>
        </div>

        <button
          className={`action-slot action-slot--btn ${skillReady ? 'action-slot--skill-ready' : ''}`}
          onClick={onTriggerSkill}
        >
          <span className="action-label action-label--skill">
            {snapshot.skillIcon}{' '}
            {skillReady ? snapshot.skillName : `${snapshot.skillCooldownLeft.toFixed(1)}s`}{' '}
            <kbd>RClick / F</kbd>
          </span>
          <div className="od-bar">
            <div
              className="od-bar-fill od-bar-fill--skill"
              style={fillTo(snapshot.skillReadyProgress)}
            />
          </div>
        </button>

        <button
          className={`action-slot action-slot--btn ${
            snapshot.overdriveActive
              ? 'action-slot--od-active'
              : odReady
                ? 'action-slot--od-ready'
                : ''
          }`}
          onClick={onActivateOverdrive}
        >
          <span className="action-label action-label--od">
            {snapshot.overdriveActive ? 'OVERDRIVE!' : 'OVERDRIVE'} <kbd>E</kbd>
          </span>
          <div className="od-bar">
            <div className="od-bar-fill" style={fillTo(odRatio)} />
          </div>
        </button>

        {snapshot.heroAttack === 'hammer' && (
          <div className="action-slot action-slot--rhythm">
            <span className="action-label">
              {snapshot.hammerCharged ? 'CHÙY SẴN SÀNG' : 'KHIÊN CHẶN'}
            </span>
            <strong className="rhythm-value mono">
              {snapshot.hammerCharged ? '★ MAX' : `${snapshot.shieldBlocks}/3`}
            </strong>
          </div>
        )}
        {snapshot.heroAttack === 'flask' && (
          <div className="action-slot action-slot--rhythm">
            <span className="action-label">BÌNH BẪY</span>
            <strong className="rhythm-value mono">{snapshot.activeFlasks}</strong>
          </div>
        )}
        {snapshot.heroAttack === 'bow' && snapshot.bowCharge > 0.15 && (
          <div className="action-slot action-slot--rhythm">
            <span className="action-label">GIƯƠNG CUNG</span>
            <strong className="rhythm-value mono">
              {Math.round(snapshot.bowCharge * 100)}%
            </strong>
          </div>
        )}
      </div>
    </div>
  );
}
