import { useState, useEffect, useCallback } from "react";

export interface SavedRequest {
  id: string;
  name: string;
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

interface Props {
  activeId: string | null;
  onSelect: (req: SavedRequest) => void;
  onNew: () => void;
}

export default function Sidebar({ activeId, onSelect, onNew }: Props) {
  const [requests, setRequests] = useState<SavedRequest[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/requests");
    if (res.ok) setRequests(await res.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id: string) => {
    await fetch(`/api/requests/${id}`, { method: "DELETE" });
    if (activeId === id) onNew();
    await load();
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span>Requests</span>
        <button className="btn-sm" onClick={onNew}>
          + New
        </button>
      </div>
      <ul className="sidebar-list">
        {requests.map((r) => (
          <li
            key={r.id}
            className={activeId === r.id ? "active" : ""}
            onClick={() => onSelect(r)}
          >
            <span className="tab-method">{r.method}</span>
            <span className="tab-name">{r.name || "Untitled"}</span>
            <button
              className="btn-del tab-del"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(r.id);
              }}
              title="Delete"
            >
              x
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
