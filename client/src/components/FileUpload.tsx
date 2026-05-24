import { useState, useMemo, useRef } from "react";
import Papa from "papaparse";

interface Props {
  file: File | null;
  onFileChange: (f: File | null) => void;
}

export default function FileUpload({ file, onFileChange }: Props) {
  const [preview, setPreview] = useState<{ headers: string[]; rows: string[][] } | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  const handleFile = async (f: File | null) => {
    onFileChange(f);
    if (!f) {
      setPreview(null);
      return;
    }

    const text = await f.text();

    if (f.name.endsWith(".csv")) {
      try {
        const result = Papa.parse(text, { header: true, skipEmptyLines: true });
        if (result.data.length > 0 && result.meta.fields) {
          setPreview({
            headers: result.meta.fields,
            rows: result.data.slice(0, 3).map((row: unknown) => {
              const r = row as Record<string, string>;
              return result.meta.fields!.map((h) => r[h] ?? "");
            }),
          });
          return;
        }
      } catch {
        // fall through
      }
    }

    try {
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      const keys = Object.keys(items[0] || {});
      setPreview({
        headers: keys,
        rows: items.slice(0, 3).map((item: Record<string, unknown>) =>
          keys.map((k) => {
            const v = item[k];
            return typeof v === "object" ? JSON.stringify(v) : String(v ?? "");
          })
        ),
      });
    } catch {
      setPreview(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const columns = useMemo(() => {
    return preview?.headers.length ?? 0;
  }, [preview]);

  return (
    <section>
      <h2>Data File (JSON or CSV) — iterates each row</h2>
      <div
        className={`file-upload ${file ? "has-file" : ""}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => ref.current?.click()}
      >
        <input
          ref={ref}
          type="file"
          accept=".json,.csv"
          style={{ display: "none" }}
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
        {file ? (
          <p>
            {file.name} ({(file.size / 1024).toFixed(1)} KB)
          </p>
        ) : (
          <p>Drop JSON or CSV file here, or click to select</p>
        )}
      </div>

      {preview && (
        <div className="file-preview">
          <p>
            {columns} columns detected
          </p>
          <table>
            <thead>
              <tr>
                {preview.headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {file && (
            <button
              className="btn-sm"
              style={{ marginTop: 8 }}
              onClick={(e) => {
                e.stopPropagation();
                handleFile(null);
                if (ref.current) ref.current.value = "";
              }}
            >
              Clear file
            </button>
          )}
        </div>
      )}
    </section>
  );
}
