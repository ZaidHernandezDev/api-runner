export interface RunConfig {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
  variables: Record<string, string>;
  delayMs: number;
}

export interface ResultRow {
  index: number;
  total: number;
  url: string;
  method: string;
  body: string;
  status: number | null;
  durationMs: number;
  error: string | null;
  response: string | null;
  timestamp: string;
}

export interface RunSummary {
  total: number;
  success: number;
  failed: number;
  logFile: string;
}
