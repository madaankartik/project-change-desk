'use client';
import { useRouter } from 'next/navigation';
import { CheckCheck } from 'lucide-react';
import { toast } from './Toaster';

export default function MarkAllRead() {
  const router = useRouter();
  async function go() {
    const r = await fetch('/api/alerts/read', { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: '{}' });
    if (r.ok) { toast('All alerts marked as read'); router.refresh(); } else toast('Could not update alerts', 'error');
  }
  return <button onClick={go} className="btn-secondary"><CheckCheck className="size-4" />Mark all as read</button>;
}
