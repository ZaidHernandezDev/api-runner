import { useState } from "react";
import { parseCurl, type CurlParsed } from "../utils/curlParser";

interface Props {
  onParsed: (parsed: CurlParsed) => void;
}

export default function CurlInput({ onParsed }: Props) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const handlePaste = () => {
    setError("");
    const parsed = parseCurl(value);

    if (!parsed) {
      setError("Could not parse curl command");
      return;
    }

    onParsed(parsed);
    setValue("");
  };

  return (
    <section>
      <h2>Import curl</h2>
      <div className="row">
        <textarea
          placeholder={`Paste a curl command here, e.g.:\ncurl -X POST https://api.example.com/users \\\n  -H "Content-Type: application/json" \\\n  -d '{"name": "John"}'`}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError("");
          }}
          className="curl-textarea"
          rows={4}
        />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button className="btn-sm" onClick={handlePaste} disabled={!value.trim()}>
          Parse & Fill
        </button>
        {error && <span className="curl-error">{error}</span>}
      </div>
    </section>
  );
}
