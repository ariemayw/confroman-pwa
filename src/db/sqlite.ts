import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import sqlWasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { AppState, Interaction, Mission } from '../types/confroman';

let SQL: SqlJsStatic | null = null;
let db: Database | null = null;

export async function initSQLiteEngine(): Promise<boolean> {
  try {
    SQL = await initSqlJs({
      locateFile: () => sqlWasmUrl
    });
    db = new SQL.Database();
    createSchema(db);
    return true;
  } catch {
    return false;
  }
}

function createSchema(targetDb: Database) {
  targetDb.run(`
    CREATE TABLE IF NOT EXISTS missions (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, managed_by TEXT,
      telephone TEXT, email TEXT, description TEXT, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS interactions (
      id TEXT PRIMARY KEY, mission_id TEXT NOT NULL, name TEXT NOT NULL,
      description TEXT, created_at TEXT, messages_json TEXT
    );
    CREATE TABLE IF NOT EXISTS parties (
      id TEXT PRIMARY KEY, interaction_id TEXT NOT NULL, name TEXT NOT NULL,
      code TEXT NOT NULL, color TEXT NOT NULL, sort_order INTEGER
    );
    CREATE TABLE IF NOT EXISTS options (
      id TEXT PRIMARY KEY, interaction_id TEXT NOT NULL, party_id TEXT NOT NULL,
      text TEXT NOT NULL, sort_order INTEGER
    );
    CREATE TABLE IF NOT EXISTS position_cells (
      interaction_id TEXT NOT NULL, party_id TEXT NOT NULL, option_id TEXT NOT NULL, val TEXT NOT NULL,
      PRIMARY KEY (interaction_id, party_id, option_id)
    );
    CREATE TABLE IF NOT EXISTS intentions (
      interaction_id TEXT NOT NULL, option_id TEXT NOT NULL, stated_val TEXT NOT NULL, present_val TEXT NOT NULL,
      PRIMARY KEY (interaction_id, option_id)
    );
    CREATE TABLE IF NOT EXISTS preferences (
      interaction_id TEXT NOT NULL, party_id TEXT NOT NULL, target_party_id TEXT NOT NULL,
      pref_val TEXT NOT NULL, prefers_over_own INTEGER DEFAULT 0,
      PRIMARY KEY (interaction_id, party_id, target_party_id)
    );
    CREATE TABLE IF NOT EXISTS doubts (
      interaction_id TEXT NOT NULL, doubt_type TEXT NOT NULL, doubter_party_id TEXT NOT NULL, target_party_id TEXT NOT NULL,
      PRIMARY KEY (interaction_id, doubt_type, doubter_party_id, target_party_id)
    );
  `);
}

export function syncStateToSQLite(state: AppState) {
  if (!db) return;
  try {
    db.run('BEGIN TRANSACTION');
    ['doubts','preferences','intentions','position_cells','options','parties','interactions','missions'].forEach((t) => {
      db!.run(`DELETE FROM ${t}`);
    });
    const insM = db.prepare('INSERT INTO missions VALUES (?,?,?,?,?,?,?)');
    const insI = db.prepare('INSERT INTO interactions VALUES (?,?,?,?,?,?)');
    const insP = db.prepare('INSERT INTO parties VALUES (?,?,?,?,?,?)');
    const insO = db.prepare('INSERT INTO options VALUES (?,?,?,?,?)');
    const insPos = db.prepare('INSERT INTO position_cells VALUES (?,?,?,?)');
    const insInt = db.prepare('INSERT INTO intentions VALUES (?,?,?,?)');
    const insPref = db.prepare('INSERT INTO preferences VALUES (?,?,?,?,?)');
    const insD = db.prepare('INSERT INTO doubts VALUES (?,?,?,?)');

    for (const m of state.missions) {
      insM.run([m.id, m.name, m.managedBy || '', m.telephone || '', m.email || '', m.description || '', m.createdAt || '']);
      for (const inter of m.interactions) {
        insI.run([inter.id, m.id, inter.name, inter.description || '', inter.createdAt || '', JSON.stringify(inter.messages || {})]);
        inter.parties.forEach((p, idx) => insP.run([p.id, inter.id, p.name, p.code, p.color, idx]));
        inter.options.forEach((o, idx) => {
          insO.run([o.id, inter.id, o.partyId, o.text, idx]);
          insInt.run([inter.id, o.id, inter.statedIntentions?.[o.id] || 'any', inter.presentIntentions?.[o.id] || 'any']);
        });
        for (const p of inter.parties) {
          for (const o of inter.options) {
            insPos.run([inter.id, p.id, o.id, inter.positions?.[p.id]?.[o.id] || 'any']);
          }
          for (const other of inter.parties) {
            if (p.id === other.id) continue;
            const k = `${p.id}:${other.id}`;
            insPref.run([inter.id, p.id, other.id, inter.preferences?.[k] || 'prefer_pos', inter.positioningPrefs?.[k] ? 1 : 0]);
            if (inter.doubts?.threat?.[k]) insD.run([inter.id, 'threat', p.id, other.id]);
            if (inter.doubts?.coop?.[k]) insD.run([inter.id, 'coop', p.id, other.id]);
          }
        }
      }
    }
    [insM, insI, insP, insO, insPos, insInt, insPref, insD].forEach((s) => s.free());
    db.run('COMMIT');
  } catch {
    try { db.run('ROLLBACK'); } catch {}
  }
}

