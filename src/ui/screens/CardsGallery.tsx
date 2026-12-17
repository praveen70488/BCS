import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/schema';
import { ImgBlob } from '../components/MediaThumb';
import { go } from '../router';

export default function CardsGallery() {
  const cards = useLiveQuery(() => db.cards.reverse().sortBy('createdAt'), [], []);
  const [q, setQ] = useState('');
  const shown = cards.filter((c) => !q || c.fileName.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="screen">
      <h1>Cards <small className="muted">{shown.length}</small></h1>
      <input className="search" placeholder="Search by lead ID, company or name" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="cardgrid">
        {shown.map((c) => (
          <figure key={c.id} onClick={() => go(`lead/${encodeURIComponent(c.leadId)}/cards`)}>
            <ImgBlob blob={c.blob} alt={c.fileName} className="cardimg" />
            <figcaption className="mono small">{c.fileName}</figcaption>
          </figure>
        ))}
      </div>
      {!shown.length && <p className="muted center">No card images yet.</p>}
    </div>
  );
}
