'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Loader2, ArrowRight } from 'lucide-react';
import { toast } from './Toaster';

export default function CompareForm({ projectId, versions }) {
  const router = useRouter();
  const [from, setFrom] = useState(versions[1]?.id);
  const [to, setTo] = useState(versions[0]?.id);
  const [busy, setBusy] = useState(false);

  async function run(e) {
    e.preventDefault();
    if (String(from) === String(to)) return toast('Pick two different versions', 'error');
    setBusy(true);
    const res = await fetch(`/api/projects/${projectId}/compare`, {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ from_version_id: Number(from), to_version_id: Number(to) }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return toast(data.error || 'Could not start comparison', 'error');
    toast('AI comparison started — results appear below in a few seconds', 'info');
    router.push(`/projects/${projectId}?tab=comparisons`);
    router.refresh();
  }

  const opt = versions.map((v) => <option key={v.id} value={v.id}>v{v.version_no} · {v.filename}</option>);
  return (
    <form onSubmit={run} className="flex flex-wrap items-end gap-3">
      <div className="min-w-48 flex-1"><label className="label">Previous version</label><select className="input" value={from} onChange={(e) => setFrom(e.target.value)}>{opt}</select></div>
      <ArrowRight className="mb-3 size-4 text-zinc-400" />
      <div className="min-w-48 flex-1"><label className="label">New version</label><select className="input" value={to} onChange={(e) => setTo(e.target.value)}>{opt}</select></div>
      <button disabled={busy} className="btn-primary h-10">{busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}Compare with AI</button>
    </form>
  );
}
