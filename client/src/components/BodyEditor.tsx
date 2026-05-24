import { useMemo } from "react";

interface Props {
  value: string;
  onChange: (v: string) => void;
}

const VAR_RE = /\{\{(.+?)\}\}/g;

export default function BodyEditor({ value, onChange }: Props) {
  const { simpleVars, exprs } = useMemo(() => {
    const sv = new Set<string>();
    const ex = new Set<string>();
    let m: RegExpExecArray | null;
    VAR_RE.lastIndex = 0;
    while ((m = VAR_RE.exec(value)) !== null) {
      const t = m[1].trim();
      if (t.startsWith("=")) {
        ex.add(t.slice(1).trim());
      } else {
        sv.add(t);
      }
    }
    return { simpleVars: Array.from(sv), exprs: Array.from(ex) };
  }, [value]);

  let isValid = true;
  try {
    if (value.trim()) {
      const sanitized = value.replace(VAR_RE, '"__VAR__"');
      JSON.parse(sanitized);
    }
  } catch {
    isValid = false;
  }

  return (
    <section>
      <h2>Body (JSON)</h2>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
      />
      <div className="json-footer">
        <span className="vars-detected">
          {simpleVars.length > 0
            ? `Variables: ${simpleVars.join(", ")}`
            : "No {{variables}}"}
          {exprs.length > 0 ? `  ·  Expressions: ${exprs.length}` : ""}
        </span>
        <span style={{ color: isValid ? "#22c55e" : "#e94560" }}>
          {isValid ? "Valid JSON" : "Invalid JSON"}
        </span>
      </div>
    </section>
  );
}
