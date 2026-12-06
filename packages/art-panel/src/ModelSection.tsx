import type { ReactNode } from "react";
import { Rows } from "./Rows";
import { selectVersion, versionOf } from "./settings";
import { SelectField } from "./fields/SelectField";
import type { ArtFieldName, ArtOptions, ArtSettings } from "./types";

interface Props {
  options: ArtOptions | null;
  value: ArtSettings;
  onChange: (next: ArtSettings) => void;
  disabled?: boolean;
  hidden?: readonly ArtFieldName[];
}

export function ModelSection(
  { options, value, onChange, disabled, hidden }: Props,
): ReactNode {
  const version = versionOf(options, value.version);
  const patch = (p: Partial<ArtSettings>): void =>
    onChange({ ...value, ...p });
  return (
    <Rows hidden={hidden} rows={[
      ["version", <SelectField
        label="Version" value={value.version} disabled={disabled}
        choices={(options?.versions ?? []).map(
          (v) => ({ label: v.name, value: v.name }),
        )}
        onChange={(name) => onChange(selectVersion(value, options, name))}
      />],
      ["model", <SelectField
        label="Model" value={value.model} disabled={disabled}
        choices={version?.models ?? []}
        onChange={(model) => patch({ model })}
      />],
      ["scheduler", <SelectField
        label="Scheduler" value={value.scheduler} disabled={disabled}
        choices={version?.schedulers ?? []}
        onChange={(scheduler) => patch({ scheduler })}
      />],
    ]} />
  );
}
