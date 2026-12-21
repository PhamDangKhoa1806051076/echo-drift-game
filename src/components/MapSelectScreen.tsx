import { DUNGEON_MAPS } from '../game/constants';
import { HERO_CLASS_MAP } from '../game/meta';
import type { DungeonMapId, GameSnapshot } from '../game/types';

interface MapSelectScreenProps {
  snapshot: GameSnapshot;
  onSelectMap: (id: DungeonMapId) => void;
  onStart: () => void;
  onBack: () => void;
}

export function MapSelectScreen({
  snapshot,
  onSelectMap,
  onStart,
  onBack,
}: MapSelectScreenProps) {
  const hero = HERO_CLASS_MAP[snapshot.selectedClass];

  return (
    <div className="open-screen open-screen--page">
      <header className="page-header">
        <button className="back-link" onClick={onBack}>
          ← Quay lại
        </button>
        <div className="page-header-center">
          <div className="page-eyebrow">HÀNH TRÌNH HẦM NGỤC</div>
          <h2 className="page-title">Chọn Bản Đồ</h2>
        </div>
        <div className="shard-counter">
          <span style={{ color: hero.accent }}>{hero.name}</span>
        </div>
      </header>

      <div className="maps-columns">
        {DUNGEON_MAPS.map((m) => {
          const selected = snapshot.selectedMap === m.id;
          const cleared = snapshot.clearedMaps.includes(m.id);
          return (
            <button
              key={m.id}
              className={`map-column ${selected ? 'map-column--selected' : ''}`}
              style={{ ['--map-accent' as string]: m.accent }}
              onClick={() => onSelectMap(m.id)}
            >
              <div
                className="map-accent-bar"
                style={{ background: m.accent }}
              />
              <div className="map-column-top">
                <span className="map-subtitle">{m.subtitle}</span>
                {cleared && <span className="map-cleared">✓ ĐÃ VƯỢT</span>}
              </div>
              <h3 className="map-name">{m.name}</h3>
              <div className="map-diff" style={{ color: m.accent }}>
                Độ khó: {m.difficulty}
              </div>
              <p className="map-desc">{m.description}</p>

              <div className="map-meta-list">
                <div className="map-meta-row">
                  <span>Boss cuối</span>
                  <strong>{m.bossNames.final}</strong>
                </div>
                <div className="map-meta-row">
                  <span>Số trụ đá</span>
                  <strong className="mono">{m.pillars.length}</strong>
                </div>
                <div className="map-meta-row">
                  <span>Thưởng XP</span>
                  <strong className="mono">
                    ×{m.xpRewardMult.toFixed(2)}
                  </strong>
                </div>
                <div className="map-meta-row">
                  <span>Mảnh Hồn</span>
                  <strong className="mono" style={{ color: '#9ce2d5' }}>
                    ×{m.shardRewardMult.toFixed(2)}
                  </strong>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <footer className="page-footer">
        <div className="page-footer-hint">
          Hạ gục Boss cuối ở mốc 05:00 để chinh phục tầng hầm ngục này.
        </div>
        <button className="open-cta open-cta--primary" onClick={onStart}>
          <span>XUẤT PHÁT</span>
          <kbd>Enter</kbd>
        </button>
      </footer>
    </div>
  );
}
