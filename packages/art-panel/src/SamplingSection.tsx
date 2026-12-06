import type { ReactNode } from "react";
import { Rows } from "./Rows";
import { LIMITS } from "./settings";
import { NumberField } from "./fields/NumberField";
import { SeedField } from "./fields/SeedField";
import { TextAreaField } from "./fields/TextAreaField";
import type { ArtFieldName, ArtSettings } from "./types";

interface Props {
  value: ArtSettings;
  onChange: (next: ArtSettings) => void;
  disabled?: boolean;
  hidden?: readonly ArtFieldName[];
}

export function SamplingSection(
  { value, onChange, disabled, hidden }: Props,
): ReactNode {
  const patch = (p: Partial<ArtSettings>): void =>
    onChange({ ...value, ...p });
  const { steps, cfg_scale, size, num_images } = LIMITS;
  return (
    <Rows hidden={hidden} rows={[
      ["steps", <NumberField
        label="Steps" value={value.steps} {...steps} step={1} slider
        disabled={disabled} onChange={(v) => patch({ steps: v })}
      />],
      ["cfg_scale", <NumberField
        label="CFG scale" value={value.cfg_scale} {...cfg_scale}
        step={0.1} slider disabled={disabled}
        onChange={(v) => patch({ cfg_scale: v })}
      />],
      ["width", <NumberField
        label="Width" value={value.width} {...size} step={1}
        disabled={disabled} onChange={(v) => patch({ width: v })}
      />],
      ["height", <NumberField
        label="Height" value={value.height} {...size} step={1}
        disabled={disabled} onChange={(v) => patch({ height: v })}
      />],
      ["num_images", <NumberField
        label="Images" value={value.num_images} {...num_images} step={1}
        disabled={disabled} onChange={(v) => patch({ num_images: v })}
      />],
      ["seed", <SeedField
        value={value.seed} disabled={disabled}
        onChange={(seed) => patch({ seed })}
      />],
      ["negative_prompt", <TextAreaField
        label="Negative prompt" value={value.negative_prompt}
        disabled={disabled}
        onChange={(negative_prompt) => patch({ negative_prompt })}
      />],
    ]} />
  );
}
