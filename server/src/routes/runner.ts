import { Router, type Request, type Response } from "express";
import multer from "multer";
import { v4 as uuid } from "uuid";
import { EventEmitter } from "node:events";
import { createWriteStream, mkdirSync } from "node:fs";
import { join } from "node:path";
import type { RunConfig, ResultRow, RunSummary } from "../types";
import { parseFile, type DataRow } from "../services/parser";
import { applyTemplate, applyTemplateToBody } from "../services/templateEngine";
import { runHttpRequest } from "../services/httpRunner";

const upload = multer({ storage: multer.memoryStorage() });
const router: Router = Router();

const runs = new Map<string, EventEmitter>();

const logsDir = join(import.meta.dirname, "..", "..", "logs");
mkdirSync(logsDir, { recursive: true });

function buildLogFilename(method: string, url: string): string {
  const now = new Date().toISOString().replace(/[:.]/g, "-");
  const urlPart = url
    .replace(/^https?:\/\//, "")
    .replace(/[^a-zA-Z0-9]/g, "_")
    .slice(0, 40);
  return join(logsDir, `run_${now}_${method}_${urlPart}.jsonl`);
}

router.post(
  "/api/run",
  upload.fields([
    { name: "config", maxCount: 1 },
    { name: "file", maxCount: 1 },
  ]),
  async (req: Request, res: Response) => {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    const configField = files?.config?.[0];
    const dataFile = files?.file?.[0];

    if (!configField) {
      res.status(400).json({ error: "Missing config field" });
      return;
    }

    let config: RunConfig;
    try {
      config = JSON.parse(configField.buffer.toString());
    } catch {
      res.status(400).json({ error: "Invalid config JSON" });
      return;
    }

    const rows: DataRow[] = [];

    if (dataFile) {
      const content = dataFile.buffer.toString();
      try {
        rows.push(...parseFile(content, dataFile.originalname));
      } catch (err) {
        res.status(400).json({ error: `File parse error: ${err instanceof Error ? err.message : String(err)}` });
        return;
      }
    } else if (Object.keys(config.variables).length > 0) {
      rows.push(config.variables);
    } else {
      rows.push({});
    }

    const runId = uuid();
    const emitter = new EventEmitter();
    runs.set(runId, emitter);

    const logFile = buildLogFilename(config.method, config.url);
    const logStream = createWriteStream(logFile);

    res.json({ runId, total: rows.length });

    const results: ResultRow[] = [];

    for (let i = 0; i < rows.length; i++) {
      if (i > 0 && config.delayMs > 0) {
        await new Promise((r) => setTimeout(r, config.delayMs));
      }

      const row = rows[i];

      const contentType = Object.entries(config.headers).find(
        ([k]) => k.toLowerCase() === "content-type"
      )?.[1] || "";
      const bodyTrim = config.body.trim();
      const isJsonBody =
        contentType.includes("application/json") ||
        bodyTrim.startsWith("{") ||
        bodyTrim.startsWith("[");

      let resolvedBody = config.body;
      try {
        if (isJsonBody) {
          resolvedBody = applyTemplateToBody(config.body, row);
        } else {
          resolvedBody = applyTemplate(config.body, row);
        }
      } catch {
        // keep original body if template fails
      }

      const result = await runHttpRequest(
        config.method,
        config.url,
        config.headers,
        resolvedBody
      );

      const resultRow: ResultRow = {
        index: i,
        total: rows.length,
        url: config.url,
        method: config.method,
        body: resolvedBody,
        status: result.status,
        durationMs: result.durationMs,
        error: result.error,
        response: result.response,
        timestamp: new Date().toISOString(),
      };

      results.push(resultRow);

      logStream.write(JSON.stringify(resultRow) + "\n");
      emitter.emit("result", resultRow);
    }

    logStream.end();

    const summary: RunSummary = {
      total: rows.length,
      success: results.filter((r) => r.status !== null && r.status >= 200 && r.status < 400).length,
      failed: results.filter((r) => r.status === null || r.status >= 400).length,
      logFile,
    };

    emitter.emit("complete", summary);
    runs.delete(runId);
  }
);

router.get("/api/run/:id/events", (req: Request, res: Response) => {
  const id = req.params.id as string;
  const emitter = runs.get(id);

  if (!emitter) {
    res.status(404).json({ error: "Run not found or already completed" });
    return;
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });

  const onResult = (row: ResultRow) => {
    res.write(`event: progress\ndata: ${JSON.stringify(row)}\n\n`);
  };

  const onComplete = (summary: RunSummary) => {
    res.write(`event: complete\ndata: ${JSON.stringify(summary)}\n\n`);
    res.end();
    cleanup();
  };

  const onClose = () => {
    cleanup();
  };

  const cleanup = () => {
    emitter.off("result", onResult);
    emitter.off("complete", onComplete);
    req.off("close", onClose);
  };

  emitter.on("result", onResult);
  emitter.on("complete", onComplete);
  req.on("close", onClose);
});

export default router;
