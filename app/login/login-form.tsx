'use client';

import { useState } from 'react';
import { Eye, EyeOff, Loader2, LockKeyhole, AlertCircle } from 'lucide-react';

export default function LoginForm({ configured, localPreview = false }: { configured: boolean; localPreview?: boolean }) {
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!configured) return <div className="login-setup" role="status"><AlertCircle size={21}/><div><strong>Workspace setup is still in progress</strong><p>The owner needs to finish connecting storage and secure access before reviewers can sign in.</p></div></div>;
  if (localPreview) return <div className="login-form"><button className="button primary login-submit" disabled={busy} onClick={async () => {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/auth/local-demo', { method: 'POST' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'The local demo could not be opened.');
      window.location.assign('/');
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'The local demo could not be opened.'); setBusy(false); }
  }}>{busy && <Loader2 className="spin" size={18}/>} {busy ? 'Opening local demo…' : 'Open local demo'}</button>{error && <p className="login-error" role="alert">{error}</p>}</div>;
  return <form className="login-form" onSubmit={async event => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Sign-in could not be completed.');
      setPassword(''); window.location.assign('/');
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Sign-in could not be completed.'); setBusy(false); }
  }}>
    <label htmlFor="workspace-password">Workspace password</label>
    <div className="login-password"><LockKeyhole size={19}/><input id="workspace-password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required maxLength={1024} value={password} onChange={event => setPassword(event.target.value)} aria-describedby={error ? 'login-error' : undefined} disabled={busy}/><button type="button" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div>
    {error && <p className="login-error" id="login-error" role="alert">{error}</p>}
    <button className="button primary login-submit" disabled={busy || !password}>{busy && <Loader2 className="spin" size={18}/>} {busy ? 'Opening workspace…' : 'Sign in'}</button>
  </form>;
}
