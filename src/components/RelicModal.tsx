import type { RelicChoice, RelicId } from '../game/types';

interface RelicModalProps {
  choices: RelicChoice[];
  onSelect: (id: RelicId) => void;
  onSkip: () => void;
}

export function RelicModal({ choices, onSelect, onSkip }: RelicModalProps) {
  return (
    <div className="overlay overlay--open-scrim">
      <div className="upgrade-modal">
        <div className="upgrade-header">
          <span className="upgrade-eyebrow relic-eyebrow">BỆ HUYẾT ẤN</span>
          <h2>Chọn 1 Cổ Vật Lời Nguyền</h2>
          <p>
            Mỗi cổ vật mang lại sức mạnh lớn đi kèm một lời nguyền · Nhấn 1 / 2 / 3 hoặc bỏ qua
          </p>
        </div>

        <div className="upgrade-grid">
          {choices.map((choice, idx) => (
            <button
              key={choice.id}
              className="upgrade-card relic-card"
              style={{ ['--card-accent' as string]: choice.accent }}
              onClick={() => onSelect(choice.id)}
            >
              <div className="upgrade-card-top">
                <span className="upgrade-rarity relic-rarity">CỔ VẬT</span>
                <kbd>{idx + 1}</kbd>
              </div>

              <div className="upgrade-icon" style={{ color: choice.accent }}>
                {choice.icon}
              </div>

              <h3 className="upgrade-title">{choice.title}</h3>
              <p className="upgrade-desc">{choice.description}</p>

              <div className="relic-tradeoff">
                <div className="relic-upside">+ {choice.upsideLabel}</div>
                <div className="relic-curse">− {choice.curseLabel}</div>
              </div>
            </button>
          ))}
        </div>

        <div className="upgrade-actions">
          <button className="text-toggle text-toggle--pill" onClick={onSkip}>
            <span>Bỏ qua (+30 ◈)</span>
            <kbd>Esc</kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
