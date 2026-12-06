import type { ReactNode } from "react";
import { Field } from "./Field";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function TextAreaField(
  { label, value, onChange, disabled }: Props,
): ReactNode {
  return (
    <Field label={label}>
      <textarea
        className="aap-control" rows={2} value={value}
        disabled={disabled} onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}
