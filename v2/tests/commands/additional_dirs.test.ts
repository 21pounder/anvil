import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createSlashCommands, type SlashDeps } from "../../src/commands/slash.js";
import { createAdditionalDirectories } from "../../src/permissions/additional_dirs.js";
import { emptyPermissions, loadPermissions } from "../../src/permissions/settings.js";
import { createFileIndex } from "../../src/cli/file_index.js";
import * as walk from "../../src/tools/walk.js";

let base: string;
let root: string;
let reference: string;
let nested: string;
let localFile: string;

beforeEach(() => {
  base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "anvil-dirs-")));
  root = path.join(base, "workspace");
  reference = path.join(base, "reference  files");
  nested = path.join(reference, "nested");
  localFile = path.join(root, ".anvil", "settings.local.json");
  fs.mkdirSync(root);
  fs.mkdirSync(nested, { recursive: true });
  fs.writeFileSync(path.join(root, "same.txt"), "workspace");
  fs.writeFileSync(path.join(reference, "same.txt"), "reference");
  fs.writeFileSync(path.join(nested, "notes.md"), "nested");
});

afterEach(() => fs.rmSync(base, { recursive: true, force: true }));

function setup(persist = true, managed: string[] = [], initial: string[] = []) {
  const permissions = { ...emptyPermissions(), additionalDirectories: [...initial] };
  const grants: string[] = [];
  const sources = new Map<string, string>();
  const directories = createAdditionalDirectories({ root, permissions, grants, sources,
    localFile: persist ? localFile : undefined, managed });
  const ask = vi.fn(async () => reference);
  const askChoice = vi.fn(async () => reference);
  const slash = createSlashCommands({ additionalDirectories: directories, ctx: { ask, askChoice } } as unknown as SlashDeps);
  const index = createFileIndex(root);
  const dispatch = async (line: string) => {
    const result = await slash.dispatch(line);
    await index.refresh(directories.list());
    return result;
  };
  return { permissions, grants, sources, directories, ask, askChoice, slash, index, dispatch };
}

describe("additional directory commands", () => {
  it("adds relative paths with spaces, persists the grant and refreshes completion; removes it without deleting files", async () => {
    const { permissions, directories, index, dispatch, slash } = setup();
    expect(slash.list().map(({ name }) => name)).toEqual(expect.arrayContaining(["add-dir", "remove-dir"]));
    await index.refresh([]);
    expect(index.complete("same")).toEqual(["same.txt"]);
    await dispatch('/add-dir "../reference  files"');
    expect(permissions.additionalDirectories).toEqual([reference]);
    expect(index.complete("same")).toEqual(["same.txt", path.join(reference, "same.txt")]);
    const reloaded = (await loadPermissions([localFile])).config.additionalDirectories;
    expect(reloaded).toEqual([reference]);
    const restartedIndex = createFileIndex(root);
    await restartedIndex.refresh(reloaded);
    expect(restartedIndex.complete("same")).toEqual(["same.txt", path.join(reference, "same.txt")]);
    await dispatch(`/add-dir ${reference}`);
    expect(directories.list()).toEqual([reference]);
    await dispatch(`/remove-dir ${reference}`);
    expect(permissions.additionalDirectories).toEqual([]);
    expect(index.complete("same")).toEqual(["same.txt"]);
    expect((await loadPermissions([localFile])).config.additionalDirectories).toEqual([]);
    expect(fs.existsSync(path.join(reference, "same.txt"))).toBe(true);
  });

  it("supports interactive commands and session-only grants", async () => {
    const { permissions, grants, ask, askChoice, dispatch } = setup(false);
    await dispatch("/add-dir");
    expect(ask).toHaveBeenCalledOnce();
    expect(permissions.additionalDirectories).toEqual([reference]);
    grants.push(reference);
    await dispatch("/remove-dir");
    expect(askChoice).toHaveBeenCalledWith(expect.any(String), [reference]);
    expect(permissions.additionalDirectories).toEqual([]);
    expect(grants).toEqual([]);
    expect(fs.existsSync(localFile)).toBe(false);
  });

  it("uses existing launch/configured directories and allows canceling interactive selection", async () => {
    const { directories, index, dispatch, askChoice } = setup(false, [], [reference]);
    await index.refresh(directories.list());
    expect(index.complete("notes")).toEqual([path.join(nested, "notes.md")]);
    askChoice.mockResolvedValueOnce("");
    await dispatch("/remove-dir");
    expect(directories.list()).toEqual([reference]);
    await dispatch(`/remove-dir ${reference}`);
    expect(index.complete("notes")).toEqual([]);
  });

  it("rejects invalid paths, protects managed directories, and permits removing a missing registered directory", async () => {
    const { directories } = setup(true, [reference], [reference, path.join(base, "missing")]);
    expect(directories.add(path.join(root, "same.txt")).status).toBe("invalid");
    expect(directories.add(path.join(base, "absent")).status).toBe("invalid");
    expect(directories.add(root).status).toBe("exists");
    expect(directories.remove(reference).status).toBe("managed");
    expect(directories.remove(root).status).toBe("missing");
    expect(directories.remove(path.join(base, "missing")).status).toBe("removed");
  });

  it("deduplicates overlapping roots and does not republish a removed root after its scan finishes", async () => {
    const index = createFileIndex(root);
    await index.refresh([reference, nested, root]);
    expect(index.complete("notes")).toEqual([path.join(nested, "notes.md")]);
    await index.refresh([]);
    const pending = index.refresh([reference]);
    await index.refresh([]);
    await pending;
    expect(index.complete("notes")).toEqual([]);
  });

  it("finds matches beyond the first 5000 files while limiting the displayed suggestions", async () => {
    const target = path.join(reference, "format-editor-text.ts");
    const scan = vi.spyOn(walk, "walkFiles").mockImplementation(async function* (dir) {
      if (dir !== reference) return;
      for (let i = 0; i < 6800; i++) {
        const rel = `file-${i}.ts`;
        yield { abs: path.join(dir, rel), rel };
      }
      yield { abs: target, rel: path.basename(target) };
    });
    try {
      const index = createFileIndex(root);
      await index.refresh([reference]);
      expect(index.complete("format-ed")).toEqual([target]);
      expect(index.complete("")).toHaveLength(8);
    } finally {
      scan.mockRestore();
    }
  });
});
