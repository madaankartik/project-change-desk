import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen grid place-items-center p-6">
      <div className="card max-w-md w-full p-8 text-center">
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-zinc-100"><ShieldAlert className="size-6 text-zinc-500" /></div>
        <h1 className="text-lg font-semibold">Not found</h1>
        <p className="mt-2 text-sm text-zinc-500">This page doesn’t exist, or it belongs to another organisation you don’t have access to.</p>
        <Link href="/dashboard" className="btn-secondary mt-6">Back to dashboard</Link>
      </div>
    </main>
  );
}
