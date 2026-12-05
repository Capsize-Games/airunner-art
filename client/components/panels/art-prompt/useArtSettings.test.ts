/**
 * useArtSettings persistence contract (issue #275).
 *
 * The settings part of the old useArtPromptState is an ArtSettings
 * value plus an onChange; localStorage and the engine's
 * GeneratorSettings singleton persist inside onChange.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { updateSingleton } from "@/api/settings";
import { useArtSettings } from "./useArtSettings";

vi.mock("@/api/settings", () => ({
  updateSingleton: vi.fn(() => Promise.resolve({})),
}));

vi.mock("../../../api/art", () => ({
  getArtModelOptions: vi.fn(() => Promise.resolve({
    versions: [
      {
        name: "SDXL 1.0",
        models: [{ label: "Base", value: "sdxl/base" }],
        schedulers: [{ label: "Euler", value: "euler" }],
      },
    ],
    precisions: [],
  })),
}));

const singleton = vi.mocked(updateSingleton);

beforeEach(() => {
  localStorage.clear();
  singleton.mockClear();
});

describe("useArtSettings", () => {
  it("initializes from stored keys", async () => {
    localStorage.setItem("airunner_art_version", "SDXL 1.0");
    localStorage.setItem("airunner_art_model_SDXL 1.0", "sdxl/base");
    localStorage.setItem(
      "airunner_art_scheduler_SDXL 1.0", "euler",
    );
    localStorage.setItem(
      "airunner_art_settings",
      JSON.stringify({ steps: 30, cfg_scale: 5 }),
    );
    const { result } = renderHook(() => useArtSettings("neg"));
    await act(async () => {});
    expect(result.current.settings.version).toBe("SDXL 1.0");
    expect(result.current.settings.model).toBe("sdxl/base");
    expect(result.current.settings.scheduler).toBe("euler");
    expect(result.current.settings.steps).toBe(30);
    expect(result.current.settings.cfg_scale).toBe(5);
    expect(result.current.settings.negative_prompt).toBe("neg");
  });

  it("reads the -1 seed sentinel as a null seed", async () => {
    localStorage.setItem("airunner_seed", "-1");
    const { result } = renderHook(() => useArtSettings(""));
    await act(async () => {});
    expect(result.current.settings.seed).toBeNull();
  });

  it("persists localStorage and GeneratorSettings on change", async () => {
    const { result } = renderHook(() => useArtSettings(""));
    await act(async () => {});
    act(() => {
      result.current.onSettingsChange({
        ...result.current.settings,
        version: "SDXL 1.0",
        model: "sdxl/base",
        scheduler: "euler",
        steps: 42,
        seed: null,
      });
    });
    expect(localStorage.getItem("airunner_art_version"))
      .toBe("SDXL 1.0");
    expect(localStorage.getItem("airunner_art_model_SDXL 1.0"))
      .toBe("sdxl/base");
    expect(localStorage.getItem("airunner_art_scheduler_SDXL 1.0"))
      .toBe("euler");
    expect(localStorage.getItem("airunner_seed")).toBe("-1");
    expect(JSON.parse(
      localStorage.getItem("airunner_art_settings") || "{}",
    ).steps).toBe(42);
    expect(singleton).toHaveBeenCalledWith(
      "GeneratorSettings",
      expect.objectContaining({
        version: "SDXL 1.0",
        custom_path: "sdxl/base",
        scheduler: "euler",
        steps: 42,
        seed: -1,
      }),
    );
  });

  it("mirrors the prompt editor's negative prompt", async () => {
    const { result, rerender } = renderHook(
      ({ neg }: { neg: string }) => useArtSettings(neg),
      { initialProps: { neg: "first" } },
    );
    await act(async () => {});
    expect(result.current.settings.negative_prompt).toBe("first");
    rerender({ neg: "second" });
    expect(result.current.settings.negative_prompt).toBe("second");
    // Prompt storage owns that key, so no singleton write happens.
    expect(singleton).not.toHaveBeenCalled();
  });
});
