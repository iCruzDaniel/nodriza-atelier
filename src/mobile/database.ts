import { Capacitor } from "@capacitor/core";
import {
  CapacitorSQLite,
  SQLiteConnection,
  type SQLiteDBConnection,
} from "@capacitor-community/sqlite";

const DATABASE_NAME = "nodriza_offline";
const sqlite = new SQLiteConnection(CapacitorSQLite);
let databasePromise: Promise<SQLiteDBConnection> | null = null;

export interface QueuedMutation {
  id: number;
  url: string;
  method: string;
  body: string | null;
  baseBody: string | null;
  status: "pending" | "conflict";
  conflictType: "version" | "rejected" | null;
  serverBody: string | null;
}

export interface OfflineStatus {
  queued: number;
  conflicts: number;
}

export async function getMobileDatabase(): Promise<SQLiteDBConnection> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error("La base SQLite local está disponible en la app Android.");
  }

  if (!databasePromise) {
    databasePromise = openDatabase().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

async function openDatabase(): Promise<SQLiteDBConnection> {
  const secretStatus = await sqlite.isSecretStored();
  if (!secretStatus.result) {
    const randomBytes = crypto.getRandomValues(new Uint8Array(32));
    const passphrase = Array.from(randomBytes, (byte) =>
      byte.toString(16).padStart(2, "0")
    ).join("");
    await sqlite.setEncryptionSecret(passphrase);
  }

  const consistency = await sqlite.checkConnectionsConsistency();
  const isConnected = await sqlite.isConnection(DATABASE_NAME, false);
  if (consistency.result && isConnected.result) {
    const connection = await sqlite.retrieveConnection(DATABASE_NAME, false);
    await connection.open();
    await createSchema(connection);
    return connection;
  }

  await sqlite.createConnection(DATABASE_NAME, true, "secret", 1, false);
  const connection = await sqlite.retrieveConnection(DATABASE_NAME, false);
  await connection.open();
  await createSchema(connection);
  return connection;
}

async function createSchema(database: SQLiteDBConnection): Promise<void> {
  await database.execute(`
    CREATE TABLE IF NOT EXISTS api_cache (
      url TEXT PRIMARY KEY NOT NULL,
      body TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sync_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL,
      method TEXT NOT NULL,
      body TEXT,
      base_body TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      conflict_type TEXT,
      server_body TEXT,
      created_at TEXT NOT NULL
    );
  `);
  const columns = await database.query("PRAGMA table_info(sync_queue)");
  if (!columns.values?.some((column) => column.name === "conflict_type")) {
    await database.execute(
      "ALTER TABLE sync_queue ADD COLUMN conflict_type TEXT"
    );
  }
}

export async function readCachedResponse(url: string): Promise<string | null> {
  const database = await getMobileDatabase();
  const result = await database.query(
    "SELECT body FROM api_cache WHERE url = ?",
    [url]
  );
  const body = result.values?.[0]?.body;
  return typeof body === "string" ? body : null;
}

export async function cacheResponse(url: string, body: string): Promise<void> {
  const database = await getMobileDatabase();
  await database.run(
    `INSERT INTO api_cache (url, body, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(url) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at`,
    [url, body, new Date().toISOString()]
  );
}

export async function queueMutation(input: {
  url: string;
  method: string;
  body: string | null;
  baseBody: string | null;
}): Promise<void> {
  const database = await getMobileDatabase();
  await database.run(
    `INSERT INTO sync_queue (url, method, body, base_body, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [
      input.url,
      input.method,
      input.body,
      input.baseBody,
      new Date().toISOString(),
    ]
  );
}

export async function getQueuedMutations(): Promise<QueuedMutation[]> {
  const database = await getMobileDatabase();
  const result = await database.query(
    `SELECT id, url, method, body, base_body AS baseBody, status,
            conflict_type AS conflictType,
            server_body AS serverBody
     FROM sync_queue
     ORDER BY id`
  );
  return (result.values ?? []).map((row) => ({
    id: Number(row.id),
    url: String(row.url),
    method: String(row.method),
    body: typeof row.body === "string" ? row.body : null,
    baseBody: typeof row.baseBody === "string" ? row.baseBody : null,
    status: row.status === "conflict" ? "conflict" : "pending",
    conflictType:
      row.conflictType === "version" || row.conflictType === "rejected"
        ? row.conflictType
        : null,
    serverBody: typeof row.serverBody === "string" ? row.serverBody : null,
  }));
}

export async function updateQueuedMutation(
  id: number,
  update: {
    status: "pending" | "conflict";
    serverBody: string | null;
    conflictType?: "version" | "rejected" | null;
  }
): Promise<void> {
  const database = await getMobileDatabase();
  await database.run(
    `UPDATE sync_queue
     SET status = ?, server_body = ?, conflict_type = ?
     WHERE id = ?`,
    [update.status, update.serverBody, update.conflictType ?? null, id]
  );
}

export async function removeQueuedMutation(id: number): Promise<void> {
  const database = await getMobileDatabase();
  await database.run("DELETE FROM sync_queue WHERE id = ?", [id]);
}

export async function getOfflineStatus(): Promise<OfflineStatus> {
  const database = await getMobileDatabase();
  const result = await database.query(
    `SELECT COUNT(*) AS queued,
            SUM(CASE WHEN status = 'conflict' THEN 1 ELSE 0 END) AS conflicts
     FROM sync_queue`
  );
  const row = result.values?.[0];
  return {
    queued: Number(row?.queued ?? 0),
    conflicts: Number(row?.conflicts ?? 0),
  };
}
