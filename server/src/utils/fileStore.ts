import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";

const DATA_DIR = join(import.meta.dirname, "..", "..", "data");

mkdirSync(DATA_DIR, { recursive: true });

export function readStore<T>(filename: string, fallback: T): T {
  const filePath = join(DATA_DIR, filename);
  try {
    if (existsSync(filePath)) {
      return JSON.parse(readFileSync(filePath, "utf-8"));
    }
  } catch {
    // corrupted file, use fallback
  }
  return fallback;
}

export function writeStore<T>(filename: string, data: T): void {
  const filePath = join(DATA_DIR, filename);
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}
