'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

// Fire a toast from any client component: toast('Saved') / toast('Failed', 'error')
export function toast(message, type = 'success') {
  window.dispatchEvent(new CustomEvent('pcd-toast', { detail: { message, type } }));
}

const ICONS = { success: CheckCircle2, error: XCircle, info: Info };
const COLORS = { success: 'text-emerald-600', error: 'text-red-600', info: 'text-sky-600' };

export default function Toaster() {
  const [items, setItems] = useState([]);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  useEffect(() => {
    const onToast = (e) => {
      const id = Math.random();
      setItems((xs) => [...xs, { id, ...e.detail }]);
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 4500);
    };
    window.addEventListener('pcd-toast', onToast);
    return () => window.removeEventListener('pcd-toast', onToast);
  }, []);

  // Messages passed via ?msg= / ?error= (no-JS form fallbacks) become toasts.
  useEffect(() => {
    const msg = params.get('msg'), error = params.get('error');
    if (!msg && !error) return;
    if (msg) toast(msg);
    if (error) toast(error, 'error');
    const next = new URLSearchParams(params);
    next.delete('msg'); next.delete('error');
    router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false });
  }, [params, pathname, router]);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 w-[360px] max-w-[calc(100vw-2.5rem)]">
      {items.map((t) => {
        const Icon = ICONS[t.type] || Info;
        return (
          <div key={t.id} className="animate-toast card flex items-start gap-3 p-3.5 shadow-lg">
            <Icon className={`size-5 shrink-0 ${COLORS[t.type]}`} />
            <p className="text-sm text-zinc-800 flex-1">{t.message}</p>
            <button onClick={() => setItems((xs) => xs.filter((x) => x.id !== t.id))} className="text-zinc-400 hover:text-zinc-600"><X className="size-4" /></button>
          </div>
        );
      })}
    </div>
  );
}
