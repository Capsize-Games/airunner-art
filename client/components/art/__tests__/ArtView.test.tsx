import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const mockGenerate = vi.fn();

vi.mock("@/api/chat", () => ({
  getHardwareProfile: vi.fn().mockResolvedValue(null),
}));

vi.mock("../../../features/art/useArtWebSocket", () => ({
  useArtWebSocket: () => ({
    generating: false,
    progress: 0,
    jobId: null,
    generate: mockGenerate,
    cancel: vi.fn(),
    unload: vi.fn(),
  }),
}));

import ArtView from "../ArtView";

describe("ArtView", () => {
  beforeEach(() => {
    mockGenerate.mockReset();
  });

  it("passes steps, cfgScale, and numImages to artWs.generate and normalizes data URIs", async () => {
    mockGenerate.mockResolvedValue("data:image/jpeg;base64,alreadyPrefixed");

    render(<ArtView />);

    const sliders = screen.getAllByRole("slider");
    // sliders[0] = Steps, sliders[1] = CFG Scale
    fireEvent.change(sliders[0], { target: { value: "35" } });
    fireEvent.change(sliders[1], { target: { value: "11.5" } });

    const selects = screen.getAllByRole("combobox");
    // selects[0] = Version, selects[1] = Images
    fireEvent.change(selects[1], { target: { value: "4" } });

    const promptInput = screen.getByPlaceholderText(
      "Describe the image you want to generate...",
    );
    fireEvent.change(promptInput, { target: { value: "cyberpunk skyline" } });

    fireEvent.click(screen.getByRole("button", { name: "Generate" }));

    await waitFor(() => {
      expect(mockGenerate).toHaveBeenCalledWith(
        expect.objectContaining({
          prompt: "cyberpunk skyline",
          steps: 35,
          cfgScale: 11.5,
          numImages: 4,
          artVersion: "SDXL 1.0",
        }),
      );
    });

    const img = await screen.findByRole("img");
    expect(img).toHaveAttribute(
      "src",
      "data:image/jpeg;base64,alreadyPrefixed",
    );
  });

  it("prefixes raw base64 images with data:image/png;base64,", async () => {
    mockGenerate.mockResolvedValue("iVBORw0KGgo=");

    render(<ArtView />);
    fireEvent.change(
      screen.getByPlaceholderText("Describe the image you want to generate..."),
      { target: { value: "sunset" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));

    const img = await screen.findByRole("img");
    expect(img).toHaveAttribute("src", "data:image/png;base64,iVBORw0KGgo=");
  });
});
