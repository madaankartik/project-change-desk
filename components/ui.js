// Presentational building blocks (server-safe, no hooks).
import { AlertTriangle, ArrowRight, Quote } from 'lucide-react';

export const fmtDate = (d) =>
  new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function timeAgo(d) {
  const s = Math.max(1, Math.round((Date.now() - new Date(d).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export function PageHeader({ title, description, actions, eyebrow }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="mb-1 text-xs font-medium uppercase tracking-wider text-zinc-500">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-zinc-500">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  zinc: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
};

export function Badge({ tone = 'zinc', children, className = '' }) {
  return <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[tone]} ${className}`}>{children}</span>;
}

const STATUS = {
  pending: ['amber', 'Pending review'], approved: ['green', 'Approved'], rejected: ['red', 'Rejected'],
  done: ['green', 'Done'], failed: ['red', 'Failed'], running: ['blue', 'Analysing'],
};
export function StatusBadge({ status }) {
  const [tone, label] = STATUS[status] || ['zinc', status];
  return <Badge tone={tone}><span className={`size-1.5 rounded-full ${status === 'running' ? 'animate-pulse' : ''} bg-current`} />{label}</Badge>;
}

const DEPT_TONE = { marketing: 'violet', sales: 'blue', design: 'zinc', construction: 'amber', legal: 'red', finance: 'green' };
export function DeptBadge({ dept }) {
  return <Badge tone={DEPT_TONE[dept] || 'zinc'} className="capitalize">{dept}</Badge>;
}

export function Card({ children, className = '' }) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function CardHeader({ title, description, actions }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-zinc-100 px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-zinc-500">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {Icon && <div className="mb-3 grid size-11 place-items-center rounded-full bg-zinc-100"><Icon className="size-5 text-zinc-400" /></div>}
      <p className="text-sm font-medium text-zinc-800">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-zinc-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, icon: Icon, hint, tone = 'zinc' }) {
  const ring = { zinc: 'bg-zinc-100 text-zinc-600', amber: 'bg-amber-50 text-amber-600', green: 'bg-emerald-50 text-emerald-600', violet: 'bg-violet-50 text-violet-600', brand: 'bg-brand-soft text-brand' }[tone];
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-500">{label}</span>
        {Icon && <span className={`grid size-8 place-items-center rounded-lg ${ring}`}><Icon className="size-4" /></span>}
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-zinc-500">{hint}</div>}
    </div>
  );
}

export function ValueDiff({ oldValue, newValue }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="rounded-md bg-red-50 px-2 py-1 text-red-700 line-through decoration-red-300">{oldValue ?? '—'}</span>
      <ArrowRight className="size-4 text-zinc-400" />
      <span className="rounded-md bg-emerald-50 px-2 py-1 font-medium text-emerald-800">{newValue ?? '—'}</span>
    </div>
  );
}

export function Evidence({ change }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {[['Previous version', change.evidence_old, 'border-red-200'], ['New version', change.evidence_new, 'border-emerald-200']].map(([label, text, border]) => (
        <div key={label} className={`rounded-lg border-l-2 ${border} bg-zinc-50 px-3 py-2`}>
          <div className="mb-0.5 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500"><Quote className="size-3" />{label}</div>
          <p className="text-sm text-zinc-700">{text ? `“${text}”` : <span className="text-zinc-400">Not present</span>}</p>
        </div>
      ))}
    </div>
  );
}

export function UncertainNote({ change }) {
  if (!change.uncertain) return null;
  return (
    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <div><span className="font-medium">Uncertain / inferred.</span> {change.uncertainty_note || 'Verify before approving.'}</div>
    </div>
  );
}

export function Avatar({ name, size = 'size-8' }) {
  const initials = String(name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand`}>{initials}</span>;
}
