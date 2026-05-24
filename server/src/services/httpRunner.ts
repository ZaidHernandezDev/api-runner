interface RunResult {
  status: number | null;
  durationMs: number;
  error: string | null;
  response: string | null;
}

export async function runHttpRequest(
  method: string,
  url: string,
  headers: Record<string, string>,
  body: string
): Promise<RunResult> {
  const start = performance.now();

  try {
    const fetchHeaders: Record<string, string> = { ...headers };

    if (body && !fetchHeaders["content-type"] && !fetchHeaders["Content-Type"]) {
      fetchHeaders["Content-Type"] = "application/json";
    }

    const fetchOptions: RequestInit = {
      method,
      headers: fetchHeaders,
    };

    if (body && method !== "GET" && method !== "HEAD") {
      fetchOptions.body = body;
    }

    const res = await fetch(url, fetchOptions);
    const durationMs = Math.round(performance.now() - start);
    const responseText = await res.text();

    return {
      status: res.status,
      durationMs,
      error: null,
      response: responseText.slice(0, 10000),
    };
  } catch (err) {
    const durationMs = Math.round(performance.now() - start);
    return {
      status: null,
      durationMs,
      error: err instanceof Error ? err.message : String(err),
      response: null,
    };
  }
}
