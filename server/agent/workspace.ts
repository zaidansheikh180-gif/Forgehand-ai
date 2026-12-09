import { mkdirSync, realpathSync, writeFileSync, existsSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

export class WorkspaceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WorkspaceError";
  }
}

export const MAX_FILE_BYTES = 200_000;

function inside(root: string, target: string): boolean {
  const rel = relative(root, target);
  return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
}

/** Turns a project name into a safe single folder name. */
export function slugify(name: string): string {
  const s = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return s || "project";
}

/**
 * Resolves a model-supplied relative path inside root. Rejects absolute paths,
 * "..", NUL bytes and anything that would land outside root (including via symlinks).
 */
export function resolveInside(root: string, rel: string): string {
  if (typeof rel !== "string" || rel.trim() === "" || rel.includes("\0")) {
    throw new WorkspaceError("invalid file path");
  }
  if (isAbsolute(rel) || /^[a-zA-Z]:/.test(rel) || rel.split(/[\\/]/).includes("..")) {
    throw new WorkspaceError("path escapes the workspace");
  }
  const rootReal = realpathSync(root);
  const target = resolve(rootReal, rel);
  if (!inside(rootReal, target)) throw new WorkspaceError("path escapes the workspace");
  // Check the deepest existing ancestor to catch symlinks pointing outside.
  let probe = target;
  while (!existsSync(probe)) probe = dirname(probe);
  if (probe !== rootReal && !inside(rootReal, realpathSync(probe))) {
    throw new WorkspaceError("path escapes the workspace");
  }
  if (probe === target && target !== rootReal && !inside(rootReal, realpathSync(target))) {
    throw new WorkspaceError("path escapes the workspace");
  }
  return target;
}

/** Creates (or reuses) the project folder directly under the workspace dir. */
export function ensureProjectDir(workspaceDir: string, name: string): string {
  mkdirSync(workspaceDir, { recursive: true });
  const dir = join(realpathSync(workspaceDir), slugify(name));
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function writeProjectFile(projectDir: string, rel: string, content: string): string {
  if (Buffer.byteLength(content, "utf8") > MAX_FILE_BYTES) {
    throw new WorkspaceError("file too large");
  }
  const target = resolveInside(projectDir, rel);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content, "utf8");
  return relative(projectDir, target).split(sep).join("/");
}
