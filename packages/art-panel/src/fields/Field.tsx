import type { ReactNode } from "react";

export function Field(
  { label, children }: { label: string; children: ReactNode },
): ReactNode {
  return (
    <label className="aap-field">
      <span className="aap-label">{label}</span>
      {children}
    </label>
  );
}
