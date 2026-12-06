import type { ReactNode } from "react";
import { Field } from "./Field";

const RANDOM_SEED_CEILING = 2 ** 31 - 1;

interface Props {
  value: number | null;
  onChange: (value: number | null) => void;
  disabled?: boolean;
}

export function SeedField({ value, onChange, disabled }: Props): ReactNode {
  const random = value === null;
  return (
    <Field label="Seed">
      <span className="aap-pair">
        <input
          type="number" className="aap-control aap-number"
          aria-label="Seed value" value={random ? "" : value}
          placeholder="auto" disabled={disabled || random}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <label className="aap-check">
          <input
            type="checkbox" checked={random} disabled={disabled}
            onChange={(e) => onChange(
              e.target.checked
                ? null
                : Math.floor(Math.random() * RANDOM_SEED_CEILING),
            )}
          />
          Auto
        </label>
      </span>
    </Field>
  );
}
