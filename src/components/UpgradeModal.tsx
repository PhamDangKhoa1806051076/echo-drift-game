import type { UpgradeChoice, UpgradeId } from '../game/types';

interface UpgradeModalProps {
  level: number;
  choices: UpgradeChoice[];
  rerollsLeft: number;
  onSelect: (id: UpgradeId) => void;
  onReroll: () => void;
}

const RARITY_LABEL: Record<string, string> = {
  common: 'CƠ BẢN',
  rare: 'HIẾM',
  epic: 'SỬ THI',
  evolution: 'TIẾN HÓA',
};

export function UpgradeModal({
  level,
  choices,
  rerollsLeft,
  onSelect,
  onReroll,
}: UpgradeModalProps) {
  return (
    <div className="overlay overlay--open-scrim">
      <div className="upgrade-modal">
        <div className="upgrade-header">
          <span className="upgrade-eyebrow">LEVEL {level}</span>
          <h2>Chọn 1 nâng cấp</h2>
          <p>Nhấn chuột hoặc phím 1 / 2 / 3 · cộng hưởng đủ cấp để mở thẻ Tiến Hóa</p>
        </div>

        <div className="upgrade-grid">
          {choices.map((choice, idx) => (
            <button
              key={choice.id}
              className={`upgrade-card upgrade-card--${choice.rarity}`}
              style={{ ['--card-accent' as string]: choice.accent }}
              onClick={() => onSelect(choice.id)}
            >
              <div className="upgrade-card-top">
                <span className="upgrade-rarity">
                  {RARITY_LABEL[choice.rarity]}
                  {choice.classTag && (
                    <em className="upgrade-class-tag" style={{ color: choice.accent }}>
                      {' '}· {choice.classTag}
                    </em>
                  )}
                </span>
                <kbd>{idx + 1}</kbd>
              </div>

              <div className="upgrade-icon" style={{ color: choice.accent }}>
                {choice.icon}
              </div>

              <h3 className="upgrade-title">{choice.title}</h3>
              <div className="upgrade-stat-open" style={{ color: choice.accent }}>
                {choice.statLabel}
              </div>
              <p className="upgrade-desc">{choice.description}</p>

              <div className="upgrade-level-dots">
                {Array.from({ length: choice.maxLevel }).map((_, dotIdx) => (
                  <span
                    key={dotIdx}
                    className={`level-dot ${
                      dotIdx < choice.currentLevel
                        ? 'level-dot--owned'
                        : dotIdx === choice.currentLevel
                          ? 'level-dot--next'
                          : ''
                    }`}
                  />
                ))}
                <span className="level-dot-text">
                  Cấp {choice.currentLevel + 1}/{choice.maxLevel}
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="upgrade-actions">
          <button
            className="text-toggle text-toggle--pill"
            disabled={rerollsLeft <= 0}
            onClick={onReroll}
          >
            <span>↻ Đổi bộ thẻ ({rerollsLeft})</span>
            <kbd>R</kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
