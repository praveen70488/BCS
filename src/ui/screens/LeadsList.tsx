import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/schema';
import { go, useRoute } from '../router';
import { QualityBadge } from '../components/Badge';
import { exportCsv, exportXlsx, exportZip, shareOrDownload } from '../../services/export';

export default function LeadsList() {
  const [, preset] = useRoute();
  const leads = useLiveQuery(() => db.leads.where('deleted').equals(0).reverse().sortBy('updatedAt'), [], []);
  const cardCounts = useLiveQuery(async () => {
    const m: Record<string, number> = {};
    await db.cards.each((c) => { m[c.leadId] = (m[c.leadId] ?? 0) + 1; });
    return m;
  }, [], {} as Record<string, number>);
  const picklists = useLiveQuery(() => db.picklists.toArray(), [], []);
  const [q, setQ] = useState('');
  const [quality, setQuality] = useState('');
  const [opp, setOpp] = useState('');
  const [needs, setNeeds] = useState(preset === 'needs-info');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState('');

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return leads.filter((l) =>
      (!quality || l.leadQuality === quality) &&
      (!opp || l.opportunityType === opp) &&
      (!needs || l.missingFields.length > 0) &&
      (!s || [l.leadId, l.fullName, l.company, l.title, l.eventName, ...l.emailKeys, ...l.phoneKeys, ...l.tags].some((v) => v?.toLowerCase().includes(s)))
    );
  }, [leads, q, quality, opp, needs]);

  const pl = (k: string) => picklists.find((p) => p.key === k)?.values ?? [];
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const chosen = () => (sel.size ? shown.filter((l) => sel.has(l.leadId)) : shown);

  async function run(kind: 'csv' | 'xlsx' | 'zip') {
    setBusy(kind);
    try {
      const f = kind === 'csv' ? await exportCsv(chosen()) : kind === 'xlsx' ? await exportXlsx(chosen()) : await exportZip(chosen());
      await shareOrDownload(f.name, f.blob);
    } finally { setBusy(''); }
  }

  return (
    <div className="screen">
      <div className="topbar">
        <h1>Leads <small className="muted">{shown.length}</small></h1>
        <button className="btn primary" onClick={() => go('new')}>＋ New</button>
      </div>
      <input className="search" placeholder="Search name, company, email, phone, ID…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="filters">
        <select value={quality} onChange={(e) => setQuality(e.target.value)}><option value="">All quality</option>{pl('leadQuality').map((v) => <option key={v}>{v}</option>)}</select>
        <select value={opp} onChange={(e) => setOpp(e.target.value)}><option value="">All types</option>{pl('opportunityType').map((v) => <option key={v}>{v}</option>)}</select>
        <label className="check"><input type="checkbox" checked={needs} onChange={(e) => setNeeds(e.target.checked)} /> Needs info</label>
      </div>
      <div className="exportbar">
        <span className="muted small">{sel.size ? `${sel.size} selected` : 'All shown'}</span>
        <button className="btn sm" disabled={!!busy} onClick={() => run('csv')}>CSV</button>
        <button className="btn sm" disabled={!!busy} onClick={() => run('xlsx')}>Excel</button>
        <button className="btn sm" disabled={!!busy} onClick={() => run('zip')}>ZIP</button>
        {sel.size > 0 && <button className="link" onClick={() => setSel(new Set())}>Clear</button>}
      </div>
      <div className="list">
        {shown.map((l) => (
          <div key={l.id} className={'leadrow ' + (sel.has(l.leadId) ? 'sel' : '')}>
            <input type="checkbox" checked={sel.has(l.leadId)} onChange={() => toggle(l.leadId)} aria-label="Select" />
            <button className="leadmain" onClick={() => go('lead/' + encodeURIComponent(l.leadId))}>
              <div className="l1"><b>{l.fullName || '(no name)'}</b> <QualityBadge v={l.leadQuality} /></div>
              <div className="l2">{[l.title, l.company].filter(Boolean).join(' · ') || <span className="muted">No company</span>}</div>
              <div className="l3 muted">
                {l.leadId}
                {cardCounts[l.leadId] ? ` · ${cardCounts[l.leadId]} card${cardCounts[l.leadId] > 1 ? 's' : ''}` : ''}
                {l.missingFields.length ? <span className="badge warn">Needs info</span> : null}
              </div>
            </button>
          </div>
        ))}
        {!shown.length && <p className="muted center">No leads yet. Tap ＋ New or use Capture.</p>}
      </div>
    </div>
  );
}
