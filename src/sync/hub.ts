// v0.6: keeps every open link to other phones, tells them about local changes as they happen,
// and passes on "who is looking at which lead" so people working together see each other.
import { db, type LeadDB } from '../db/schema';
import { getSettings, actor } from '../services/settings';
import { SyncPeer, SYNC_TABLES, type SyncTable, type Transport, type PeerInfo } from './engine';

export interface Presence { origin: string; name: string; leadId: string | null; seq: number; sid?: string; at: number }

type Listener = () => void;

export class SyncHub {
  peers: SyncPeer[] = [];
  presence = new Map<string, Presence>();
  private listeners = new Set<Listener>();
  private pending = new Map<string, [SyncTable, string]>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private seq = 0;
  private viewing: string | null = null;
  private beat: ReturnType<typeof setInterval> | null = null;
  private hooked = false;
  // v0.7: changes each time the app starts, so a phone that reopened is not ignored for counting from 1 again
  private sid = Math.random().toString(36).slice(2, 10);
  private myDevice = '';

  constructor(private d: LeadDB = db) {}

  subscribe(f: Listener) { this.listeners.add(f); return () => { this.listeners.delete(f); }; }
  private emit() { this.listeners.forEach((f) => f()); }

  private hook() {
    if (this.hooked) return;
    this.hooked = true;
    for (const table of SYNC_TABLES) {
      const t = this.d.table(table);
      const key = (pk: unknown, obj?: Record<string, unknown>) => String(pk ?? obj?.id ?? obj?.key);
      const mark = (id: string) => this.changed(table, id);
      t.hook('creating', function (pk, obj) { this.onsuccess = (k) => mark(key(k ?? pk, obj as Record<string, unknown>)); });
      t.hook('updating', function (_m, pk) { this.onsuccess = () => mark(key(pk)); });
    }
  }

  /** A record changed here (typed by this user or copied from another phone): tell everyone. */
  private changed(table: SyncTable, id: string) {
    if (!this.peers.length) return;
    this.pending.set(table + '\u0000' + id, [table, id]);
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      const items = [...this.pending.values()];
      this.pending.clear();
      for (const p of this.peers) if (p.stats.status !== 'closed') void p.announce(items);
    }, 250);
  }

  async me(): Promise<PeerInfo> {
    const s = await getSettings(this.d);
    this.myDevice = s.deviceCode;
    return { device: s.deviceCode, name: actor(s) };
  }

  /** Start syncing over a new link. */
  async add(t: Transport): Promise<SyncPeer> {
    this.hook();
    const p = new SyncPeer(this.d, t, await this.me());
    p.onChange = () => {
      if (p.stats.status === 'closed') this.drop(p);
      this.emit();
    };
    p.onPresence = (m) => this.gotPresence(m, p);
    this.peers.push(p);
    this.startBeat();
    this.emit();
    await p.start();
    void this.sendPresence();
    return p;
  }

  private drop(p: SyncPeer) {
    this.peers = this.peers.filter((x) => x !== p);
    if (p.remote) this.presence.delete(p.remote.device);
    if (!this.peers.length) this.stopBeat();
  }

  disconnectAll() {
    for (const p of [...this.peers]) p.close();
    this.peers = [];
    this.presence.clear();
    this.stopBeat();
    this.emit();
  }

  /** Which lead this user has open (null when none). */
  setViewing(leadId: string | null) {
    if (this.viewing === leadId) return;
    this.viewing = leadId;
    void this.sendPresence();
  }

  private async sendPresence() {
    if (!this.peers.length) return;
    const me = await this.me();
    const msg = { origin: me.device, name: me.name, leadId: this.viewing, seq: ++this.seq, sid: this.sid };
    for (const p of this.peers) if (p.stats.status !== 'closed') p.sendPresence(msg);
  }

  private gotPresence(m: { origin: string; name: string; leadId: string | null; seq: number; sid?: string }, from: SyncPeer) {
    // v0.7: this phone's own note, passed back round a ring of phones
    if (m.origin === this.myDevice) return;
    const old = this.presence.get(m.origin);
    // v0.6: if (old && old.seq >= m.seq && Date.now() - old.at < 60000) return;
    if (old && old.sid === m.sid && old.seq >= m.seq) return;
    this.presence.set(m.origin, { ...m, at: Date.now() });
    // pass it on so phones that only reach each other through this one still see it
    for (const p of this.peers) if (p !== from && p.stats.status !== 'closed') p.sendPresence(m);
    this.emit();
  }

  /** Other people who have this lead open right now. */
  othersOn(leadId: string): Presence[] {
    const now = Date.now();
    return [...this.presence.values()].filter((p) => p.leadId === leadId && now - p.at < 45000);
  }

  private startBeat() {
    if (this.beat) return;
    this.beat = setInterval(() => { void this.sendPresence(); this.emit(); }, 15000);
  }
  private stopBeat() { if (this.beat) clearInterval(this.beat); this.beat = null; }
}

export const hub = new SyncHub();
