import { useState } from 'react';
import {
  HERO_CLASSES,
  META_UPGRADES,
  getMetaUpgradeCost,
  getTotalMetaSpent,
} from '../game/meta';
import type {
  AimMode,
  GameSnapshot,
  HeroClassId,
  MetaUpgradeId,
} from '../game/types';
import { formatTime } from './format';

interface StartScreenProps {
  snapshot: GameSnapshot;
  onStart: () => void;
  onSelectClass: (id: HeroClassId) => void;
  onBuyMeta: (id: MetaUpgradeId) => void;
  onResetMeta: () => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onToggleAimMode: (mode?: AimMode) => void;
}

export function StartScreen({
  snapshot,
  onStart,
  onSelectClass,
  onBuyMeta,
  onResetMeta,
  onToggleMute,
  onToggleBgm,
  onToggleAimMode,
}: StartScreenProps) {
  const [tab, setTab] = useState<'play' | 'shrine'>('play');
  const activeHero =
    HERO_CLASSES.find((c) => c.id === snapshot.selectedClass) ?? HERO_CLASSES[0];
  const spent = getTotalMetaSpent(snapshot.metaLevels);

  return (
    <div className="overlay overlay--menu">
      <div className={`menu-card ${tab === 'shrine' ? 'menu-card--wide' : ''}`}>
        <div className="menu-top-bar">
          <div className="menu-tabs">
            <button
              className={`menu-tab ${tab === 'play' ? 'menu-tab--active' : ''}`}
              onClick={() => setTab('play')}
            >
              ⚔ Ra Trận
            </button>
            <button
              className={`menu-tab ${tab === 'shrine' ? 'menu-tab--active' : ''}`}
              onClick={() => setTab('shrine')}
            >
              ◈ Đền Cổ
            </button>
          </div>
          <div className="shard-pill" title="Mảnh Linh Hồn tích lũy">
            <span className="shard-icon">◈</span>
            <strong className="mono">{snapshot.soulShards.toLocaleString()}</strong>
          </div>
        </div>

        {tab === 'play' ? (
          <>
            <div className="menu-hero-badge" style={{ borderColor: `${activeHero.accent}88` }}>
              <img
                src="/assets/player.png"
                alt={activeHero.name}
                className="menu-hero-img"
                style={{ filter: activeHero.hueFilter }}
              />
            </div>
            <div className="menu-eyebrow">ASHEN RUINS · 2D ACTION ROGUELITE</div>
            <h1 className="menu-title">
              ECHO <span>DRIFT</span>
            </h1>

            {/* Class Selector */}
            <div className="class-grid">
              {HERO_CLASSES.map((hero) => {
                const selected = hero.id === snapshot.selectedClass;
                return (
                  <button
                    key={hero.id}
                    className={`class-card ${selected ? 'class-card--selected' : ''}`}
                    style={{ ['--hero-accent' as string]: hero.accent }}
                    onClick={() => onSelectClass(hero.id)}
                  >
                    <div className="class-card-head">
                      <img
                        src="/assets/player.png"
                        alt={hero.name}
                        className="class-avatar"
                        style={{ filter: hero.hueFilter }}
                      />
                      <div>
                        <div className="class-role" style={{ color: hero.accent }}>
                          {hero.role}
                        </div>
                        <div className="class-name">{hero.name}</div>
                      </div>
                    </div>
                    <p className="class-tagline">{hero.tagline}</p>
                    <div className="class-stats">
                      {hero.stats.map((st) => (
                        <span key={st.label} className="class-stat-chip">
                          {st.label}: <strong>{st.value}</strong>
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="menu-actions">
              <button className="btn btn--primary" onClick={onStart}>
                <span>BẮT ĐẦU CHƠI</span>
                <kbd>Enter</kbd>
              </button>

              <div className="menu-secondary-row menu-secondary-row--3">
                <button
                  className="btn btn--ghost"
                  onClick={() => onToggleAimMode()}
                  title="Đổi chế độ ngắm bắn"
                >
                  Ngắm: <strong>{snapshot.aimMode === 'auto' ? 'Tự động' : 'Chuột'}</strong>
                </button>
                <button
                  className="btn btn--ghost"
                  onClick={onToggleMute}
                  title="Bật/tắt hiệu ứng âm thanh"
                >
                  SFX: <strong>{snapshot.muted ? 'Tắt' : 'Bật'}</strong>
                </button>
                <button
                  className="btn btn--ghost"
                  onClick={onToggleBgm}
                  title="Bật/tắt nhạc nền"
                >
                  Nhạc: <strong>{snapshot.bgmMuted ? 'Tắt' : 'Bật'}</strong>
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
                <kbd>E</kbd> Overdrive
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
          </>
        ) : (
          <div className="shrine-panel">
            <div className="shrine-header">
              <div className="menu-eyebrow">NÂNG CẤP VĨNH VIỄN</div>
              <h2 className="shrine-title">Đền Cổ Linh Hồn</h2>
              <p className="shrine-sub">
                Dùng <strong>Mảnh Linh Hồn</strong> kiếm được sau mỗi ván để cường hóa vĩnh viễn mọi nhân vật.
              </p>
            </div>

            <div className="shrine-grid">
              {META_UPGRADES.map((up) => {
                const lv = snapshot.metaLevels[up.id] ?? 0;
                const maxed = lv >= up.maxLevel;
                const cost = getMetaUpgradeCost(up, lv);
                const canAfford = !maxed && snapshot.soulShards >= cost;

                return (
                  <div
                    key={up.id}
                    className={`shrine-card ${maxed ? 'shrine-card--max' : ''}`}
                    style={{ ['--shrine-accent' as string]: up.accent }}
                  >
                    <div className="shrine-card-top">
                      <span className="shrine-icon" style={{ color: up.accent }}>
                        {up.icon}
                      </span>
                      <span className="shrine-lv mono">
                        LV {lv}/{up.maxLevel}
                      </span>
                    </div>
                    <div className="shrine-card-title">{up.title}</div>
                    <div className="shrine-card-stat" style={{ color: up.accent }}>
                      {up.perLevelLabel}
                    </div>
                    <p className="shrine-card-desc">{up.description}</p>
                    <button
                      className={`btn shrine-buy-btn ${
                        maxed
                          ? 'btn--subtle'
                          : canAfford
                            ? 'btn--secondary'
                            : 'btn--ghost shrine-buy-btn--disabled'
                      }`}
                      disabled={!canAfford}
                      onClick={() => onBuyMeta(up.id)}
                    >
                      {maxed ? 'ĐÃ TỐI ĐA' : `◈ ${cost}`}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="shrine-footer">
              <button
                className="btn btn--subtle"
                disabled={spent <= 0}
                onClick={onResetMeta}
              >
                Hoàn trả toàn bộ ({spent} ◈)
              </button>
              <button className="btn btn--primary" onClick={onStart}>
                <span>VÀO TRẬN NGAY</span>
                <kbd>Enter</kbd>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
