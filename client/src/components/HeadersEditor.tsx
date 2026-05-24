import type { HeaderEntry } from "../types";

interface Props {
  entries: HeaderEntry[];
  onChange: (entries: HeaderEntry[]) => void;
}

export default function HeadersEditor({ entries, onChange }: Props) {
  const add = () => onChange([...entries, { key: "", value: "" }]);

  const update = (i: number, field: "key" | "value", val: string) => {
    const next = entries.map((e, idx) => (idx === i ? { ...e, [field]: val } : e));
    onChange(next);
  };

  const remove = (i: number) => onChange(entries.filter((_, idx) => idx !== i));

  return (
    <section>
      <h2>Headers</h2>
      {entries.map((e, i) => (
        <div className="kv-pair" key={i}>
          <input
            placeholder="Key"
            value={e.key}
            onChange={(ev) => update(i, "key", ev.target.value)}
          />
          <input
            placeholder="Value"
            value={e.value}
            onChange={(ev) => update(i, "value", ev.target.value)}
          />
          <button className="btn-del" onClick={() => remove(i)}>
            x
          </button>
        </div>
      ))}
      <button className="btn-sm" onClick={add}>
        + Add Header
      </button>
    </section>
  );
}
