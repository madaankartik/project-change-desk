'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from './Toaster';

// Polls comparisons that are still pending/running and refreshes the page when they finish.
export default function ComparisonWatcher({ ids }) {
  const router = useRouter();
  const key = ids.join(',');
  const seen = useRef(new Set());
  useEffect(() => {
    if (!ids.length) return;
    let stop = false;
    const tick = async () => {
      for (const id of ids) {
        const r = await fetch(`/api/comparisons/${id}`).then((x) => x.json()).catch(() => null);
        if (r && (r.status === 'done' || r.status === 'failed') && !seen.current.has(id)) {
          seen.current.add(id);
          if (r.status === 'done') toast(`AI found ${r.change_count} change(s) — sent to the review queue`);
          else toast(`AI comparison failed: ${r.error}`, 'error');
          router.refresh();
        }
      }
      if (!stop) timer = setTimeout(tick, 2500);
    };
    let timer = setTimeout(tick, 2000);
    return () => { stop = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}
