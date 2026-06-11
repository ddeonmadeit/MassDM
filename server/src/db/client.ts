import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { config } from '../lib/config.ts';
import { SCHEMA_SQL } from './schema.ts';

const dbPath = resolve(process.cwd(), config.databasePath);
const dir = dirname(dbPath);
if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

/** Apply the schema. Idempotent — safe to run on every boot. */
export function initSchema(): void {
  db.exec(SCHEMA_SQL);
}