export function exportSQLiteBytes(state: AppState): Uint8Array | null {
  if (!db) return null;
  syncStateToSQLite(state);
  return db.export();
}

export function importSQLiteBytes(bytes: Uint8Array, fallbackState: AppState): AppState {
  if (!SQL) throw new Error('SQLite WASM not initialized');
  const loaded = new SQL.Database(bytes);
  const mRes = loaded.exec('SELECT id, name, managed_by, telephone, email, description, created_at FROM missions');
  if (!mRes.length) throw new Error('Invalid Confroman SQLite file');

  const missions: Mission[] = mRes[0].values.map((r) => ({
    id: String(r[0]), name: String(r[1]), managedBy: String(r[2] || ''),
    telephone: String(r[3] || ''), email: String(r[4] || ''),
    description: String(r[5] || ''), createdAt: String(r[6] || ''), interactions: []
  }));
  const mMap = Object.fromEntries(missions.map((m) => [m.id, m]));
  const iMap: Record<string, Interaction> = {};

  const iRes = loaded.exec('SELECT id, mission_id, name, description, created_at, messages_json FROM interactions');
  if (iRes.length) {
    for (const r of iRes[0].values) {
      let msgs = { rationale: '', evidence: '', comprehensibility: '', emotionalAcceptability: '', coordination: '' };
      try { if (r[5]) msgs = { ...msgs, ...JSON.parse(String(r[5])) }; } catch {}
      const inter: Interaction = {
        id: String(r[0]), name: String(r[2]), description: String(r[3] || ''), createdAt: String(r[4] || ''),
        parties: [], options: [], positions: {}, statedIntentions: {}, presentIntentions: {},
        preferences: {}, positioningPrefs: {}, doubts: { threat: {}, coop: {} }, messages: msgs
      };
      mMap[String(r[1])]?.interactions.push(inter);
      iMap[inter.id] = inter;
    }
  }
  const pRes = loaded.exec('SELECT id, interaction_id, name, code, color FROM parties ORDER BY sort_order ASC');
  if (pRes.length) {
    for (const r of pRes[0].values) {
      const it = iMap[String(r[1])];
      if (it) {
        it.parties.push({ id: String(r[0]), name: String(r[2]), code: String(r[3]), color: String(r[4]) });
        it.positions[String(r[0])] = {};
      }
    }
  }
  const oRes = loaded.exec('SELECT id, interaction_id, party_id, text FROM options ORDER BY sort_order ASC');
  if (oRes.length) {
    for (const r of oRes[0].values) {
      iMap[String(r[1])]?.options.push({ id: String(r[0]), partyId: String(r[2]), text: String(r[3]) });
    }
  }
  const posRes = loaded.exec('SELECT interaction_id, party_id, option_id, val FROM position_cells');
  if (posRes.length) {
    for (const r of posRes[0].values) {
      const it = iMap[String(r[0])];
      if (it) {
        it.positions[String(r[1])] = it.positions[String(r[1])] || {};
        it.positions[String(r[1])][String(r[2])] = String(r[3]) as any;
      }
    }
  }
  const intRes = loaded.exec('SELECT interaction_id, option_id, stated_val, present_val FROM intentions');
  if (intRes.length) {
    for (const r of intRes[0].values) {
      const it = iMap[String(r[0])];
      if (it) {
        it.statedIntentions[String(r[1])] = String(r[2]) as any;
        it.presentIntentions[String(r[1])] = String(r[3]) as any;
      }
    }
  }
  const prefRes = loaded.exec('SELECT interaction_id, party_id, target_party_id, pref_val, prefers_over_own FROM preferences');
  if (prefRes.length) {
    for (const r of prefRes[0].values) {
      const it = iMap[String(r[0])];
      if (it) {
        const k = `${r[1]}:${r[2]}`;
        it.preferences[k] = String(r[3]) as any;
        if (r[4]) it.positioningPrefs[k] = true;
      }
    }
  }
  const dRes = loaded.exec('SELECT interaction_id, doubt_type, doubter_party_id, target_party_id FROM doubts');
  if (dRes.length) {
    for (const r of dRes[0].values) {
      const it = iMap[String(r[0])];
      if (it) {
        const k = `${r[2]}:${r[3]}`;
        if (r[1] === 'threat') it.doubts.threat[k] = true;
        if (r[1] === 'coop') it.doubts.coop[k] = true;
      }
    }
  }
  db = loaded;
  return {
    ...fallbackState,
    missions,
    selectedMissionId: missions[0]?.id || '',
    selectedInteractionId: missions[0]?.interactions[0]?.id || ''
  };
}
