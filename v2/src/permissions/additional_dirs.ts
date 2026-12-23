import { realpathSync, statSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { appendPermissionSync, parseSettings, removePermissionSync, type PermissionsConfig, type RuleSourceMap } from "./settings.js";

export function directoryPath(root: string, value: string): string {
  let expanded = value;
  if (value === "~") expanded = os.homedir();
  else if (/^~[/\\]/.test(value)) expanded = path.join(os.homedir(), value.slice(2));
  const absolute = path.resolve(root, expanded);
  try { return realpathSync.native(absolute); } catch { return absolute; }
}

export function pathKey(value: string): string {
  return process.platform === "win32" ? value.toLowerCase() : value;
}

export function createAdditionalDirectories(opts: {
  root: string;
  permissions: PermissionsConfig;
  grants: string[];
  sources: RuleSourceMap;
  localFile?: string;
  managed: string[];
}) {
  const root = path.resolve(opts.root);
  const resolve = (value: string) => directoryPath(root, value);
  const key = (value: string) => pathKey(resolve(value));
  const rootKey = key(root);
  const lists = [opts.permissions.additionalDirectories, opts.grants];
  const list = () => {
    const dirs = new Map<string, string>();
    for (const value of lists.flat()) {
      const dir = resolve(value);
      if (pathKey(dir) !== rootKey) dirs.set(pathKey(dir), dir);
    }
    return [...dirs.values()];
  };

  return {
    list,
    add(value: string) {
      const dir = resolve(value);
      try {
        if (!statSync(dir).isDirectory()) return { status: "invalid" as const, dir };
      } catch { return { status: "invalid" as const, dir }; }
      if (key(dir) === rootKey || list().some((entry) => key(entry) === key(dir))) return { status: "exists" as const, dir };
      if (opts.localFile) {
        appendPermissionSync(opts.localFile, "additionalDirectories", dir);
        opts.sources.set(`additionalDirectories:${dir}`, opts.localFile);
      }
      opts.permissions.additionalDirectories.push(dir);
      return { status: "added" as const, dir, persisted: !!opts.localFile };
    },
    remove(value: string) {
      const dir = resolve(value);
      const target = key(dir);
      if (target === rootKey || !list().some((entry) => key(entry) === target)) return { status: "missing" as const, dir };
      if (opts.managed.some((entry) => key(entry) === target)) return { status: "managed" as const, dir };
      let persisted = false;
      if (opts.localFile) {
        let local: string[] = [];
        try { local = parseSettings(readFileSync(opts.localFile, "utf8")).additionalDirectories; } catch { /* no local settings */ }
        for (const entry of local.filter((entry) => key(entry) === target)) {
          persisted = removePermissionSync(opts.localFile, "additionalDirectories", entry) || persisted;
        }
      }
      for (const entries of lists) {
        for (let i = entries.length - 1; i >= 0; i--) {
          const entry = entries[i]!;
          if (key(entry) !== target) continue;
          entries.splice(i, 1);
          opts.sources.delete(`additionalDirectories:${entry}`);
        }
      }
      return { status: "removed" as const, dir, persisted };
    },
  };
}

export type AdditionalDirectories = ReturnType<typeof createAdditionalDirectories>;
