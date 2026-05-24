import { useState } from "react";
import type { RunState, ResultRow } from "../types";

interface Props {
  state: RunState;
}

export default function Results({ state }: Props) {
  const [expandedRow, setExpandedRow] = useState<number | null>(null);

  if (state.phase === "idle") return null;

  const results = state.phase === "running" ? state.results : state.results;
  const total = state.phase === "running" ? state.total : state.results.length;
  const done = results.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const formatDuration = (ms: number) => (ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(2)}s`);

  return (
    <section className="results">
      <h2>Results</h2>

      {state.phase === "running" && (
        <div className="run-bar" style={{ marginBottom: 16 }}>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <span>
            {done}/{total}
          </span>
        </div>
      )}

      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Status</th>
            <th>Duration</th>
            <th>Body</th>
          </tr>
        </thead>
        <tbody>
          {results.map((r) => (
            <ResultRowDisplay
              key={r.index}
              row={r}
              expanded={expandedRow === r.index}
              onToggle={() =>
                setExpandedRow(expandedRow === r.index ? null : r.index)
              }
            />
          ))}
        </tbody>
      </table>

      {state.phase === "done" && state.summary && (
        <div className="summary">
          <div className="summary-item">
            Total: <span className="summary-value">{state.summary.total}</span>
          </div>
          <div className="summary-item">
            <span className="status-ok">
              Success: <span className="summary-value">{state.summary.success}</span>
            </span>
          </div>
          <div className="summary-item">
            <span className="status-err">
              Failed: <span className="summary-value">{state.summary.failed}</span>
            </span>
          </div>
          <div className="summary-item" style={{ fontSize: "0.75rem", alignSelf: "center" }}>
            Log: {state.summary.logFile.split("/").pop()}
          </div>
        </div>
      )}
    </section>
  );
}

function ResultRowDisplay({
  row,
  expanded,
  onToggle,
}: {
  row: ResultRow;
  expanded: boolean;
  onToggle: () => void;
}) {
  const bodyPreview =
    row.body.length > 60 ? row.body.slice(0, 60) + "..." : row.body;

  return (
    <>
      <tr
        onClick={onToggle}
        style={{ cursor: "pointer" }}
      >
        <td>{row.index + 1}</td>
        <td className={row.status && row.status < 400 ? "status-ok" : "status-err"}>
          {row.status ?? (row.error ? "ERR" : "-")}
        </td>
        <td>{row.durationMs}ms</td>
        <td style={{ fontFamily: "monospace", fontSize: "0.75rem" }}>
          {bodyPreview}
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={4}>
            <div className="response-preview">
              <strong>Request body:</strong>
              {"\n"}
              {tryFormatJson(row.body)}
              {"\n\n"}
              <strong>Status:</strong> {row.status ?? "N/A"}
              {"\n"}
              <strong>Error:</strong> {row.error || "None"}
              {"\n"}
              <strong>Response:</strong>
              {"\n"}
              {tryFormatJson(row.response ?? "")}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function tryFormatJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}
