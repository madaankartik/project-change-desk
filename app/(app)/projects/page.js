import Link from 'next/link';
import { Building2, FileStack, Clock, ArrowUpRight } from 'lucide-react';
import { requirePageUser } from '@/lib/auth';
import { listProjects } from '@/lib/repo';
import { PageHeader, Badge, EmptyState, Card, timeAgo } from '@/components/ui';

export const metadata = { title: 'Projects' };

export default async function ProjectsPage() {
  const user = await requirePageUser();
  const projects = await listProjects(user.org_id);
  return (
    <>
      <PageHeader title="Projects" description={`All projects for ${user.org.name}`} />
      {projects.length === 0 ? (
        <Card><EmptyState icon={Building2} title="No projects yet" description="Projects are created when an organisation is onboarded." /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <Link key={p.id} href={`/projects/${p.id}`} className="card group p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between">
                <span className="grid size-10 place-items-center rounded-lg bg-brand-soft"><Building2 className="size-5 text-brand" /></span>
                <ArrowUpRight className="size-4 text-zinc-300 transition group-hover:text-zinc-600" />
              </div>
              <h3 className="mt-4 font-semibold">{p.name}</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {p.pending_count > 0 && <Badge tone="amber">{p.pending_count} pending</Badge>}
                {p.approved_count > 0 && <Badge tone="green">{p.approved_count} approved</Badge>}
              </div>
              <div className="mt-4 flex items-center gap-4 border-t border-zinc-100 pt-4 text-xs text-zinc-500">
                <span className="flex items-center gap-1.5"><FileStack className="size-3.5" />{p.version_count} versions</span>
                <span className="flex items-center gap-1.5"><Clock className="size-3.5" />{p.last_upload ? `Updated ${timeAgo(p.last_upload)}` : 'No uploads yet'}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
