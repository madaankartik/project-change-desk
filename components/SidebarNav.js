'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, FolderKanban, ClipboardCheck, Rss, Bell, History } from 'lucide-react';

export default function SidebarNav({ pending, unread, isReviewer }) {
  const path = usePathname();
  const items = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/projects', label: 'Projects', icon: FolderKanban },
    { href: '/review', label: 'Review queue', icon: ClipboardCheck, count: pending, highlight: isReviewer },
    { href: '/feed', label: 'Change feed', icon: Rss },
    { href: '/alerts', label: 'Alerts', icon: Bell, count: unread, highlight: true },
    { href: '/audit', label: 'Audit log', icon: History },
  ];
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
      {items.map(({ href, label, icon: Icon, count, highlight }) => {
        const active = path === href || path.startsWith(href + '/');
        return (
          <Link key={href} href={href}
            className={`group flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${active ? 'bg-brand-soft text-brand' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'}`}>
            <Icon className="size-4" />
            <span className="flex-1">{label}</span>
            {count > 0 && (
              <span className={`min-w-5 rounded-full px-1.5 text-center text-xs font-semibold leading-5 ${highlight ? 'bg-brand text-white' : 'bg-zinc-200 text-zinc-700'}`}>{count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
