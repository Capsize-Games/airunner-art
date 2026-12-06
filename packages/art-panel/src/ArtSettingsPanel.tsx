import type { ReactNode } from "react";
import { ModelSection } from "./ModelSection";
import { SamplingSection } from "./SamplingSection";
import { versionOf } from "./settings";
import type { ArtFieldName, ArtOptions, ArtSettings } from "./types";

export interface ArtSettingsPanelProps {
  options: ArtOptions | null;
  value: ArtSettings;
  onChange: (next: ArtSettings) => void;
  disabled?: boolean;
  /** Fields to leave out, for hosts that fix them elsewhere. */
  hidden?: readonly ArtFieldName[];
  /** A status line, such as "Loading models…" or an error. */
  notice?: string;
}

export function ArtSettingsPanel(props: ArtSettingsPanelProps): ReactNode {
  const { notice, hidden = [], ...section } = props;
  const ignored = versionOf(props.options, props.value.version)?.unsupported;
  const left = [...hidden, ...(ignored ?? [])];
  return (
    <div className="aap-panel">
      {notice && <p className="aap-notice" role="status">{notice}</p>}
      <ModelSection {...section} hidden={left} />
      <SamplingSection
        value={section.value} onChange={section.onChange}
        disabled={section.disabled} hidden={left}
      />
    </div>
  );
}
