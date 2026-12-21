// Page frame: org-branded header + nav + flash messages. Branding comes from the org's settings row.
export default function Shell({ user, flash, children }) {
  const brand = user.org.settings?.branding || {};
  const color = brand.primaryColor || '#1f4e79';
  return (
    <>
      <header className="top" style={{ background: color }}>
        <span className="logo">{brand.logoText || user.org.name}</span>
        <nav>
          <a href="/projects">Projects</a>
          <a href="/review">Pending review</a>
          <a href="/feed">Approved changes &amp; alerts</a>
        </nav>
        <span className="who">{user.name} · {user.role} · {user.org.name}</span>
        <form action="/api/auth/logout" method="post"><button className="secondary">Log out</button></form>
      </header>
      <main>
        {flash?.error && <div className="flash error">{flash.error}</div>}
        {flash?.msg && <div className="flash msg">{flash.msg}</div>}
        {children}
      </main>
    </>
  );
}

export function ChangeEvidence({ c }) {
  return (
    <div className="evidence">
      <div><b>Old:</b> “{c.evidence_old || '—'}”</div>
      <div><b>New:</b> “{c.evidence_new || '—'}”</div>
    </div>
  );
}

export function Impact({ c }) {
  return (
    <>
      {c.departments.map((d) => <span key={d} className="badge">{d}</span>)}
      {c.uncertain && <div><span className="badge warn" title={c.uncertainty_note || ''}>⚠ uncertain / inferred</span> <span className="muted">{c.uncertainty_note}</span></div>}
    </>
  );
}
