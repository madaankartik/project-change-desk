'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function LoginForm({ demo = [] }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }),
    });
    if (res.ok) { router.replace('/dashboard'); router.refresh(); return; }
    const data = await res.json().catch(() => ({}));
    setError(data.error || 'Sign in failed'); setBusy(false);
  }

  return (
    <>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="username" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="btn-primary h-10 w-full" style={{ background: '#18181b' }}>
          {busy && <Loader2 className="size-4 animate-spin" />} Sign in
        </button>
      </form>
      {demo.length > 0 && (
        <div className="mt-10">
          <div className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">Demo accounts</div>
          <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-white">
            {demo.map((u) => (
              <button key={u.email} type="button" onClick={() => setEmail(u.email)}
                className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-zinc-50">
                <span><span className="font-medium">{u.name}</span><span className="block text-xs text-zinc-500">{u.email}</span></span>
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs capitalize text-zinc-600">{u.role}</span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-zinc-400">Click an account to fill the email. Password is shared separately.</p>
        </div>
      )}
    </>
  );
}
