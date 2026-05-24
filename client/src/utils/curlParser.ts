export interface CurlParsed {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

export function parseCurl(input: string): CurlParsed | null {
  const trimmed = input.trim();

  const cmdMatch = trimmed.match(/^curl\s+(.*)/s);
  if (!cmdMatch) return null;

  const args = parseArgs(cmdMatch[1]);

  let method = "GET";
  const headers: Record<string, string> = {};
  let body = "";
  let url = "";

  for (const arg of args) {
    if (arg.startsWith("-X ") || arg.startsWith("--request ")) {
      method = arg.replace(/^(-X|--request)\s+/, "").replace(/['"]/g, "").toUpperCase();
    } else if (arg.startsWith("-H ") || arg.startsWith("--header ")) {
      const val = arg.replace(/^(-H|--header)\s+/, "");
      const parsed = parseHeader(val);
      if (parsed) headers[parsed.key] = parsed.value;
    } else if (
      arg.startsWith("-d ") ||
      arg.startsWith("--data ") ||
      arg.startsWith("--data-raw ") ||
      arg.startsWith("--data-binary ")
    ) {
      body = arg.replace(/^(-d|--data|--data-raw|--data-binary)\s+/, "").replace(/^['"]|['"]$/g, "");
    } else if (!arg.startsWith("-") && !url) {
      url = arg.replace(/^['"]|['"]$/g, "");
    }
  }

  if (!url) return null;

  return { method, url, headers, body };
}

function parseArgs(tail: string): string[] {
  const args: string[] = [];
  let i = 0;
  let current = "";
  let inSingle = false;
  let inDouble = false;

  while (i < tail.length) {
    const ch = tail[i];

    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      current += ch;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
    } else if (ch === " " && !inSingle && !inDouble) {
      if (current) {
        args.push(current);
        current = "";
      }
    } else {
      current += ch;
    }

    i++;
  }

  if (current) args.push(current);
  return args;
}

function parseHeader(raw: string): { key: string; value: string } | null {
  let val = raw.replace(/^['"]|['"]$/g, "").trim();
  const colonIdx = val.indexOf(":");
  if (colonIdx === -1) return null;

  return {
    key: val.slice(0, colonIdx).trim(),
    value: val.slice(colonIdx + 1).trim(),
  };
}
