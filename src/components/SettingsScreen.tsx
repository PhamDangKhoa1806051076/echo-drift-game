import type { GameSettings, GameSnapshot } from '../game/types';
import { CloudAccountSection } from './CloudAccountSection';
import type { CloudAccountActions } from './CloudAccountSection';
import { SettingsPanel } from './SettingsPanel';

interface SettingsScreenProps {
  snapshot: GameSnapshot;
  onChange: (patch: Partial<GameSettings>) => void;
  onBack: () => void;
  cloud?: CloudAccountActions;
}

export function SettingsScreen({
  snapshot,
  onChange,
  onBack,
  cloud,
}: SettingsScreenProps) {
  return (
    <div className="open-screen open-screen--page">
      <header className="page-header">
        <button className="back-link" onClick={onBack}>
          ← Quay lại
        </button>
        <div className="page-header-center">
          <div className="page-eyebrow">TÙY CHỈNH</div>
          <h2 className="page-title">Cài Đặt</h2>
        </div>
      </header>
      <div className="settings-page">
        <SettingsPanel snapshot={snapshot} onChange={onChange} />
        {cloud && <CloudAccountSection cloud={cloud} />}
      </div>
    </div>
  );
}
