import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/schema';
import { go } from '../router';
import { pendingMedia } from '../pending';
import VoiceRecorder from '../components/VoiceRecorder';
import { enqueueScan } from '../../services/scanQueue';
import Buddy, { hello } from '../components/Buddy';

export default function Home() {
  const settings = useLiveQuery(() => db.settings.get('settings'));
  const total = useLiveQuery(() => db.leads.where('deleted').equals(0).count(), [], 0);
  const needsInfo = useLiveQuery(async () => (await db.leads.where('deleted').equals(0).toArray()).filter((l) => l.missingFields.length).length, [], 0);
  const fileRef = useRef<HTMLInputElement>(null);
  const backRef = useRef<HTMLInputElement>(null);
  const [showRec, setShowRec] = useState(false);
  const toReview = useLiveQuery(() => db.drafts.count(), [], 0);
  const galleryRef = useRef<HTMLInputElement>(null);

  // v0.1 (replaced in v0.2: photos now go to the background reading queue):
  // function onCard(files: FileList | null, side: 'F' | 'B') {
  //   if (!files?.length) return;
  //   [...files].forEach((f) => pendingMedia.addCard(f, side));
  //   go('new');
  // }
  async function onCard(files: FileList | null, side: 'F' | 'B') {
    if (!files?.length) return;
    for (const f of [...files]) await enqueueScan('card', [{ blob: f, side }]);
    go('review');
  }

  return (
    <div className="screen">
      <header className="hero">
        {/* v0.4: <h1>Capture a lead</h1> */}
        <p className="brand">BCS · Business Card Scanner</p>
        <h1>Capture a lead</h1>
        <p className="muted">
          {settings?.currentEvent ? <>Event: <b>{settings.currentEvent}</b> · </> : null}
          {total} leads{needsInfo ? <> · <a href="#/leads/needs-info">{needsInfo} need info</a></> : null}
        </p>
      </header>

      {/* v0.10: Bit greets you and points at what needs you first */}
      <Buddy id="home" mood={toReview || needsInfo ? 'happy' : 'party'} msg={
        hello(settings?.userName) + '! ' + (toReview ? `${toReview} scan${toReview > 1 ? 's are' : ' is'} read and waiting in Review.`
          : needsInfo ? `${needsInfo} lead${needsInfo > 1 ? 's need' : ' needs'} a detail or two.`
          : total ? `All ${total} leads are in shape. Scan the next card when you are ready.` : 'Scan your first card and I will read it for you, no internet needed.')} />

      {toReview > 0 && (
        <button className="row" onClick={() => go('review')}><b>{toReview} scan{toReview > 1 ? 's' : ''} to review</b> <span className="muted">· open to check and save as leads</span></button>
      )}

      <div className="grid2">
        {/* v0.1:
        <button className="tile" onClick={() => fileRef.current?.click()}>
          <span className="big">▭</span>Card photo<small>Front side</small>
        </button>
        <button className="tile" onClick={() => backRef.current?.click()}>
          <span className="big">▭▭</span>Front + back<small>Pick both images</small>
        </button>
        */}
        <button className="tile" onClick={() => go('camera/single')}>
          <span className="big">▭</span>Scan cards<small>Camera, auto-capture</small>
        </button>
        <button className="tile" onClick={() => go('camera/front-back')}>
          <span className="big">▭▭</span>Front + back<small>Two sides, one lead</small>
        </button>
        <button className="tile" onClick={() => setShowRec((v) => !v)}>
          <span className="big">🎙</span>Voice note<small>New lead from voice</small>
        </button>
        <button className="tile" onClick={() => go('new')}>
          <span className="big">✎</span>Manual entry<small>Type details</small>
        </button>
        {/* v0.1:
        <button className="tile soon" disabled title="Coming in build phase 2">
          <span className="big">▦</span>Batch scan<small>Phase 2</small>
        </button>
        */}
        <button className="tile" onClick={() => go('camera/batch')}>
          <span className="big">▦</span>Batch scan<small>Several cards, one photo</small>
        </button>
        <button className="tile" onClick={() => galleryRef.current?.click()}>
          <span className="big">🖼</span>From gallery<small>Pick card photos</small>
        </button>
        {/* v0.2:
        <button className="tile soon" disabled title="Coming in build phase 3">
          <span className="big">⌗</span>QR / Barcode<small>Phase 3</small>
        </button>
        */}
        <button className="tile" onClick={() => go('camera/qr')}>
          <span className="big">⌗</span>QR / Barcode<small>Scan a code</small>
        </button>
      </div>

      {showRec && (
        <div className="panel">
          <VoiceRecorder onDone={(blob, d) => { pendingMedia.addVoice(blob, d); go('new'); }} />
        </div>
      )}

      {/* v0.1: <p className="muted small">Automatic card reading arrives in build phase 2. For now, photos are saved and linked to the lead with their final file names.</p> */}
      <p className="muted small">Cards are read on this device in the background. You can keep scanning and check them later under Review.</p>

      <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={(e) => { void onCard(e.target.files, 'F'); e.target.value = ''; }} />
      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onCard(e.target.files, 'F')} />
      <input ref={backRef} type="file" accept="image/*" multiple hidden onChange={(e) => {
        const fs = e.target.files; if (!fs?.length) return;
        [...fs].forEach((f, i) => pendingMedia.addCard(f, i === 1 ? 'B' : i === 0 ? 'F' : 'O'));
        go('new');
      }} />
    </div>
  );
}
