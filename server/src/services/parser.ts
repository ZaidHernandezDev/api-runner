import Papa from "papaparse";

export interface DataRow {
  [key: string]: any;
}

export function parseFile(content: string, filename: string): DataRow[] {
  if (filename.endsWith(".csv")) {
    return parseCSV(content);
  }
  return parseJSON(content);
}

function parseCSV(content: string): DataRow[] {
  const result = Papa.parse<DataRow>(content, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
    transform: (v) => v.trim(),
  });

  if (result.errors.length > 0) {
    throw new Error(
      `CSV parse error: ${result.errors.map((e) => e.message).join(", ")}`
    );
  }

  return result.data;
}

function parseJSON(content: string): DataRow[] {
  const parsed = JSON.parse(content);

  if (Array.isArray(parsed)) {
    return parsed.map(normalizeValue);
  }

  return [normalizeValue(parsed)];
}

function normalizeValue(item: unknown): DataRow {
  if (typeof item !== "object" || item === null) {
    throw new Error("JSON array elements must be objects");
  }
  return item as DataRow;
}
