import type { DataRow } from "./parser";

const TEMPLATE_RE = /\{\{(.+?)\}\}/g;

function getValue(row: DataRow, path: string): any {
  if (path in row) return row[path];

  // Normalize bracket notation to dot notation
  // e.g., _id["$oid"] -> _id.$oid , items[0] -> items.0
  const normalized = path
    .replace(/\["([^"]+)"\]/g, ".$1")
    .replace(/\['([^']+)'\]/g, ".$1")
    .replace(/\[(\d+)\]/g, ".$1");

  return normalized.split(".").reduce((obj: any, key) => {
    if (obj && typeof obj === "object" && key in obj) return obj[key];
    return undefined;
  }, row);
}

function serializeValue(value: any): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
}

export function applyTemplate(template: string, row: DataRow): string {
  return template.replace(TEMPLATE_RE, (match, content: string) => {
    const trimmed = content.trim();

    if (trimmed.startsWith("=")) {
      const expr = trimmed.slice(1).trim();
      try {
        const result = evaluateExpr(expr, row);
        return serializeValue(result);
      } catch {
        return match;
      }
    }

    const value = getValue(row, trimmed);
    if (value !== undefined) {
      return serializeValue(value);
    }

    return match;
  });
}

function evaluateExpr(expr: string, row: DataRow): any {
  const keys = Object.keys(row).filter((k) =>
    /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k)
  );

  const fn = new Function(
    `{${keys.join(",")}}`,
    `return (${expr});`
  );
  return fn(Object.fromEntries(keys.map((k) => [k, row[k]])));
}

export function extractVariables(template: string): string[] {
  const vars = new Set<string>();
  let match: RegExpExecArray | null;
  TEMPLATE_RE.lastIndex = 0;

  while ((match = TEMPLATE_RE.exec(template)) !== null) {
    const trimmed = match[1].trim();
    if (trimmed.startsWith("=")) continue;
    vars.add(trimmed);
  }

  return Array.from(vars);
}

/* ── JSON-aware template engine ── */

function isQuotedPlaceholder(template: string, start: number): boolean {
  for (let i = start - 1; i >= 0; i--) {
    const ch = template[i];
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") continue;

    if (ch === '"') {
      let backslashes = 0;
      for (let j = i - 1; j >= 0 && template[j] === "\\"; j--) {
        backslashes++;
      }
      if (backslashes % 2 === 0) {
        return true; // unescaped quote
      }
    }
    return false;
  }
  return false;
}

function escapeJsonString(str: string): string {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\t/g, "\\t");
}

export function applyTemplateToBody(template: string, row: DataRow): string {
  let result = template;

  const matches: { start: number; end: number; key: string }[] = [];
  let m;
  const regex = new RegExp(TEMPLATE_RE.source, "g");
  while ((m = regex.exec(template)) !== null) {
    matches.push({
      start: m.index,
      end: m.index + m[0].length,
      key: m[1].trim(),
    });
  }

  // Replace from end to start so indices stay valid
  for (let i = matches.length - 1; i >= 0; i--) {
    const { start, end, key } = matches[i];
    const value = getValue(row, key);
    const quoted = isQuotedPlaceholder(template, start);

    if (quoted) {
      if (value !== undefined) {
        const str =
          value === null
            ? "null"
            : typeof value === "string"
            ? value
            : JSON.stringify(value);
        result =
          result.slice(0, start) + escapeJsonString(str) + result.slice(end);
      } else {
        // undefined inside a quoted string → empty string
        result = result.slice(0, start) + result.slice(end);
      }
    } else {
      if (value !== undefined) {
        result =
          result.slice(0, start) + JSON.stringify(value) + result.slice(end);
      } else {
        result = result.slice(0, start) + "null" + result.slice(end);
      }
    }
  }

  return result;
}
