import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/schema';
import { addCard, addNote, addVoice, softDelete } from '../../db/repos/leads';
import { autoFill, applyDetection, newSuggestions, detectContext, leadNotesText, writeSummary } from '../../services/assist';
import { saveLead, getLead, applyChanges } from '../../db/repos/leads';
import { detectFromText, type Detection } from '../../parse/noteDetector';
import NoteSuggestions from '../components/NoteSuggestions';
import { go } from '../router';
import { ImgBlob, AudioBlob } from '../components/MediaThumb';
import { QualityBadge, SourceBadge } from '../components/Badge';
import VoiceRecorder from '../components/VoiceRecorder';
import { FIELD_LABELS } from '../../services/missing';
import Buddy from '../components/Buddy';
import CodeImage from '../components/CodeImage';
import VoiceTranscript from '../components/VoiceTranscript';
import { leadToVCard } from '../../parse/codeParser';
import PresenceBanner from '../components/PresenceBanner';

export default function LeadDetail({ leadId, tab = 'info' }: { leadId: string; tab?: string }) {
  const lead = useLiveQuery(() => db.leads.where('leadId').equals(leadId).first(), [leadId]);
  const cards = useLiveQuery(() => db.cards.where('leadId').equals(leadId).sortBy('seq'), [leadId], []);
  const notes = useLiveQuery(() => db.notes.where('leadId').equals(leadId).reverse().sortBy('createdAt'), [leadId], []);
  const voice = useLiveQuery(() => db.voice.where('leadId').equals(leadId).sortBy('seq'), [leadId], []);
  const defs = useLiveQuery(() => db.fieldDefs.toArray(), [], []);
  const [note, setNote] = useState('');
  const [rec, setRec] = useState(false);
  const [big, setBig] = useState<Blob>();
  const fileRef = useRef<HTMLInputElement>(null);
  const [side, setSide] = useState<'F' | 'B' | 'O'>('F');
  // v0.5: details found in the notes that the lead does not have yet
  const [sugs, setSugs] = useState<Detection[]>([]);
  const [busy, setBusy] = useState('');
  useEffect(() => {
    if (!lead) return;
    let live = true;
    (async () => {
      const texts = await leadNotesText(leadId);
      const dets = texts.length ? detectFromText(texts.join('\n'), await detectContext()) : [];
      if (live) setSugs([...newSuggestions(lead, dets), ...dets.filter((d) => d.field.startsWith('fact.'))]);
    })();
    return () => { live = false; };
  }, [lead, notes.length, leadId]);

  if (lead === undefined) return <div className="screen"><p className="muted">Loading…</p></div>;
  if (!lead) return <div className="screen"><p>Lead not found.</p></div>;
  const t = (x: string) => go(`lead/${encodeURIComponent(leadId)}/${x}`);

  async function applySugs(ds: Detection[]) {
    if (!lead) return;
    const s = await db.settings.get('settings');
    let l = lead;
    for (const d of ds) l = applyDetection(l, d, 'suggestion', s?.defaultCountry ?? '');
    // v0.6: const r = await saveLead(l);
    const latest = await getLead(leadId);
    if (!latest) return;
    const r = await saveLead(applyChanges(lead, l, latest));
    if (r.status === 'duplicate') alert('That detail matches another lead (' + r.matches.map((m) => m.lead.leadId).join(', ') + '). Open Edit to merge them.');
  }

  async function refreshSummary() {
    if (!lead) return;
    setBusy('Writing summary…');
    try {
      const texts = await leadNotesText(leadId);
      const dets = texts.length ? detectFromText(texts.join('\n'), await detectContext()) : [];
      const sum = await writeSummary(texts, dets);
      // v0.6: if (sum.text) await saveLead({ ...lead, summary: sum.text, fieldSources: { ...lead.fieldSources, summary: { from: sum.from } } }, { force: true });
      const latest = sum.text ? await getLead(leadId) : undefined;
      if (latest) await saveLead({ ...latest, summary: sum.text, fieldSources: { ...latest.fieldSources, summary: { from: sum.from } } }, { force: true });
    } finally { setBusy(''); }
  }

  const row = (label: string, value?: string | null, src?: string, href?: string) =>
    value ? <div className="kv"><span>{label}</span><span>{href ? <a href={href}>{value}</a> : value} <SourceBadge from={src} /></span></div> : null;

  return (
    <div className="screen">
      <div className="topbar">
        <button className="link" onClick={() => go('leads')}>‹ Leads</button>
        <button className="btn" onClick={() => go('edit/' + encodeURIComponent(leadId))}>Edit</button>
      </div>
      <h1>{lead.fullName || '(no name)'} <QualityBadge v={lead.leadQuality} /></h1>
      <p className="muted">{[lead.title, lead.company].filter(Boolean).join(' · ')}</p>
      <p className="mono small muted">{lead.leadId}{lead.duplicateOf ? ` · merged into ${lead.duplicateOf}` : ''}</p>
      <PresenceBanner leadId={leadId} />
      {lead.missingFields.length > 0 && (
        <div className="panel warn">Missing: {lead.missingFields.map((f) => FIELD_LABELS[f] ?? f).join(', ')} <button className="link" onClick={() => go('edit/' + encodeURIComponent(leadId))}>Fill now</button></div>
      )}

      {/* v0.10: Bit points out the first gap worth filling, or cheers a complete lead */}
      {(() => {
        const first = (lead.fullName || '').split(' ')[0] || 'this lead';
        const gap = lead.missingFields.length ? `${first} is missing ${lead.missingFields.map((f) => FIELD_LABELS[f] ?? f).join(', ')}. Tap Edit and I will suggest values from the card and notes.`
          : !lead.phones.length ? `No phone number for ${first} yet. Add one so the team can call back.`
          : !lead.emails.length ? `No email for ${first} yet. Add one before you export.`
          : !lead.leadQuality ? `How hot is ${first}? Set the lead quality so exports sort the best leads first.`
          : !notes.length ? `Add a quick note about what ${first} needs while it is fresh.`
          : '';
        return <Buddy id={'lead-' + leadId} mood={gap ? 'alert' : 'happy'} msg={gap || `${first} looks complete. Nice work.`} />;
      })()}

      <div className="tabs">
        {/* v0.2: {['info', 'cards', 'notes', 'voice'].map((x) => ( */}
        {['info', 'cards', 'notes', 'voice', 'qr'].map((x) => (
          <button key={x} className={tab === x ? 'on' : ''} onClick={() => t(x)}>
            {x === 'qr' ? 'QR' : x[0].toUpperCase() + x.slice(1)}{x === 'cards' ? ` (${cards.length})` : x === 'notes' ? ` (${notes.length})` : x === 'voice' ? ` (${voice.length})` : ''}
          </button>
        ))}
      </div>

      {tab === 'info' && <NoteSuggestions dets={sugs} defs={defs} onApply={applySugs} />}
      {tab === 'info' && (
        <div className="panel">
          {lead.emails.map((e, i) => <div key={e.value}>{row(i ? 'Email ' + (i + 1) : 'Email', e.value, lead.fieldSources.emails?.from, 'mailto:' + e.value)}</div>)}
          {lead.phones.map((p, i) => <div key={p.e164}>{row(`${p.type[0].toUpperCase() + p.type.slice(1)}${i ? ' ' + (i + 1) : ''}`, p.display + (p.ext ? ` x${p.ext}` : ''), lead.fieldSources.phones?.from, 'tel:' + p.e164)}</div>)}
          {lead.websites.map((w) => <div key={w}>{row('Website', w, undefined, w)}</div>)}
          {row('LinkedIn', lead.linkedin, undefined, lead.linkedin)}
          {row('Location', [lead.address?.city, lead.address?.state, lead.address?.country].filter(Boolean).join(', '))}
          {row('Opportunity', lead.opportunityType, lead.fieldSources.opportunityType?.from)}
          {row('Status', lead.status)}
          {row('Source', lead.source)}
          {row('Event', lead.eventName)}
          {row('Tags', lead.tags.join(', '))}
          {defs.map((d) => { const v = lead.customFields[d.key]; return <div key={d.key}>{row(d.label, v === undefined || v === '' ? null : Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v))}</div>; })}
          {row('Summary', lead.summary)}
          <div className="actions small">
            <button className="link" disabled={!!busy || !notes.length} onClick={refreshSummary}>{busy || (lead.summary ? 'Rewrite summary from notes' : 'Write summary from notes')}</button>
          </div>
          {row('Created', `${new Date(lead.createdAt).toLocaleString()} by ${lead.createdBy}`)}
          {row('Updated', `${new Date(lead.updatedAt).toLocaleString()} by ${lead.updatedBy}`)}
        </div>
      )}

      {tab === 'cards' && (
        <div>
          <div className="actions">
            <select value={side} onChange={(e) => setSide(e.target.value as 'F' | 'B' | 'O')}><option value="F">Front</option><option value="B">Back</option><option value="O">Other</option></select>
            <button className="btn primary" onClick={() => fileRef.current?.click()}>＋ Add card image</button>
          </div>
          <div className="cardgrid">
            {cards.map((c) => (
              <figure key={c.id}>
                <ImgBlob blob={c.blob} alt={c.fileName} className="cardimg" onClick={() => setBig(c.blob)} />
                <figcaption className="mono small">{c.fileName}</figcaption>
              </figure>
            ))}
          </div>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) await addCard(leadId, f, side); e.target.value = ''; }} />
        </div>
      )}

      {tab === 'notes' && (
        <div>
          <textarea rows={3} placeholder="Add a note…" value={note} onChange={(e) => setNote(e.target.value)} />
          {/* v0.4: <button className="btn primary" disabled={!note.trim()} onClick={async () => { await addNote(leadId, note); setNote(''); }}>Add note</button> */}
          <button className="btn primary" disabled={!note.trim()} onClick={async () => { await addNote(leadId, note); setNote(''); void autoFill(leadId, 'note'); }}>Add note</button>
          <div className="list">
            {notes.map((n) => (
              <div key={n.id} className="note">
                <div>{n.text}</div>
                <div className="muted small">{new Date(n.createdAt).toLocaleString()} · {n.createdBy} · {n.kind}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'voice' && (
        <div>
          {rec ? <VoiceRecorder onDone={async (b, d) => { await addVoice(leadId, b, d); setRec(false); }} /> : <button className="btn primary" onClick={() => setRec(true)}>＋ Add voice note</button>}
          <div className="list">
            {voice.map((v) => (
              <div key={v.id} className="note">
                <div className="mono small">{v.fileName} · {v.durationSec ?? 0}s</div>
                <AudioBlob blob={v.blob} />
                {/* v0.3: {v.transcript ? <p>{v.transcript}</p> : <p className="muted small">Offline transcription arrives in build phase 4.</p>} */}
                <VoiceTranscript v={v} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'qr' && (
        <div>
          <h3>Contact QR code</h3>
          <p className="muted small">Scanning this with any phone camera offers to save the contact. It also brings the lead into this app on another phone (QR / barcode scan).</p>
          <CodeImage type="qrcode" text={leadToVCard(lead)} fileName={`${lead.leadId}_contact_qr.png`} />
          <h3>Lead ID barcode</h3>
          <p className="muted small">Useful for printed labels or badges.</p>
          <CodeImage type="code128" text={lead.leadId} fileName={`${lead.leadId}_barcode.png`} />
        </div>
      )}

      <button className="link danger" onClick={async () => { if (confirm('Move this lead to the bin? It is kept as a soft delete.')) { await softDelete(leadId); go('leads'); } }}>Delete lead</button>

      {big && <div className="sheet-bg" onClick={() => setBig(undefined)}><ImgBlob blob={big} alt="Card" className="fullimg" /></div>}
    </div>
  );
}
