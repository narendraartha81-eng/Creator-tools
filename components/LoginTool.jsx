'use client';

import { useEffect, useState } from 'react';

export default function LoginTool() {
  const [state, setState] = useState(null); // { ready, admin }
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const call = async (options) => {
    const response = await fetch('/api/login', options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Gagal.');
    return data;
  };
  useEffect(() => {
    call().then(setState).catch(() => {
      setState({ ready: true, admin: false });
      setMessage('Server login tidak bisa dihubungi.');
    });
  }, []);

  const run = async (options, after) => {
    setBusy(true);
    setMessage('');
    try {
      const data = await call(options);
      setState((s) => ({ ...s, ...data }));
      after?.();
    } catch (e) {
      setMessage(e.message);
    }
    setBusy(false);
  };
  const submit = (event) => {
    event.preventDefault();
    run({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }, () => setPassword(''));
  };

  if (!state) return <p className="text-center text-sm text-(--muted)">Memuat…</p>;
  return (
    <div className="card mx-auto max-w-md space-y-4 p-4">
      {state.admin ? (
        <>
          <p className="text-center font-semibold">Kamu masuk sebagai admin.</p>
          <button type="button" className="btn w-full" disabled={busy} onClick={() => run({ method: 'DELETE' })}>Keluar</button>
        </>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <label className="block">
            <span className="label">Email</span>
            <input className="input" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block">
            <span className="label">Password</span>
            <input className="input" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Memeriksa…' : 'Masuk'}</button>
          {!state.ready && <p className="text-xs text-(--muted)">Akun admin belum diatur di Vercel.</p>}
        </form>
      )}
      {message && <p role="alert" className="text-center text-sm text-(--muted)">{message}</p>}
    </div>
  );
}
