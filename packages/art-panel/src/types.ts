export interface ArtChoice {
  label: string;
  value: string;
}

export interface ArtVersionOptions {
  name: string;
  models: ArtChoice[];
  schedulers: ArtChoice[];
  /** Settings this version ignores; the panel hides them while it is chosen. */
  unsupported?: ArtFieldName[];
}

/** What the backend can run. Same shape as AI Runner's art options. */
export interface ArtOptions {
  versions: ArtVersionOptions[];
  /** Where a host wants a fresh panel to start, e.g. its own steps. */
  defaults?: Partial<ArtSettings>;
}

/**
 * The generation parameters a person can choose. Key names match the
 * AI Runner `/api/v1/art/generate` payload, so a host can spread the
 * value straight into a request. `seed: null` leaves the seed to the
 * backend.
 */
export interface ArtSettings {
  version: string;
  model: string;
  scheduler: string;
  steps: number;
  cfg_scale: number;
  width: number;
  height: number;
  seed: number | null;
  negative_prompt: string;
  num_images: number;
}

/** Fields a host can leave out of the panel. */
export type ArtFieldName = keyof ArtSettings;
