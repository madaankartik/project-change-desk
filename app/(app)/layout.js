import { requirePageUser } from '@/lib/auth';
import { dashboardStats } from '@/lib/repo';
import { ROLE_DEPARTMENT, canApprove } from '@/lib/policy';
import SidebarNav from '@/components/SidebarNav';
import { Avatar } from '@/components/ui';
import { LogOut } from 'lucide-react';

// Authenticated shell: org-branded sidebar + content. Branding comes from the org's settings row.
export default async function AppLayout({ children }) {
  const user = await requirePageUser();
  const brand = user.org.settings?.branding || {};
  const stats = await dashboardStats(user.org_id, user.id, ROLE_DEPARTMENT[user.role]);

  return (
    <div style={{ '--brand': brand.primaryColor || '#1f4e79' }} className="min-h-screen lg:flex">
      <aside className="flex flex-col border-b border-zinc-200 bg-white lg:fixed lg:inset-y-0 lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-3 px-5 py-5">
          <span className="grid size-9 place-items-center rounded-lg bg-brand text-xs font-bold tracking-wider text-white">{(brand.logoText || user.org.name).slice(0, 2)}</span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{user.org.name}</div>
            <div className="text-xs text-zinc-500">Project Change Desk</div>
          </div>
        </div>
        <SidebarNav pending={stats.pending} unread={stats.unread_alerts} isReviewer={canApprove(user, user.org)} />
        <div className="mt-auto hidden border-t border-zinc-100 p-4 lg:block">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{user.name}</div>
              <div className="truncate text-xs capitalize text-zinc-500">{user.role}</div>
            </div>
            <form action="/api/auth/logout" method="post">
              <button title="Log out" className="btn-ghost h-8 px-2"><LogOut className="size-4" /></button>
            </form>
          </div>
        </div>
      </aside>
      <div className="flex-1 lg:pl-64">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-end gap-3 border-b border-zinc-200 bg-white/80 px-6 backdrop-blur lg:hidden">
          <span className="text-sm">{user.name}</span>
          <form action="/api/auth/logout" method="post"><button className="btn-ghost h-8 px-2"><LogOut className="size-4" /></button></form>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
