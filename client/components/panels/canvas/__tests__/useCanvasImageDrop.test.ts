import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import type Konva from "konva";

vi.mock("konva", () => ({ default: {} }));

vi.mock("virtual:extensions", () => ({
  getRequestHeaders: () => ({ Authorization: "Bearer test-token" }),
}));

vi.mock("@/types/api", () => ({
  BASE_URL: "http://localhost:8188",
}));

vi.mock("../../../../features/canvas/ImageDropModal", () => ({
  fitDimensions: (w: number, h: number) => ({ w, h }),
}));

import {
  useCanvasImageDrop,
  isAllowedImageUrl,
} from "../useCanvasImageDrop";

describe("useCanvasImageDrop", () => {
  const OriginalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = OriginalFetch;
  });

  const makeStageRef = () =>
    ({
      current: {
        container: () => ({
          getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }),
        }),
        scaleX: () => 1,
        x: () => 0,
        y: () => 0,
      },
    }) as unknown as React.RefObject<Konva.Stage>;

  it("rejects image/svg+xml and accepts safe raster MIME types", async () => {
    const { result } = renderHook(() => useCanvasImageDrop(makeStageRef()));

    const svgFile = new File(["<svg></svg>"], "evil.svg", {
      type: "image/svg+xml",
    });
    const pngFile = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "ok.png", {
      type: "image/png",
    });

    await expect(result.current.isImageFile(svgFile)).resolves.toBe(false);
    await expect(result.current.isImageFile(pngFile)).resolves.toBe(true);
  });

  it("rejects external text/image-url drops and does not call fetch", () => {
    expect(isAllowedImageUrl("https://evil.example/a.png")).toBe(false);
    expect(isAllowedImageUrl("//evil.example/a.png")).toBe(false);
    expect(isAllowedImageUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedImageUrl("http://localhost:8188/api/v1/art/images/a.png")).toBe(
      true,
    );
    expect(isAllowedImageUrl("/api/v1/art/images/a.png")).toBe(true);

    const { result } = renderHook(() => useCanvasImageDrop(makeStageRef()));
    const fakeDropEvent = {
      preventDefault: vi.fn(),
      dataTransfer: {
        files: [],
        getData: (type: string) =>
          type === "text/image-url" ? "https://evil.example/a.png" : "",
      },
    } as unknown as React.DragEvent<HTMLDivElement>;

    act(() => {
      result.current.handleDrop(fakeDropEvent);
    });

    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("attaches getRequestHeaders() when fetching BASE_URL image URLs", async () => {
    const mockFetch = vi.mocked(globalThis.fetch);
    mockFetch.mockResolvedValue({
      ok: true,
      blob: async () => new Blob(["png"], { type: "image/png" }),
    } as Response);

    const { result } = renderHook(() => useCanvasImageDrop(makeStageRef()));
    const fakeDropEvent = {
      preventDefault: vi.fn(),
      dataTransfer: {
        files: [],
        getData: (type: string) =>
          type === "text/image-url"
            ? "http://localhost:8188/api/v1/art/images/a.png"
            : "",
      },
    } as unknown as React.DragEvent<HTMLDivElement>;

    act(() => {
      result.current.handleDrop(fakeDropEvent);
    });

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "http://localhost:8188/api/v1/art/images/a.png",
        { headers: { Authorization: "Bearer test-token" } },
      );
    });
  });
});
