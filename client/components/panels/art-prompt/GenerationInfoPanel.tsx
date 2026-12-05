import { ArtSettingsPanel } from "@airunner/art-panel/src/index.ts";
import type {
  ArtOptions,
  ArtSettings,
} from "@airunner/art-panel/src/index.ts";
import "@airunner/art-panel/src/panel.css";
import { saveToStorage } from "../art-model/ArtModelStorage";
import LucideIcon from "@/components/shared/LucideIcon";
import InfoItem from "./InfoItem";
import SliderWithSpinbox from "@/components/panels/SliderWithSpinbox";
import styles from "./GenerationInfoPanel.module.css";

type GenType = "txt2img" | "img2img" | "inpaint";

interface GenerationInfoPanelProps {
  showInfo: boolean;
  onToggleShowInfo: () => void;
  settings: ArtSettings;
  onSettingsChange: (next: ArtSettings) => void;
  options: ArtOptions | null;
  optionsLoading: boolean;
  generationType: GenType;
  onGenerationTypeChange: (v: GenType) => void;
  nSamples: number;
  onNSamplesChange: (v: number) => void;
  imagesPerBatch: number;
  onImagesPerBatchChange: (v: number) => void;
  activeLoras: { id: number; name: string }[];
  activeEmbeddings: { id: number; name: string }[];
  isMultiPrompt: boolean;
  onToggleLoraPanel: (anchorRect: DOMRect) => void;
  onToggleEmbeddingsPanel: (anchorRect: DOMRect) => void;
  persistGen: (updates: Record<string, unknown>) => void;
}

const GEN_TYPE_LABELS: Record<GenType, string> = {
  txt2img: "Text-to-image",
  img2img: "Image-to-image",
  inpaint: "Inpaint",
};

export default function GenerationInfoPanel(
  props: GenerationInfoPanelProps,
) {
  const {
    showInfo, onToggleShowInfo,
    settings, onSettingsChange, options, optionsLoading,
    generationType, onGenerationTypeChange,
    nSamples, onNSamplesChange, imagesPerBatch, onImagesPerBatchChange,
    activeLoras, activeEmbeddings, isMultiPrompt,
    onToggleLoraPanel, onToggleEmbeddingsPanel,
    persistGen,
  } = props;

  const rectLabel = (el: HTMLElement) =>
    (el as HTMLElement).getBoundingClientRect();
  const genTypes: GenType[] =
    settings.version === "Z-Image Turbo"
      ? ["txt2img", "img2img"]
      : ["txt2img", "img2img", "inpaint"];
  // Keep showing the current type when the version disallows it, so
  // switching to Z-Image mid-inpaint does not blank the row.
  const shownTypes = genTypes.includes(generationType)
    ? genTypes
    : [generationType, ...genTypes];

  return (
    <div className={styles.wrap}>
      <button type="button" onClick={onToggleShowInfo} className={styles.toggleBtn}>
        <LucideIcon name={showInfo ? "chevron-down" : "chevron-right"} size={10} />
        <span>Generation Settings</span>
      </button>
      {showInfo && (
        <div className={styles.body}>
          <ArtSettingsPanel
            options={options}
            value={settings}
            onChange={onSettingsChange}
            hidden={["negative_prompt", "num_images"]}
            notice={optionsLoading ? "Loading models…" : undefined}
          />

          <InfoItem icon="image-plus" label="Gen type"
            editing={true}
            editor={
              <select
                aria-label="Generation type"
                className={styles.genTypeSelect}
                value={generationType}
                onChange={(e) => onGenerationTypeChange(
                  e.target.value as GenType,
                )}
              >
                {shownTypes.map((t) => (
                  <option key={t} value={t}>
                    {GEN_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            } />

          <InfoItem icon="settings-2" label="Samples"
            editing={true}
            editor={<SliderWithSpinbox label="" value={nSamples} hideLabel
              min={1} max={1000} step={1}
              onChange={(v) => { onNSamplesChange(v); saveToStorage("n_samples", v); persistGen({ n_samples: v }); }} />} />
          <InfoItem icon="settings-2" label="Batch"
            editing={true}
            editor={<SliderWithSpinbox label="" value={imagesPerBatch} hideLabel
              min={1} max={6} step={1}
              onChange={(v) => { onImagesPerBatchChange(v); saveToStorage("images_per_batch", v); persistGen({ images_per_batch: v }); }} />} />

          <InfoItem icon="puzzle" label="LoRA"
            value={`${activeLoras.length} LoRA enabled`}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => onToggleLoraPanel(rectLabel(e.currentTarget as HTMLElement))} />

          <InfoItem icon="scan-text" label="Embeddings"
            value={isMultiPrompt ? `${activeEmbeddings.length} Embeddings enabled` : "Embeddings unavailable for Z-Image"}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={isMultiPrompt ? (e) => onToggleEmbeddingsPanel(rectLabel(e.currentTarget as HTMLElement)) : undefined} />
        </div>
      )}
    </div>
  );
}
