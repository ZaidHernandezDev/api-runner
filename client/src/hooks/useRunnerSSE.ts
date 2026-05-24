import { useState, useCallback, useRef } from "react";

type EventCallback = (event: string, data: unknown) => void;

interface StartRunParams {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
  variables: Record<string, string>;
  delayMs: number;
  file?: File;
}

export function useRunnerSSE(onEvent: EventCallback) {
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const startRun = useCallback(
    async (params: StartRunParams) => {
      setLoading(true);

      const formData = new FormData();
      formData.append(
        "config",
        new Blob(
          [
            JSON.stringify({
              method: params.method,
              url: params.url,
              headers: params.headers,
              body: params.body,
              variables: params.variables,
              delayMs: params.delayMs,
            }),
          ],
          { type: "application/json" }
        ),
        "config.json"
      );

      if (params.file) {
        formData.append("file", params.file);
      }

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const initRes = await fetch("/api/run", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });

        if (!initRes.ok) {
          const err = await initRes.json();
          onEvent("error", err);
          setLoading(false);
          return;
        }

        const { runId, total } = await initRes.json();

        const sseRes = await fetch(`/api/run/${runId}/events`, {
          signal: controller.signal,
        });

        if (!sseRes.body) {
          setLoading(false);
          return;
        }

        const reader = sseRes.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          let eventType = "";
          for (const line of lines) {
            if (line.startsWith("event: ")) {
              eventType = line.slice(7).trim();
            } else if (line.startsWith("data: ") && eventType) {
              try {
                const data = JSON.parse(line.slice(6));
                onEvent(eventType, data);
              } catch {
                // skip malformed data
              }
              eventType = "";
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          onEvent("error", { error: (err as Error).message });
        }
      } finally {
        setLoading(false);
        abortRef.current = null;
      }
    },
    [onEvent]
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { startRun, cancel, loading };
}
