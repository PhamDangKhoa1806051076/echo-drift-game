import { useState } from 'react';
import { heroArtUrl } from '../game/assets';
import type { CloudAuthState } from '../game/cloud';
import type { GameSettings, GameSnapshot } from '../game/types';

interface SettingsPanelProps {
  snapshot: GameSnapshot;
  onChange: (patch: Partial<GameSettings>) => void;
}

interface CloudAccountActions {
  state: CloudAuthState;
  onSignIn: (email: string, password: string) => Promise<string | null>;
  onSignUp: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ error: string | null; note: string | null }>;
  onSignOut: () => Promise<void>;
  onRename: (name: string) => Promise<string | null>;
  onSyncNow: () => Promise<void>;
}

interface PercentSliderProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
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

function CloudAccountSection({ cloud }: { cloud: CloudAccountActions }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState(cloud.state.displayName);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  if (!cloud.state.configured) {
    return (
      <section className="cloud-section">
        <h3>Tài khoản &amp; Cloud Save (Supabase)</h3>
        <p className="cloud-note">
          Chưa cấu hình <code>VITE_SUPABASE_URL</code> /{' '}
          <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> — game đang lưu cục bộ trên trình duyệt.
        </p>
      </section>
    );
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      setMsg({ kind: 'err', text: 'Nhập email hợp lệ và mật khẩu tối thiểu 6 ký tự.' });
      return;
    }
    setBusy(true);
    setMsg(null);
    if (mode === 'signin') {
      const err = await cloud.onSignIn(email, password);
      setMsg(
        err
          ? { kind: 'err', text: err }
          : { kind: 'ok', text: 'Đã đăng nhập và đồng bộ dữ liệu!' }
      );
    } else {
      const { error, note } = await cloud.onSignUp(
        email,
        password,
        displayName || 'Lữ Khách'
      );
      if (error) setMsg({ kind: 'err', text: error });
      else if (note) setMsg({ kind: 'ok', text: note });
      else setMsg({ kind: 'ok', text: 'Tạo tài khoản thành công và đã đồng bộ!' });
    }
    setBusy(false);
  };

  const handleRename = async () => {
    setBusy(true);
    setMsg(null);
    const err = await cloud.onRename(displayName);
    setMsg(
      err
        ? { kind: 'err', text: err }
        : { kind: 'ok', text: 'Đã cập nhật tên hiển thị.' }
    );
    setBusy(false);
  };

  if (cloud.state.user) {
    return (
      <section className="cloud-section">
        <div className="cloud-head">
          <h3>Tài khoản &amp; Cloud Save</h3>
          <span className="cloud-badge">
            {cloud.state.syncing ? 'Đang đồng bộ…' : 'Đã kết nối Supabase'}
          </span>
        </div>
        <div className="cloud-row">
          <div className="cloud-meta">
            <strong>{cloud.state.displayName}</strong>
            <span>{cloud.state.user.email}</span>
          </div>
          <div className="cloud-rename">
            <input
              type="text"
              className="cloud-input"
              maxLength={24}
              placeholder="Tên trên bảng xếp hạng"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <button
              type="button"
              className="hud-mini-btn"
              disabled={busy}
              onClick={() => void handleRename()}
            >
              Đổi tên
            </button>
          </div>
          <div className="cloud-btns">
            <button
              type="button"
              className="hud-mini-btn"
              disabled={busy || cloud.state.syncing}
              onClick={() => void cloud.onSyncNow()}
            >
              ↻ Đồng bộ ngay
            </button>
            <button
              type="button"
              className="hud-mini-btn"
              disabled={busy}
              onClick={() => void cloud.onSignOut()}
            >
              Đăng xuất
            </button>
          </div>
        </div>
        {msg && (
          <p className={`cloud-msg cloud-msg--${msg.kind}`}>{msg.text}</p>
        )}
        {cloud.state.lastError && !msg && (
          <p className="cloud-msg cloud-msg--err">{cloud.state.lastError}</p>
        )}
      </section>
    );
  }

  return (
    <section className="cloud-section">
      <div className="cloud-head">
        <h3>Tài khoản &amp; Cloud Save (Supabase)</h3>
        <div className="segmented">
          <button
            type="button"
            aria-pressed={mode === 'signin'}
            onClick={() => setMode('signin')}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            aria-pressed={mode === 'signup'}
            onClick={() => setMode('signup')}
          >
            Đăng ký
          </button>
        </div>
      </div>
      <form className="cloud-form" onSubmit={(e) => void handleAuthSubmit(e)}>
        {mode === 'signup' && (
          <input
            type="text"
            className="cloud-input"
            maxLength={24}
            placeholder="Tên hiển thị (VD: Khoa)"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        )}
        <input
          type="email"
          className="cloud-input"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          className="cloud-input"
          placeholder="Mật khẩu (tối thiểu 6 ký tự)"
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" className="shrine-action-btn" disabled={busy}>
          {busy ? 'Đang xử lý…' : mode === 'signin' ? 'Đăng nhập' : 'Tạo tài khoản'}
        </button>
      </form>
      <p className="cloud-note">
        Tiến trình cục bộ (IndexedDB) sẽ tự động gộp lên cloud và đưa kỷ lục lên Bảng Xếp Hạng.
      </p>
      {msg && <p className={`cloud-msg cloud-msg--${msg.kind}`}>{msg.text}</p>}
    </section>
  );
}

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
  cloud,
}: SettingsPanelProps & { onBack: () => void; cloud?: CloudAccountActions }) {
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
