import { useState, useCallback, useEffect, useRef } from "react";
import Sidebar, { type SavedRequest } from "./components/Sidebar";
import RequestConfig from "./components/RequestConfig";
import HeadersEditor from "./components/HeadersEditor";
import BodyEditor from "./components/BodyEditor";
import VariablesEditor from "./components/VariablesEditor";
import FileUpload from "./components/FileUpload";
import CurlInput from "./components/CurlInput";
import Results from "./components/Results";
import { useRunnerSSE } from "./hooks/useRunnerSSE";
import type { HeaderEntry, VariableEntry, RunState, ResultRow, RunSummary } from "./types";

export default function App() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [name, setName] = useState("Untitled");
  const [method, setMethod] = useState("GET");
  const [url, setUrl] = useState("");
  const [headers, setHeaders] = useState<HeaderEntry[]>([]);
  const [body, setBody] = useState("{\n  \n}");
  const [variables, setVariables] = useState<VariableEntry[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [runState, setRunState] = useState<RunState>({ phase: "idle" });
  const [delayMs, setDelayMs] = useState(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveRequest = useCallback(
    (id: string | null, overrides?: Partial<SavedRequest>) => {
      const headersObj: Record<string, string> = {};
      for (const h of headers) {
        if (h.key.trim()) headersObj[h.key.trim()] = h.value;
      }

      fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          name: overrides?.name ?? name,
          method: overrides?.method ?? method,
          url: overrides?.url ?? url,
          headers: overrides?.headers ?? headersObj,
          body: overrides?.body ?? body,
        }),
      })
        .then((res) => res.json())
        .then((saved: SavedRequest) => {
          if (!activeId) setActiveId(saved.id);
        });
    },
    [name, method, url, headers, body, activeId]
  );

  const triggerSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (activeId) saveRequest(activeId);
    }, 500);
  }, [activeId, saveRequest]);

  useEffect(() => {
    triggerSave();
  }, [name, method, url, headers, body, triggerSave]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  const loadRequest = useCallback((r: SavedRequest) => {
    setActiveId(r.id);
    setName(r.name);
    setMethod(r.method);
    setUrl(r.url);
    setBody(r.body || "{\n  \n}");
    setHeaders(
      Object.entries(r.headers || {}).map(([key, value]) => ({ key, value }))
    );
    setFile(null);
  }, []);

  const newRequest = useCallback(() => {
    const newName = "Untitled";
    setName(newName);
    setMethod("GET");
    setUrl("");
    setHeaders([]);
    setBody("{\n  \n}");
    setVariables([]);
    setFile(null);
    setRunState({ phase: "idle" });
    setActiveId(null);
  }, []);

  const handleCurlParsed = useCallback(
    (parsed: { method: string; url: string; headers: Record<string, string>; body: string }) => {
      setMethod(parsed.method);
      setUrl(parsed.url);
      setHeaders(
        Object.entries(parsed.headers).map(([key, value]) => ({ key, value }))
      );
      if (parsed.body) setBody(parsed.body);
    },
    []
  );

  const onEvent = useCallback((event: string, data: unknown) => {
    if (event === "progress") {
      setRunState((prev) => {
        if (prev.phase !== "running") return prev;
        return {
          ...prev,
          results: [...prev.results, data as ResultRow],
        };
      });
    } else if (event === "complete") {
      setRunState((prev) => {
        if (prev.phase !== "running") return prev;
        return {
          phase: "done",
          results: prev.results,
          summary: data as RunSummary,
        };
      });
    }
  }, []);

  const { startRun, cancel, loading } = useRunnerSSE(onEvent);

  const handleRun = async () => {
    const headersObj: Record<string, string> = {};
    for (const h of headers) {
      if (h.key.trim()) headersObj[h.key.trim()] = h.value;
    }

    const varsObj: Record<string, string> = {};
    for (const v of variables) {
      if (v.key.trim()) varsObj[v.key.trim()] = v.value;
    }

    setRunState({ phase: "running", runId: "", results: [], total: 0 });

    await startRun({
      method,
      url,
      headers: headersObj,
      body,
      variables: varsObj,
      delayMs,
      file: file ?? undefined,
    });

    setRunState((prev) => {
      if (prev.phase === "running") {
        return { ...prev, runId: "" };
      }
      return prev;
    });
  };

  return (
    <div className="app-layout">
      <Sidebar activeId={activeId} onSelect={loadRequest} onNew={newRequest} />

      <main className="app">
        <h1>API Runner</h1>

        <section>
          <h2>Request Name</h2>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Request name"
            style={{ maxWidth: 400 }}
          />
        </section>

        <CurlInput onParsed={handleCurlParsed} />

        <RequestConfig method={method} url={url} onMethodChange={setMethod} onUrlChange={setUrl} />

        <HeadersEditor entries={headers} onChange={setHeaders} />

        <BodyEditor value={body} onChange={setBody} />

        <VariablesEditor entries={variables} onChange={setVariables} />

        <FileUpload file={file} onFileChange={setFile} />

        <div className="run-bar">
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 400 }}>
            Delay (ms):
            <input
              type="number"
              min={0}
              step={100}
              value={delayMs}
              onChange={(e) => setDelayMs(Math.max(0, Number(e.target.value)))}
              style={{ width: 100 }}
            />
          </label>
          <button onClick={handleRun} disabled={loading || !url.trim()}>
            {loading ? "Running..." : "Run"}
          </button>
          {loading && (
            <button className="btn-cancel" onClick={cancel}>
              Cancel
            </button>
          )}
          <span style={{ fontSize: "0.8rem", color: "#8892a4" }}>
            {!url.trim() ? "Enter a URL to start" : ""}
          </span>
        </div>

        {runState.phase !== "idle" && <Results state={runState} />}
      </main>
    </div>
  );
}
