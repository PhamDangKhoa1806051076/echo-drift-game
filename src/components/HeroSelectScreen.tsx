import { useState } from 'react';
import { heroArtUrl } from '../game/assets';
import { HERO_CLASSES } from '../game/meta';
import type { GameSnapshot, HeroClassId } from '../game/types';
import { UPGRADES } from '../game/upgrades';
import { HeroPortrait } from './HeroPortrait';

interface HeroSelectScreenProps {
  snapshot: GameSnapshot;
  onSelectHero: (id: HeroClassId) => void;
  onUnlockHero: (id: HeroClassId) => void;
  onBack: () => void;
  onContinueToMaps: () => void;
}

export function HeroSelectScreen({
  snapshot,
  onSelectHero,
  onUnlockHero,
  onBack,
  onContinueToMaps,
}: HeroSelectScreenProps) {
  const [previewId, setPreviewId] = useState<HeroClassId>(snapshot.selectedClass);
  const hero =
    HERO_CLASSES.find((c) => c.id === previewId) ?? HERO_CLASSES[0];
  const heroCards = UPGRADES.filter(
    (u) => u.classes?.length === 1 && u.classes[0] === hero.id
  );
  const isUnlocked = snapshot.unlockedClasses.includes(hero.id);
  const isSelected = snapshot.selectedClass === hero.id;
  const canAfford = snapshot.soulShards >= hero.unlockCost;

  const handleRowClick = (id: HeroClassId) => {
    setPreviewId(id);
    if (snapshot.unlockedClasses.includes(id)) {
      onSelectHero(id);
    }
  };

  return (
    <div className="open-screen open-screen--page">
      <header className="page-header">
        <button className="back-link" onClick={onBack}>
          ← Quay lại
        </button>
        <div className="page-header-center">
          <div className="page-eyebrow">ĐỘI HÌNH CHINH PHỤC</div>
          <h2 className="page-title">Chọn Nhân Vật</h2>
        </div>
        <div className="shard-counter">
          <span className="shard-glyph">◈</span>
          <strong className="mono">{snapshot.soulShards.toLocaleString()}</strong>
        </div>
      </header>

      <div className="roster-layout">
        {/* Left: Open Hero Showcase (no heavy card border) */}
        <section className="hero-showcase">
          <div
            className="showcase-aura"
            style={{
              background: `radial-gradient(circle, ${hero.accent}33 0%, rgba(16,19,24,0) 70%)`,
            }}
          />
          <div className="showcase-visual">
            <img
              key={hero.id}
              src={heroArtUrl(hero.id)}
              alt={hero.name}
              className={`showcase-img ${!isUnlocked ? 'hero-img--locked' : ''}`}
            />
            <div className="hero-ground-shadow" />
          </div>

          <div className="showcase-info">
            <div className="showcase-role" style={{ color: hero.accent }}>
              {hero.role} · {hero.title}
            </div>
            <h3 className="showcase-name">{hero.name}</h3>
            <p className="showcase-lore">{hero.lore}</p>

            {/* Clean horizontal stat bars */}
            <div className="stat-meter-list">
              {hero.stats.map((st) => (
                <div key={st.label} className="stat-meter-row">
                  <span className="stat-meter-label">{st.label}</span>
                  <div className="stat-meter-track">
                    <div
                      className="stat-meter-fill"
                      style={{ width: `${st.pct}%`, background: hero.accent }}
                    />
                  </div>
                  <strong className="stat-meter-val mono">{st.value}</strong>
                </div>
              ))}
            </div>

            {/* Distinct basic attack & Echo mechanic preview */}
            <div className="skill-preview-row">
              <div
                className="skill-preview-icon"
                style={{ color: hero.accent, borderColor: `${hero.accent}66` }}
              >
                ◈
              </div>
              <div>
                <div className="skill-preview-title">
                  <span>{hero.attackName}</span>
                  <small className="mono">ĐÁNH THƯỜNG</small>
                </div>
                <p className="skill-preview-desc">
                  {hero.attackDescription}
                </p>
                <p className="skill-preview-echo" style={{ color: hero.accent }}>
                  Echo: {hero.echoNote}
                </p>
              </div>
            </div>

            {/* Active signature skill preview separated by thin top hairline */}
            <div className="skill-preview-row">
              <div
                className="skill-preview-icon"
                style={{ color: hero.accent, borderColor: `${hero.accent}66` }}
              >
                {hero.skill.icon}
              </div>
              <div>
                <div className="skill-preview-title">
                  <span>{hero.skill.name}</span>
                  <kbd>F</kbd>
                  <small className="mono">{hero.skill.cooldown}s</small>
                </div>
                <p className="skill-preview-desc">{hero.skill.description}</p>
              </div>
            </div>

            {/* Hero-exclusive upgrade deck preview */}
            {heroCards.length > 0 && (
              <div className="hero-deck-preview">
                <div className="hero-deck-label">BỘ THẺ NÂNG CẤP RIÊNG</div>
                <div className="hero-deck-chips">
                  {heroCards.map((card) => (
                    <span
                      key={card.id}
                      className={`hero-deck-chip ${card.rarity === 'evolution' ? 'hero-deck-chip--evo' : ''}`}
                      style={{ color: card.accent, borderColor: `${card.accent}55` }}
                      title={card.description}
                    >
                      {card.icon}{' '}
                      {card.title.replace(/^TIẾN HÓA:\s*/, '')}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Clean open roster list separated by hairlines */}
        <aside className="roster-rail">
          {HERO_CLASSES.map((c) => {
            const unlocked = snapshot.unlockedClasses.includes(c.id);
            const active = c.id === previewId;
            const equipped = c.id === snapshot.selectedClass;
            return (
              <button
                key={c.id}
                className={`roster-row ${active ? 'roster-row--active' : ''}`}
                style={{ ['--row-accent' as string]: c.accent }}
                onClick={() => handleRowClick(c.id)}
              >
                <HeroPortrait id={c.id} locked={!unlocked} />
                <div className="roster-row-meta">
                  <div className="roster-row-role" style={{ color: c.accent }}>
                    {c.role}
                  </div>
                  <div className="roster-row-name">{c.name}</div>
                </div>
                <div className="roster-row-state">
                  {!unlocked ? (
                    <span className="roster-lock mono">◈ {c.unlockCost}</span>
                  ) : equipped ? (
                    <span className="roster-equipped" style={{ color: c.accent }}>
                      ĐANG CHỌN
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
        </aside>
      </div>

      <footer className="page-footer">
        <div className="page-footer-hint">
          {isUnlocked
            ? `${hero.name} đã sẵn sàng xuất trận.`
            : `Cần ${hero.unlockCost} Mảnh Linh Hồn để mở khóa ${hero.name}.`}
        </div>
        {isUnlocked ? (
          <button
            className="open-cta open-cta--primary"
            onClick={() => {
              if (!isSelected) onSelectHero(hero.id);
              onContinueToMaps();
            }}
          >
            <span>CHỌN HẦM NGỤC →</span>
          </button>
        ) : (
          <button
            className="open-cta open-cta--primary"
            disabled={!canAfford}
            onClick={() => onUnlockHero(hero.id)}
          >
            <span>MỞ KHÓA · ◈ {hero.unlockCost}</span>
          </button>
        )}
      </footer>
    </div>
  );
}
