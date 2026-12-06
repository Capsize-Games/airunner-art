import type { ReactNode } from "react";
import { clamp } from "../settings";
import { Field } from "./Field";

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  slider?: boolean;
  disabled?: boolean;
}

export function NumberField(
  { label, value, min, max, step, onChange, slider, disabled }: Props,
): ReactNode {
  const commit = (raw: string): void => {
    const parsed = Number(raw);
    if (raw !== "" && Number.isFinite(parsed)) {
      onChange(clamp(parsed, min, max));
    }
  };
  return (
    <Field label={label}>
      <span className="aap-pair">
        {slider && (
          <input
            type="range" className="aap-range" aria-label={`${label} slider`}
            min={min} max={max} step={step} value={value}
            disabled={disabled} onChange={(e) => commit(e.target.value)}
          />
        )}
        <input
          type="number" className="aap-control aap-number"
          aria-label={label} min={min} max={max} step={step} value={value}
          disabled={disabled} onChange={(e) => commit(e.target.value)}
        />
      </span>
    </Field>
  );
}
