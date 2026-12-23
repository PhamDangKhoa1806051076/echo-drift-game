import { heroArtUrl } from '../game/assets';
import type { GameSettings, GameSnapshot } from '../game/types';

interface SettingsPanelProps {
  snapshot: GameSnapshot;
  onChange: (patch: Partial<GameSettings>) => void;
}

interface PercentSliderProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  /** Text shown in place of the percentage. */
  note?: string;
  action?: { label: string; onClick: () => void };
  onChange: (value: number) => void;
}

function PercentSlider({
  label,
  value,
  min = 0,
  max = 100,
  note,
  action,
  onChange,
}: PercentSliderProps) {
  const percent = Math.round(value * 100);
  const fill = ((percent - min) / (max - min)) * 100;
  return (
    <div className="setting-item">
      <div className="setting-head">
        <span>{label}</span>
        {action && (
          <button className="setting-action" onClick={action.onClick}>
            {action.label}
          </button>
        )}
        <strong className="mono">{note ?? `${percent}%`}</strong>
      </div>
      <input
        type="range"
        className="setting-range"
        aria-label={label}
        min={min}
        max={max}
        step={5}
        value={percent}
        style={{ ['--fill' as string]: `${fill}%` }}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
      />
    </div>
  );
}

interface ChoiceProps<T extends string | number | boolean> {
  label: string;
  value: T;
  options: Array<[T, string]>;
  onChange: (value: T) => void;
}

function Choice<T extends string | number | boolean>({
  label,
  value,
  options,
  onChange,
}: ChoiceProps<T>) {
  return (
    <div className="setting-item setting-item--row">
      <span>{label}</span>
      <div className="segmented" role="group" aria-label={label}>
        {options.map(([id, text]) => (
          <button
            key={String(id)}
            aria-pressed={id === value}
            onClick={() => onChange(id)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

const ON_OFF: Array<[boolean, string]> = [
  [true, 'Bật'],
  [false, 'Tắt'],
];

/** All settings, shared by the settings page and the pause menu. */
export function SettingsPanel({ snapshot, onChange }: SettingsPanelProps) {
  return (
    <div className="settings-grid">
      <section className="settings-group">
        <h3>Âm thanh</h3>
        <PercentSlider
          label="Âm lượng chung"
          value={snapshot.masterVolume}
          onChange={(masterVolume) => onChange({ masterVolume })}
        />
        <PercentSlider
          label="Hiệu ứng"
          value={snapshot.sfxVolume}
          note={snapshot.muted ? 'Đang tắt' : undefined}
          action={{
            label: snapshot.muted ? 'Bật' : 'Tắt',
            onClick: () => onChange({ muted: !snapshot.muted }),
          }}
          onChange={(sfxVolume) => onChange({ sfxVolume, muted: false })}
        />
        <PercentSlider
          label="Nhạc nền"
          value={snapshot.bgmVolume}
          note={snapshot.bgmMuted ? 'Đang tắt' : undefined}
          action={{
            label: snapshot.bgmMuted ? 'Bật' : 'Tắt',
            onClick: () => onChange({ bgmMuted: !snapshot.bgmMuted }),
          }}
          onChange={(bgmVolume) => onChange({ bgmVolume, bgmMuted: false })}
        />
      </section>

      <section className="settings-group">
        <h3>Hình ảnh</h3>
        <PercentSlider
          label="Độ sáng"
          value={snapshot.brightness}
          min={60}
          max={160}
          action={
            snapshot.brightness === 1
              ? undefined
              : { label: 'Đặt lại', onClick: () => onChange({ brightness: 1 }) }
          }
          onChange={(brightness) => onChange({ brightness })}
        />
        <div className="brightness-preview" aria-hidden="true">
          <img src="/assets/enemy_shooter.png" alt="" />
          <img src={heroArtUrl(snapshot.selectedClass)} alt="" />
          <img src="/assets/enemy_bruiser.png" alt="" />
        </div>
        <Choice
          label="Chất lượng"
          value={snapshot.quality}
          options={[
            ['auto', 'Tự động'],
            ['high', 'Cao'],
            ['medium', 'Vừa'],
            ['low', 'Thấp'],
          ]}
          onChange={(quality) => onChange({ quality })}
        />
        <Choice
          label="Giới hạn FPS"
          value={snapshot.fpsLimit}
          options={[
            [60, '60'],
            [30, '30 (nhẹ máy)'],
          ]}
          onChange={(fpsLimit) => onChange({ fpsLimit })}
        />
        <Choice
          label="Hiện FPS"
          value={snapshot.showFps}
          options={ON_OFF}
          onChange={(showFps) => onChange({ showFps })}
        />
      </section>

      <section className="settings-group">
        <h3>Lối chơi</h3>
        <Choice
          label="Ngắm bắn"
          value={snapshot.aimMode}
          options={[
            ['auto', 'Tự động'],
            ['mouse', 'Theo chuột'],
          ]}
          onChange={(aimMode) => onChange({ aimMode })}
        />
        <Choice
          label="Rung màn hình"
          value={snapshot.screenShake}
          options={ON_OFF}
          onChange={(screenShake) => onChange({ screenShake })}
        />
        <Choice
          label="Số sát thương"
          value={snapshot.showDamageNumbers}
          options={ON_OFF}
          onChange={(showDamageNumbers) => onChange({ showDamageNumbers })}
        />
      </section>
    </div>
  );
}

export function SettingsScreen({
  snapshot,
  onChange,
  onBack,
}: SettingsPanelProps & { onBack: () => void }) {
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
      </div>
    </div>
  );
}
