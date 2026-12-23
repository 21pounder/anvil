import { promises as fs } from "node:fs";
import path from "node:path";
import { directoryPath, pathKey } from "../permissions/additional_dirs.js";
import { walkFiles } from "../tools/walk.js";

interface FileCandidate {
  key: string;
  value: string;
  search: string;
}

const searchKey = (value: string): string => pathKey(value.replace(/\\/g, "/"));

async function scanFiles(root: string, primary: string): Promise<FileCandidate[]> {
  const files: FileCandidate[] = [];
  try {
    if (!(await fs.stat(root)).isDirectory()) return files;
    for await (const { abs } of walkFiles(root)) {
      const relative = path.relative(primary, abs);
      const within = !path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(`..${path.sep}`);
      const value = within ? relative : abs;
      files.push({ key: pathKey(abs), value, search: searchKey(value) });
    }
  } catch { /* An unavailable directory contributes no candidates. */ }
  return files;
}

export function createFileIndex(workspaceRoot: string) {
  const primary = directoryPath(process.cwd(), workspaceRoot);
  type Entry = { files: FileCandidate[]; ready: Promise<void> };
  let entries = new Map<string, Entry>();

  return {
    refresh(additional: readonly string[]): Promise<void> {
      const next = new Map<string, Entry>();
      for (const root of [primary, ...additional]) {
        const dir = directoryPath(primary, root);
        const key = pathKey(dir);
        if (next.has(key)) continue;
        let entry = entries.get(key);
        if (!entry) {
          const created: Entry = { files: [], ready: Promise.resolve() };
          created.ready = scanFiles(dir, primary).then((files) => { created.files = files; });
          entry = created;
        }
        next.set(key, entry);
      }
      // Removing an entry immediately hides its candidates, even if a scan is still running.
      entries = next;
      return Promise.all([...entries.values()].map(({ ready }) => ready)).then(() => {});
    },
    complete(prefix: string): string[] {
      const seen = new Set<string>();
      const matches: string[] = [];
      const query = searchKey(prefix);
      for (const { files } of entries.values()) {
        for (const { key, value, search } of files) {
          if (!search.includes(query) || seen.has(key)) continue;
          seen.add(key);
          matches.push(value);
          if (matches.length === 8) return matches;
        }
      }
      return matches;
    },
  };
}
