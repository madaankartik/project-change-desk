'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, X, Loader2 } from 'lucide-react';
import { toast } from './Toaster';

export default function DecisionActions({ changeId, field, requireCommentOnReject }) {
  const router = useRouter();
  const [mode, setMode] = useState(null); // 'approved' | 'rejected'
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    const res = await fetch(`/api/changes/${changeId}/decision`, {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ decision: mode, comment }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return toast(data.error || 'Could not save decision', 'error');
    toast(mode === 'approved' ? `“${field}” approved — departments alerted` : `“${field}” rejected`);
    setMode(null); setComment('');
    router.refresh();
  }

  return (
    <>
      <div className="flex gap-2">
        <button onClick={() => setMode('rejected')} className="btn-danger"><X className="size-4" />Reject</button>
        <button onClick={() => setMode('approved')} className="btn-success"><Check className="size-4" />Approve</button>
      </div>
      {mode && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-zinc-950/40 p-4 backdrop-blur-[2px]" onClick={() => !busy && setMode(null)}>
          <div className="card w-full max-w-md p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold">{mode === 'approved' ? 'Approve change' : 'Reject change'}</h3>
            <p className="mt-1 text-sm text-zinc-500">
              {mode === 'approved' ? <>“{field}” becomes the current value and affected departments are alerted.</> : <>“{field}” will not become current. {requireCommentOnReject && 'A comment is required.'}</>}
            </p>
            <label className="label mt-4">Comment {mode === 'rejected' && requireCommentOnReject ? <span className="text-red-500">*</span> : <span className="font-normal text-zinc-400">(optional)</span>}</label>
            <textarea autoFocus rows={3} className="input h-auto py-2" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add context for the team…" />
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setMode(null)} disabled={busy}>Cancel</button>
              <button className={mode === 'approved' ? 'btn-success' : 'btn bg-red-600 text-white hover:bg-red-700'} onClick={submit} disabled={busy}>
                {busy && <Loader2 className="size-4 animate-spin" />}{mode === 'approved' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
