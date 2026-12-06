import type { ArtOptions, ArtSettings, ArtVersionOptions } from "./types";

export const DEFAULT_SETTINGS: ArtSettings = {
  version: "",
  model: "",
  scheduler: "",
  steps: 20,
  cfg_scale: 7.5,
  width: 512,
  height: 512,
  seed: null,
  negative_prompt: "",
  num_images: 1,
};

export const LIMITS = {
  steps: { min: 1, max: 150 },
  cfg_scale: { min: 0, max: 30 },
  size: { min: 64, max: 2048 },
  num_images: { min: 1, max: 6 },
} as const;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Defaults overlaid with whatever a host or storage supplied. */
export function withDefaults(
  partial: Partial<ArtSettings> | null | undefined,
): ArtSettings {
  return { ...DEFAULT_SETTINGS, ...partial };
}

export function versionOf(
  options: ArtOptions | null,
  name: string,
): ArtVersionOptions | undefined {
  return options?.versions.find((v) => v.name === name);
}

/**
 * Fill blank version/model/scheduler from the first available choice.
 * A value the host set is left alone even when the list omits it, so a
 * custom checkpoint is not silently swapped for a listed one.
 */
export function reconcile(
  settings: ArtSettings,
  options: ArtOptions | null,
): ArtSettings {
  if (!options?.versions.length) return settings;
  const version = versionOf(options, settings.version)
    ?? options.versions[0];
  return {
    ...settings,
    version: settings.version || version.name,
    model: settings.model || version.models[0]?.value || "",
    scheduler: settings.scheduler || version.schedulers[0]?.value || "",
  };
}

/** Switching version resets model and scheduler to that version's first. */
export function selectVersion(
  settings: ArtSettings,
  options: ArtOptions | null,
  name: string,
): ArtSettings {
  const next = versionOf(options, name);
  return {
    ...settings,
    version: name,
    model: next?.models[0]?.value ?? "",
    scheduler: next?.schedulers[0]?.value ?? "",
  };
}
