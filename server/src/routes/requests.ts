import { Router, type Request, type Response } from "express";
import { v4 as uuid } from "uuid";
import { readStore, writeStore } from "../utils/fileStore";

export interface SavedRequest {
  id: string;
  name: string;
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

const STORE_FILE = "requests.json";

const router: Router = Router();

function load(): SavedRequest[] {
  return readStore<SavedRequest[]>(STORE_FILE, []);
}

function save(data: SavedRequest[]): void {
  writeStore(STORE_FILE, data);
}

router.get("/api/requests", (_req: Request, res: Response) => {
  res.json(load());
});

router.post("/api/requests", (req: Request, res: Response) => {
  const { id, name, method, url, headers, body } = req.body;

  if (!name?.trim()) {
    res.status(400).json({ error: "Name is required" });
    return;
  }

  const requests = load();
  const existing = id ? requests.findIndex((r) => r.id === id) : -1;

  const saved: SavedRequest = {
    id: id || uuid(),
    name: name.trim(),
    method: method || "GET",
    url: url || "",
    headers: headers || {},
    body: body || "",
  };

  if (existing >= 0) {
    requests[existing] = saved;
  } else {
    requests.push(saved);
  }

  save(requests);
  res.json(saved);
});

router.delete("/api/requests/:id", (req: Request, res: Response) => {
  const id = req.params.id as string;
  const requests = load();
  const filtered = requests.filter((r) => r.id !== id);

  if (filtered.length === requests.length) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  save(filtered);
  res.json({ ok: true });
});

export default router;
