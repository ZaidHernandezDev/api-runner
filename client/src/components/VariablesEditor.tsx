import type { VariableEntry } from "../types";

interface Props {
  entries: VariableEntry[];
  onChange: (entries: VariableEntry[]) => void;
}

export default function VariablesEditor({ entries, onChange }: Props) {
  const add = () => onChange([...entries, { key: "", value: "" }]);

  const update = (i: number, field: "key" | "value", val: string) => {
    const next = entries.map((e, idx) => (idx === i ? { ...e, [field]: val } : e));
    onChange(next);
  };

  const remove = (i: number) => onChange(entries.filter((_, idx) => idx !== i));

  return (
    <section>
      <h2>Manual Variables (single run, no file needed)</h2>
      {entries.map((e, i) => (
        <div className="kv-pair" key={i}>
          <input
            placeholder="Variable name"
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
        + Add Variable
      </button>
    </section>
  );
}
