import { useEffect, useState } from "react";
import { updateSingleton } from "@/api/settings";
import { DEFAULT_SETTINGS } from "@airunner/art-panel/src/index.ts";
import type {
  ArtOptions,
  ArtSettings,
} from "@airunner/art-panel/src/index.ts";
import { getArtModelOptions } from "../../../api/art";
import {
  loadFromStorage,
  saveToStorage,
} from "../art-model/ArtModelStorage";

/** Per-version model/scheduler memory, e.g. airunner_art_model_SDXL 1.0. */
export function versionModelKey(version: string): string {
  return `airunner_art_model_${version}`;
}

export function versionSchedulerKey(version: string): string {
  return `airunner_art_scheduler_${version}`;
}

function ls(key: string): string {
  try { return localStorage.getItem(key) || ""; } catch { return ""; }
}

/** The stored "-1" seed sentinel means random, i.e. a null seed. */
function loadSeed(): number | null {
  try {
    const v = Number(localStorage.getItem("airunner_seed") || "0");
    return v === -1 ? null : v;
  } catch { return 0; }
}

function loadSettings(negativePrompt: string): ArtSettings {
  const version = ls("airunner_art_version");
  let model = ls("airunner_art_model");
  let scheduler = ls("airunner_art_scheduler");
  if (version) {
    model = ls(versionModelKey(version)) || model;
    scheduler = ls(versionSchedulerKey(version)) || scheduler;
  }
  return {
    ...DEFAULT_SETTINGS,
    version,
    model,
    scheduler,
    steps: loadFromStorage("steps", DEFAULT_SETTINGS.steps),
    cfg_scale: loadFromStorage("cfg_scale", DEFAULT_SETTINGS.cfg_scale),
    width: loadFromStorage("gen_width", DEFAULT_SETTINGS.width),
    height: loadFromStorage("gen_height", DEFAULT_SETTINGS.height),
    seed: loadSeed(),
    negative_prompt: negativePrompt,
    num_images: loadFromStorage(
      "images_per_batch", DEFAULT_SETTINGS.num_images,
    ),
  };
}

/**
 * Generation settings as an ArtSettings value plus an onChange.
 * Persistence (localStorage plus the engine's GeneratorSettings
 * singleton) happens inside onChange, so the panel stays a plain
 * controlled component. negative_prompt mirrors the prompt panel's
 * own editor, which stays the source of truth for it.
 */
export function useArtSettings(
  negativePrompt: string,
): {
  settings: ArtSettings;
  onSettingsChange: (next: ArtSettings) => void;
  options: ArtOptions | null;
  loading: boolean;
} {
  const [settings, setSettings] = useState<ArtSettings>(
    () => loadSettings(negativePrompt),
  );
  const [options, setOptions] = useState<ArtOptions | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getArtModelOptions()
      .then(setOptions)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Mirror the prompt editor without persisting: ArtPromptStorage
  // owns the negative-prompt key.
  useEffect(() => {
    setSettings((prev) =>
      prev.negative_prompt === negativePrompt
        ? prev
        : { ...prev, negative_prompt: negativePrompt },
    );
  }, [negativePrompt]);

  const onSettingsChange = (next: ArtSettings): void => {
    setSettings(next);
    try {
      localStorage.setItem("airunner_art_version", next.version);
      localStorage.setItem("airunner_art_model", next.model);
      localStorage.setItem("airunner_art_scheduler", next.scheduler);
      if (next.version) {
        localStorage.setItem(
          versionModelKey(next.version), next.model,
        );
        localStorage.setItem(
          versionSchedulerKey(next.version), next.scheduler,
        );
      }
      localStorage.setItem(
        "airunner_seed",
        next.seed === null ? "-1" : String(next.seed),
      );
    } catch { /* private mode: state still updates */ }
    saveToStorage("steps", next.steps);
    saveToStorage("cfg_scale", next.cfg_scale);
    saveToStorage("gen_width", next.width);
    saveToStorage("gen_height", next.height);
    saveToStorage("images_per_batch", next.num_images);
    updateSingleton("GeneratorSettings", {
      version: next.version,
      custom_path: next.model,
      scheduler: next.scheduler,
      steps: next.steps,
      cfg_scale: next.cfg_scale,
      width: next.width,
      height: next.height,
      seed: next.seed === null ? -1 : next.seed,
      images_per_batch: next.num_images,
    }).catch(() => {});
  };

  return { settings, onSettingsChange, options, loading };
}
