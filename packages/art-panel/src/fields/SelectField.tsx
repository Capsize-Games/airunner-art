import type { ReactNode } from "react";
import type { ArtChoice } from "../types";
import { Field } from "./Field";

interface Props {
  label: string;
  value: string;
  choices: ArtChoice[];
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function SelectField(
  { label, value, choices, onChange, disabled }: Props,
): ReactNode {
  const listed = choices.some((c) => c.value === value);
  return (
    <Field label={label}>
      <select
        className="aap-control"
        value={value}
        disabled={disabled || choices.length === 0}
        onChange={(e) => onChange(e.target.value)}
      >
        {!listed && <option value={value}>{value || "—"}</option>}
        {choices.map((c) => (
          <option key={c.value} value={c.value}>{c.label}</option>
        ))}
      </select>
    </Field>
  );
}
