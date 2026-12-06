import type { ArtOptions } from "../types";

export async function loadOptions(url: string): Promise<ArtOptions> {
  const response = await fetch(url, { credentials: "same-origin" });
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`);
  }
  const body = (await response.json()) as ArtOptions;
  if (!Array.isArray(body.versions)) {
    throw new Error(`${url} did not return art options`);
  }
  return body;
}
