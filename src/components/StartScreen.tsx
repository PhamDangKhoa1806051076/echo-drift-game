import { heroArtUrl } from '../game/assets';
import { DUNGEON_MAP_BY_ID } from '../game/constants';
import { HERO_CLASS_MAP } from '../game/meta';
import type { GameSnapshot } from '../game/types';
import { formatTime } from './format';
import { GearButton } from './GearButton';

interface StartScreenProps {
  snapshot: GameSnapshot;
  onStart: () => void;
  onStartDaily: () => void;
  onOpenHeroes: () => void;
  onOpenMaps: () => void;
  onOpenShrine: () => void;
  onOpenRecords: () => void;
  onOpenSettings: () => void;
}

export function StartScreen({
  snapshot,
  onStart,
  onStartDaily,
  onOpenHeroes,
  onOpenMaps,
  onOpenShrine,
  onOpenRecords,
  onOpenSettings,
}: StartScreenProps) {
  const hero = HERO_CLASS_MAP[snapshot.selectedClass];
  const map = DUNGEON_MAP_BY_ID[snapshot.selectedMap];
  const seedStr = String(snapshot.dailySeed);
  const seedLabel =
    seedStr.length === 8
      ? `${seedStr.slice(0, 4)}-${seedStr.slice(4, 6)}-${seedStr.slice(6, 8)}`
      : seedStr;

  return (
    <div className="open-screen open-screen--title">
      {/* Minimal top bar floating directly over the live courtyard */}
      <header className="open-topbar">
        <div className="shard-counter">
          <span className="shard-glyph">◈</span>
          <strong className="mono">{snapshot.soulShards.toLocaleString()}</strong>
          <span className="shard-label">Mảnh Linh Hồn</span>
        </div>

        <GearButton label="Cài đặt" onClick={onOpenSettings} />
      </header>

      {/* Open floating hero title & navigation — no bulky wrapper box */}
      <main className="title-stage">
        <div className="title-hero-column">
          <div className="title-eyebrow" style={{ color: map.accent }}>
            {map.name.toUpperCase()} · {hero.name.toUpperCase()}
          </div>
          <h1 className="title-wordmark">
            ECHO <span>DRIFT</span>
          </h1>
          <p className="title-lead">
            Hành động sinh tồn roguelite góc nhìn từ trên xuống. Chọn lớp nhân vật,
            chinh phục từng tầng hầm ngục và làm chủ dư chấn <strong>Bóng Echo</strong>.
          </p>

          <div className="title-cta-stack">
            <div className="title-cta-row">
              <button className="open-cta open-cta--primary" onClick={onStart}>
                <span>CHINH PHỤC NGAY</span>
                <kbd>Enter</kbd>
              </button>
              <button className="open-cta open-cta--daily" onClick={onStartDaily}>
                <span>THỬ THÁCH NGÀY</span>
                <small className="mono">{seedLabel}</small>
              </button>
            </div>

            <nav className="title-nav-links">
              <button className="nav-link" onClick={onOpenHeroes}>
                <span className="nav-link-accent" style={{ background: hero.accent }} />
                <span>Nhân vật</span>
                <small>{snapshot.unlockedClasses.length}/6</small>
              </button>
              <button className="nav-link" onClick={onOpenMaps}>
                <span className="nav-link-accent" style={{ background: map.accent }} />
                <span>Hầm ngục</span>
                <small>{snapshot.clearedMaps.length}/3</small>
              </button>
              <button className="nav-link" onClick={onOpenShrine}>
                <span className="nav-link-accent" style={{ background: '#66c4b5' }} />
                <span>Đền cổ</span>
                <small>◈</small>
              </button>
              <button className="nav-link" onClick={onOpenRecords}>
                <span className="nav-link-accent" style={{ background: '#cf5e55' }} />
                <span>Thành tích</span>
                <small>{snapshot.totalRuns}</small>
              </button>
            </nav>
          </div>

          {(snapshot.highScore > 0 || snapshot.wins > 0) && (
            <div className="title-records-row">
              <div className="record-item">
                <span>Kỷ lục</span>
                <strong className="mono">{snapshot.highScore.toLocaleString()}</strong>
              </div>
              <div className="record-sep" />
              <div className="record-item">
                <span>Tốt nhất</span>
                <strong className="mono">{formatTime(snapshot.bestTime)}</strong>
              </div>
              <div className="record-sep" />
              <div className="record-item">
                <span>Chiến thắng</span>
                <strong className="mono">{snapshot.wins}</strong>
              </div>
            </div>
          )}
        </div>

        {/* Right ambient preview silhouette of currently selected hero */}
        <div className="title-spotlight">
          <div
            className="spotlight-ring"
            style={{ borderColor: `${hero.accent}55` }}
          />
          <img
            src={heroArtUrl(hero.id)}
            alt={hero.name}
            className="spotlight-sprite"
          />
          <div className="hero-ground-shadow" />
          <div className="spotlight-caption">
            <span style={{ color: hero.accent }}>{hero.role}</span>
            <strong>{hero.name}</strong>
          </div>
        </div>
      </main>

      <footer className="open-footer-controls">
        <span><kbd>WASD</kbd> Di chuyển</span>
        <span><kbd>Click trái</kbd> Đánh</span>
        <span><kbd>Click phải / F</kbd> Kỹ năng</span>
        <span><kbd>SPACE</kbd> Echo Dash</span>
        <span><kbd>E</kbd> Overdrive</span>
        <span><kbd>P</kbd> Tạm dừng</span>
      </footer>
    </div>
  );
}
