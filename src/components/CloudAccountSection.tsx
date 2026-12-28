import { useState } from 'react';
import type { CloudAuthState } from '../game/cloud';

export interface CloudAccountActions {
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

/** Supabase email/password account & cloud sync UI, separated from SettingsPanel (SRP). */
export function CloudAccountSection({ cloud }: { cloud: CloudAccountActions }) {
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
        {msg && <p className={`cloud-msg cloud-msg--${msg.kind}`}>{msg.text}</p>}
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
