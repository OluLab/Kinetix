import { db, TABLES } from './db';

const FORMAT = 'kinetix-backup';

/** Dump every table to a JSON file and hand it to the iOS share sheet / download. */
export async function exportBackup() {
  const data: Record<string, unknown[]> = {};
  for (const t of TABLES) data[t] = await db.table(t).toArray();
  const json = JSON.stringify({ format: FORMAT, version: 1, exportedAt: new Date().toISOString(), data });
  const name = `kinetix-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([json], name, { type: 'application/json' });

  // On iPhone the share sheet lets you "Save to Files" — nicer than a download.
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Kinetix backup' });
      return;
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Replace all data with the contents of a backup file. Throws readable errors. */
export async function importBackup(file: File): Promise<number> {
  let parsed: { format?: string; data?: Record<string, unknown[]> };
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error('That file isn’t valid JSON.');
  }
  if (parsed.format !== FORMAT || !parsed.data) throw new Error('That doesn’t look like a Kinetix backup file.');
  const data = parsed.data;
  let count = 0;
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      const rows = data[t];
      if (!Array.isArray(rows)) continue;
      await db.table(t).clear();
      await db.table(t).bulkAdd(rows);
      count += rows.length;
    }
  });
  return count;
}

export async function wipeAll() {
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) await db.table(t).clear();
  });
}
