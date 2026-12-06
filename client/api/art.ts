import { request } from "@/api/client-base";
import type { JsonObject } from "@/types/api";

// getArtModelOptions/ArtOptionsResponse live in the framework
// (@/api/art) — a generic settings panel also consumes them. See
// that file's docstring.
export type { ArtOptionsResponse } from "@/api/art";
export { getArtModelOptions } from "@/api/art";

export async function removeBackground(
  imageB64: string,
): Promise<string> {
  const result = await request<{ image_b64: string }>(
    "POST", "/api/v1/art/remove-background",
    { image_b64: imageB64 } as unknown as JsonObject,
  );
  return result.image_b64;
}

export type ArtProviderId = "muse" | "z-image" | "local";

export interface ArtProviderInfo {
  id: ArtProviderId;
  label: string;
  available: boolean;
  requires_auth?: boolean;
}

export interface ArtQuotaStatus {
  remaining: number;
  limit: number;
  reset_at?: string | null;
  tier?: string;
  authenticated: boolean;
}

export function isCloudDeployment(): boolean {
  return (import.meta.env.VITE_DEPLOYMENT as string | undefined) === "cloud";
}

export async function getArtProviders(): Promise<{
  providers: ArtProviderInfo[];
}> {
  return request<{ providers: ArtProviderInfo[] }>(
    "GET",
    "/api/v1/art/providers",
  );
}

export async function getArtQuotaStatus(): Promise<ArtQuotaStatus> {
  return request<ArtQuotaStatus>("GET", "/api/v1/art/quota");
}

export async function startArtGeneration(
  params: import("@/types/api").ArtGenerateRequest & {
    provider?: ArtProviderId;
  },
) {
  return request<import("@/types/api").ArtGenerateResponse>(
    "POST", "/api/v1/art/generate", params as unknown as JsonObject,
  );
}

export async function getArtJobStatus(jobId: string) {
  return request<import("@/types/api").ArtJobStatus>(
    "GET", `/api/v1/art/status/${jobId}`,
  );
}

export async function getBootstrap() {
  return request<import("@/types/api").BootstrapData>(
    "GET", "/api/v1/art/bootstrap",
  );
}

export interface SavedPrompt {
  id: number;
  version?: string;
  prompt: string;
  secondary_prompt: string;
  negative_prompt: string;
  secondary_negative_prompt: string;
}

export async function listSavedPrompts(
  version?: string,
): Promise<{ prompts: SavedPrompt[] }> {
  const params: Record<string, unknown> = {};
  if (version) params.version = version;
  return request<{ prompts: SavedPrompt[] }>(
    "GET", "/api/v1/art/saved-prompts", params as unknown as JsonObject,
  );
}

export async function createSavedPrompt(
  data: Omit<SavedPrompt, "id">,
): Promise<SavedPrompt> {
  return request<SavedPrompt>(
    "POST", "/api/v1/art/saved-prompts", data as unknown as JsonObject,
  );
}

export async function deleteSavedPrompt(id: number): Promise<void> {
  await request<void>("DELETE", `/api/v1/art/saved-prompts/${id}`);
}
