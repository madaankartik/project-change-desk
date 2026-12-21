import Shell from '@/components/Shell';
import { requirePageUser } from '@/lib/auth';
import { listProjects } from '@/lib/repo';

export default async function ProjectsPage({ searchParams }) {
  const user = await requirePageUser();
  const projects = await listProjects(user.org_id);
  return (
    <Shell user={user} flash={await searchParams}>
      <h1>Projects · {user.org.name}</h1>
      <div className="card">
        <table>
          <thead><tr><th>Project</th><th>Versions</th></tr></thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id}><td><a href={`/projects/${p.id}`}>{p.name}</a></td><td>{p.version_count}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}
