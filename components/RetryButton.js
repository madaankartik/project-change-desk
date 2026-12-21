'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCw } from 'lucide-react';
import { toast } from './Toaster';

export default function RetryButton({ id }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function retry() {
    setBusy(true);
    const res = await fetch(`/api/comparisons/${id}/retry`, { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: '{}' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setBusy(false); return toast(data.error || 'Retry failed', 'error'); }
    toast('Retrying AI comparison…', 'info');
    setTimeout(() => router.refresh(), 600);
  }
  return <button onClick={retry} disabled={busy} className="btn-secondary h-8 text-xs"><RotateCw className={`size-3.5 ${busy ? 'animate-spin' : ''}`} />Retry</button>;
}
