import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { query } from '@/lib/db';
import LoginForm from '@/components/LoginForm';
import { GitCompareArrows, ShieldCheck, Sparkles, BellRing } from 'lucide-react';

export const metadata = { title: 'Sign in' };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect('/dashboard');
  // Demo account shortcuts are only shown when DEMO_MODE=true (never list users in a real deployment).
  const demo = process.env.DEMO_MODE === 'true'
    ? (await query(`SELECT u.email, u.name, u.role, o.name AS org FROM users u JOIN organizations o ON o.id = u.org_id ORDER BY o.id, u.id`)).rows
    : [];

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-zinc-950 p-12 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 opacity-40 [background:radial-gradient(60%_50%_at_20%_10%,#1f4e79,transparent),radial-gradient(50%_40%_at_90%_90%,#7a2e2e,transparent)]" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-lg bg-white/10 ring-1 ring-white/20"><GitCompareArrows className="size-5" /></span>
          <span className="font-semibold">Project Change Desk</span>
        </div>
        <div className="relative mt-auto max-w-md">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">Every brief change, reviewed before it reaches your buyers.</h1>
          <p className="mt-4 text-zinc-400">Design uploads a revision, AI pinpoints what changed, an authorised reviewer approves it, and Marketing &amp; Sales are alerted instantly.</p>
          <ul className="mt-8 space-y-3 text-sm text-zinc-300">
            <li className="flex items-center gap-3"><Sparkles className="size-4 text-sky-300" />AI change detection with quoted evidence</li>
            <li className="flex items-center gap-3"><ShieldCheck className="size-4 text-emerald-300" />Role-based approval, isolated per organisation</li>
            <li className="flex items-center gap-3"><BellRing className="size-4 text-violet-300" />Department alerts on every approved change</li>
          </ul>
        </div>
      </section>
      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-1 text-sm text-zinc-500">Use your organisation account to continue.</p>
          <LoginForm demo={demo} />
        </div>
      </section>
    </main>
  );
}
