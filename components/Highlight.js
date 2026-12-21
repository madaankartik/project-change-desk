// Wraps each quoted evidence snippet found in `text` with a coloured <mark>.
export default function Highlight({ text, snippets, tone }) {
  const cls = tone === 'old' ? 'bg-red-100 text-red-900 ring-1 ring-red-200' : 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-200';
  const parts = [];
  const lower = text.toLowerCase();
  const ranges = [];
  for (const s of snippets.filter(Boolean)) {
    const i = lower.indexOf(s.toLowerCase());
    if (i >= 0) ranges.push([i, i + s.length]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  let pos = 0;
  ranges.forEach(([a, b], k) => {
    if (a < pos) return;
    if (a > pos) parts.push(text.slice(pos, a));
    parts.push(<mark key={k} className={`rounded px-0.5 ${cls}`}>{text.slice(a, b)}</mark>);
    pos = b;
  });
  parts.push(text.slice(pos));
  return <>{parts}</>;
}
