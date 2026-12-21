'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, Loader2, FileText } from 'lucide-react';
import { toast } from './Toaster';

export default function UploadDropzone({ projectId }) {
  const router = useRouter();
  const input = useRef(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);

  async function upload(file) {
    if (!file) return;
    setBusy(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`/api/projects/${projectId}/versions`, { method: 'POST', body: fd, headers: { accept: 'application/json' } });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (input.current) input.current.value = '';
    if (!res.ok) return toast(data.error || 'Upload failed', 'error');
    toast(`${file.name} uploaded as version ${data.version_no}`);
    router.refresh();
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files[0]); }}
      onClick={() => !busy && input.current?.click()}
      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${drag ? 'border-brand bg-brand-soft' : 'border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50'}`}>
      <input ref={input} type="file" accept=".txt,.pdf" hidden onChange={(e) => upload(e.target.files[0])} />
      {busy ? <Loader2 className="size-7 animate-spin text-brand" /> : <UploadCloud className="size-7 text-zinc-400" />}
      <p className="mt-3 text-sm font-medium">{busy ? 'Uploading…' : 'Drop a revised brief here, or click to browse'}</p>
      <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500"><FileText className="size-3.5" />.txt or text-based .pdf · max 1 MB · previous versions are kept</p>
    </div>
  );
}
