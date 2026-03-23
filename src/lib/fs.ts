import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  unlinkSync,
} from "node:fs";
import { dirname } from "node:path";

/** Recursively create a directory if it does not exist. */
export function ensureDir(dirPath: string): void {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true });
  }
}

/** Read a UTF-8 file; returns null if it does not exist or cannot be read. */
export function readFile(filePath: string): string | null {
  if (!existsSync(filePath)) return null;
  try {
    return readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

/** Write a UTF-8 file, creating parent directories as needed. */
export function writeFile(filePath: string, content: string): void {
  ensureDir(dirname(filePath));
  writeFileSync(filePath, content, "utf8");
}

/** Return true when the path exists on disk. */
export function fileExists(filePath: string): boolean {
  return existsSync(filePath);
}

/** Delete a file if it exists. */
export function deleteFile(filePath: string): void {
  if (existsSync(filePath)) {
    unlinkSync(filePath);
  }
}
