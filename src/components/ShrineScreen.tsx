import {
  META_UPGRADES,
  getMetaUpgradeCost,
  getTotalMetaSpent,
} from '../game/meta';
import type { GameSnapshot, MetaUpgradeId } from '../game/types';

interface ShrineScreenProps {
  snapshot: GameSnapshot;
  onBuyMeta: (id: MetaUpgradeId) => void;
  onResetMeta: () => void;
  onStart: () => void;
  onBack: () => void;
}

export function ShrineScreen({
  snapshot,
  onBuyMeta,
  onResetMeta,
  onStart,
  onBack,
}: ShrineScreenProps) {
  const spent = getTotalMetaSpent(snapshot.metaLevels);

  return (
    <div className="open-screen open-screen--page">
      <header className="page-header">
        <button className="back-link" onClick={onBack}>
          ← Quay lại
        </button>
        <div className="page-header-center">
          <div className="page-eyebrow">NÂNG CẤP VĨNH VIỄN</div>
          <h2 className="page-title">Đền Cổ Linh Hồn</h2>
        </div>
        <div className="shard-counter">
          <span className="shard-glyph">◈</span>
          <strong className="mono">{snapshot.soulShards.toLocaleString()}</strong>
        </div>
      </header>

      <div className="shrine-open-grid">
        {META_UPGRADES.map((up) => {
          const lv = snapshot.metaLevels[up.id] ?? 0;
          const maxed = lv >= up.maxLevel;
          const cost = getMetaUpgradeCost(up, lv);
          const canAfford = !maxed && snapshot.soulShards >= cost;

          return (
            <div key={up.id} className="shrine-open-row">
              <div className="shrine-row-icon" style={{ color: up.accent }}>
                {up.icon}
              </div>
              <div className="shrine-row-body">
                <div className="shrine-row-head">
                  <strong>{up.title}</strong>
                  <span className="mono" style={{ color: up.accent }}>
                    {up.perLevelLabel}
                  </span>
                </div>
                <p>{up.description}</p>
                <div className="shrine-pips">
                  {Array.from({ length: up.maxLevel }).map((_, i) => (
                    <span
                      key={i}
                      className={`shrine-pip ${i < lv ? 'shrine-pip--on' : ''}`}
                      style={i < lv ? { background: up.accent } : undefined}
                    />
                  ))}
                  <small className="mono">
                    {lv}/{up.maxLevel}
                  </small>
                </div>
              </div>
              <button
                className={`shrine-action-btn mono ${maxed ? 'shrine-action-btn--max' : ''}`}
                disabled={!canAfford}
                onClick={() => onBuyMeta(up.id)}
              >
                {maxed ? 'TỐI ĐA' : `◈ ${cost}`}
              </button>
            </div>
          );
        })}
      </div>

      <footer className="page-footer">
        <button
          className="back-link"
          disabled={spent <= 0}
          onClick={onResetMeta}
        >
          ↺ Hoàn trả toàn bộ ({spent} ◈)
        </button>
        <button className="open-cta open-cta--primary" onClick={onStart}>
          <span>VÀO TRẬN NGAY</span>
          <kbd>Enter</kbd>
        </button>
      </footer>
    </div>
  );
}
