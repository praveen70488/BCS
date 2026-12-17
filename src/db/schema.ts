import Dexie, { type Table } from 'dexie';
import { installClockHooks } from '../sync/clocks';
import type { Lead, Card, Note, VoiceNote, CustomFieldDef, Picklist, DuplicateLog, Settings, Draft } from './types';

export class LeadDB extends Dexie {
  leads!: Table<Lead, string>;
  cards!: Table<Card, string>;
  notes!: Table<Note, string>;
  voice!: Table<VoiceNote, string>;
  fieldDefs!: Table<CustomFieldDef, string>;
  picklists!: Table<Picklist, string>;
  dupLog!: Table<DuplicateLog, string>;
  settings!: Table<Settings, string>;
  drafts!: Table<Draft, string>;

  // the database keeps its first name so data saved by earlier versions stays readable after the rename to BCS
  constructor(name = 'offline-lead-app') {
    super(name);
    this.version(1).stores({
      leads: 'id, &leadId, updatedAt, createdAt, deleted, leadQuality, opportunityType, status, eventName, *emailKeys, *phoneKeys, domainKey, nameKey, companyKey, duplicateOf',
      cards: 'id, leadId, &cardCode, dHash, createdAt',
      notes: 'id, leadId, createdAt',
      voice: 'id, leadId, createdAt, status',
      fieldDefs: 'key',
      picklists: 'key',
      dupLog: 'id, leadIdA, leadIdB, at',
      settings: 'id'
    });
    // v2 (build phase 2): scan drafts / background job queue
    this.version(2).stores({ drafts: 'id, status, createdAt, kind, parentId' });
    // v0.6: per-field edit clocks for offline teamwork (stored on the lead itself, no index needed)
    installClockHooks(this);
  }
}

export const db = new LeadDB();

/** Ask the browser not to evict our data (important on iOS/Android when storage is low). */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch { /* ignore */ }
  return false;
}
