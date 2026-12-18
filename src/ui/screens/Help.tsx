/**
 * v0.11: the in-app help guide. Short sections you can search, open and close, plus the guided demo.
 * Everything is part of the app, so it works offline.
 */
import { useEffect, useMemo, useState } from 'react';
import { go } from '../router';
import Icon from '../components/Icon';
import { startTour } from '../tour';
import { startDemo, inDemoMode, onSampleData, exitDemo } from '../../demo/mode';

interface Sec { id: string; icon: string; title: string; body: string[] }

const SECTIONS: Sec[] = [
  { id: 'start', icon: 'home', title: 'Getting started', body: [
    'Open the Menu, tap your name and fill in your profile. Your name goes on every lead you add or change.',
    'Home shows today\'s numbers, what needs you and your recent activity. Tap any tile to open that list.',
    'Everything is saved on this phone and works without internet. Card reading, voice notes and summaries run on the phone too, once their files are downloaded under Settings > AI models.'] },
  { id: 'scan', icon: 'scan', title: 'Scanning cards and codes', body: [
    'Tap the big Scan button. Pick Card photo for one card, Front and back for a two-sided card, Batch for up to 6 cards in one photo, QR or barcode, From gallery, Voice note, or Type it in.',
    'Hold the card flat in good light and fill the frame. Scans are read in the background, so you can keep scanning.',
    // v0.13: 'Handwritten cards and notes are read too. Check them in Review, as handwriting is harder to read.'] },
    'Handwritten cards and notes are read too. Check them in Review, as handwriting is harder to read.',
    'Right after each scan, a quick step asks for lead quality, opportunity type, a note and a voice note. Everything is saved the moment you enter it, even if you close the app. Skip anything; it stays as a reminder on the lead. Turn the step off in Settings.'] },
  { id: 'review', icon: 'inbox', title: 'Review', body: [
    'Every scan waits in Review until you save it. The Scan button shows how many are waiting.',
    'Each field shows where it came from. Fix anything, pick quality, type and status, then save.',
    'If a lead with the same email, phone or company already exists, Review warns you before saving.'] },
  { id: 'leads', icon: 'leads', title: 'Leads list', body: [
    'Search by name, company, email, phone or lead ID. Chips filter by quality, missing details or today.',
    'Swipe a lead left to call, email or add a note. Hold a lead to select several, then export them.'] },
  { id: 'lead', icon: 'edit', title: 'A lead\'s page', body: [
    'The top card shows the person, tags and quick actions: call, email, website, note and voice.',
    'Tap "+ quality, type, status" to set them in one sheet. The pen at the top edits every field.',
    'Tabs: Info (details and your custom fields), Notes, Voice, Cards (photos), QR (share the contact) and History (who did what).'] },
  { id: 'notes', icon: 'mic', title: 'Notes and voice notes', body: [
    'Type a note, or record a voice note. Voice notes are turned into text and a short summary on the phone.',
    'Write things like "hot lead, budget 10 lakh, call next Monday" and the app suggests quality, budget and follow-up.'] },
  { id: 'dups', icon: 'dup', title: 'Duplicates', body: [
    'Leads that share an email, phone, website or a very similar name and company are listed under Menu > Duplicates.',
    'Merge keeps one lead with everything from both. Keep both marks the pair as checked.'] },
  { id: 'export', icon: 'export', title: 'Export', body: [
    'Export to CSV, Excel, or a ZIP with the spreadsheet, every card photo and every voice note.',
    'Files are named after their lead ID, so photos and rows always match. Zoho CRM column names are ready for import.'] },
  { id: 'team', icon: 'team', title: 'Teamwork, offline', body: [
    'Phones at the same place join the same Wi-Fi or one phone\'s hotspot. On Team, one phone shows a QR code and the other scans it, then the answer code goes back the same way.',
    'Linked phones share new and changed leads as they happen, and catch up on their own when a phone comes back.',
    'Each phone keeps its own lead ID prefix, so IDs never clash. Who added or changed what shows in each lead\'s History.'] },
  { id: 'profile', icon: 'settings', title: 'Profile and settings', body: [
    'Profile: your name, email, phone, role and team. Only your name is shared with linked phones.',
    // v0.13: 'Settings: themes, Bit and his voice, quotes and emoji, custom fields, dropdown values, lead ID format, required fields and AI models.'] },
    'Theme: tap the theme button at the top right of any screen to pick Neon Grid, Dark, Light or Phone setting. It is also in the Menu and Settings.',
    'Settings: themes, Bit and his voice, quotes and emoji, custom fields, dropdown values, lead ID format, required fields and AI models.'] },
  { id: 'bit', icon: 'bolt', title: 'Bit, the buddy bot', body: [
    'Bit floats above the tab bar. A dot means he has something to tell you about this screen. Tap him for tips, a quote or help.',
    'Bit can speak with your phone\'s own voice. Tap the speaker in his panel, or use Settings > Look, to mute him or hide him.'] }
];

export default function Help({ section }: { section?: string }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string>(section ?? 'start');
  const ql = q.trim().toLowerCase();
  const shown = useMemo(() => (ql ? SECTIONS.filter((s) => (s.title + ' ' + s.body.join(' ')).toLowerCase().includes(ql)) : SECTIONS), [ql]);
  useEffect(() => { if (section) document.getElementById('help-' + section)?.scrollIntoView({ block: 'start' }); }, [section]);

  const tour = () => { if (onSampleData()) { startTour(); } else { startDemo(); } };

  return (
    <div className="screen">
      <button className="link back" onClick={() => go('more')}>‹ Menu</button>
      <p className="path">bcs://help</p>
      <h1>Help guide</h1>

      <div className="demo-card" id="help-demo">
        <div className="grow">
          <b>Guided demo</b>
          <p className="muted small">
            {onSampleData()
              ? 'You are on sample data. Bit walks you through every screen in about two minutes.'
              : 'Try the whole app on sample data. Your own leads stay safe and untouched, and you can exit any time.'}
          </p>
        </div>
        <button className="btn primary" onClick={tour}>Start the tour</button>
        {inDemoMode() && <button className="btn" onClick={() => void exitDemo()}>Exit demo</button>}
      </div>

      <label className="searchbox"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search help" aria-label="Search help" /></label>

      <div className="help-list">
        {shown.map((s) => (
          <section key={s.id} id={'help-' + s.id} className={'help-sec' + (open === s.id || ql ? ' open' : '')}>
            <button className="help-h" aria-expanded={open === s.id || !!ql} onClick={() => setOpen(open === s.id ? '' : s.id)}>
              <span className="mrow-ic"><Icon name={s.icon} size={18} /></span>
              <b className="grow">{s.title}</b>
              <Icon name="chevron" size={16} className="muted help-chev" />
            </button>
            {(open === s.id || !!ql) && <div className="help-b">{s.body.map((p, i) => <p key={i}>{p}</p>)}</div>}
          </section>
        ))}
        {!shown.length && <p className="muted">Nothing matches "{q}". Try another word, or ask Bit.</p>}
      </div>
    </div>
  );
}
