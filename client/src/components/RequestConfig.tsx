interface Props {
  method: string;
  url: string;
  onMethodChange: (m: string) => void;
  onUrlChange: (u: string) => void;
}

export default function RequestConfig({ method, url, onMethodChange, onUrlChange }: Props) {
  return (
    <section>
      <h2>Request</h2>
      <div className="row">
        <div style={{ flex: "0 0 120px" }}>
          <label>Method</label>
          <select value={method} onChange={(e) => onMethodChange(e.target.value)}>
            <option>GET</option>
            <option>POST</option>
            <option>PUT</option>
            <option>PATCH</option>
            <option>DELETE</option>
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label>URL</label>
          <input
            type="text"
            placeholder="https://api.example.com/endpoint"
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
          />
        </div>
      </div>
    </section>
  );
}
