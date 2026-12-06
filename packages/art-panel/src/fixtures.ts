import type { ArtOptions } from "./types";

export const OPTIONS: ArtOptions = {
  versions: [
    {
      name: "SDXL 1.0",
      models: [{ label: "SDXL Base", value: "sdxl/base" }],
      schedulers: [{ label: "Euler", value: "euler" }],
    },
    {
      name: "Z-Image Turbo",
      models: [{ label: "Z-Image Turbo", value: "zimage/turbo" }],
      schedulers: [{ label: "Flow Match", value: "flow" }],
    },
  ],
};
