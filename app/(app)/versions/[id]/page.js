import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePageUser } from '@/lib/auth';
import { getVersion } from '@/lib/repo';
import { PageHeader, Card, Avatar, fmtDate } from '@/components/ui';

export const metadata = { title: 'Version' };

export default async function VersionPage({ params }) {
  const user = await requirePageUser();
  const { id } = await params;
  const v = await getVersion(user.org_id, id);
  if (!v) notFound();
  return (
    <>
      <div className="mb-2 text-sm text-zinc-500"><Link href={`/projects/${v.project_id}?tab=versions`} className="hover:text-zinc-800">← Back to versions</Link></div>
      <PageHeader title={`Version ${v.version_no}`} description={v.filename} />
      <Card>
        <div className="flex items-center gap-3 border-b border-zinc-100 px-5 py-3 text-sm text-zinc-600"><Avatar name={v.uploader} size="size-6" />Uploaded by <b className="font-medium text-zinc-800">{v.uploader}</b> · {fmtDate(v.created_at)} IST</div>
        <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap px-5 py-4 font-mono text-[13px] leading-6 text-zinc-700">{v.content}</pre>
      </Card>
    </>
  );
}
