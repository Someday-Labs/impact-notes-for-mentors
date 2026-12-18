import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export interface StoreData {
  notes: Record<string, string>;
  edits: Record<string, string>;
}

/** Local JSON file; the only persistence. Nothing leaves the machine. */
export class FileStore {
  path: string;
  constructor(path: string) {
    this.path = path;
  }

  load(): StoreData {
    if (!existsSync(this.path)) return { notes: {}, edits: {} };
    try {
      const d = JSON.parse(readFileSync(this.path, "utf8"));
      return { notes: d.notes ?? {}, edits: d.edits ?? {} };
    } catch {
      return { notes: {}, edits: {} };
    }
  }

  private save(d: StoreData) {
    mkdirSync(dirname(this.path), { recursive: true });
    const tmp = this.path + ".tmp";
    writeFileSync(tmp, JSON.stringify(d, null, 2));
    renameSync(tmp, this.path);
  }

  setNotes(username: string, text: string) {
    const d = this.load();
    d.notes[username] = text;
    this.save(d);
  }

  setEdit(username: string, text: string) {
    const d = this.load();
    d.edits[username] = text;
    this.save(d);
  }
}
