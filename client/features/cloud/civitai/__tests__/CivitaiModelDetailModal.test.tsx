import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const mockStartCivitaiFileDownload = vi.fn();
const mockCancelDownloadJob = vi.fn();
const mockAddDownload = vi.fn();
const mockMarkCompleted = vi.fn();

vi.mock("@/api/downloads", () => ({
  startCivitaiFileDownload: (...args: unknown[]) =>
    mockStartCivitaiFileDownload(...args),
  cancelDownloadJob: (...args: unknown[]) => mockCancelDownloadJob(...args),
}));

vi.mock("@/features/edge/downloads/useDownloadState", () => ({
  useDownloads: () => ({
    downloads: [],
    addDownload: mockAddDownload,
    removeDownload: vi.fn(),
    markCompleted: mockMarkCompleted,
    isDownloaded: () => false,
  }),
}));

vi.mock("@/features/edge/downloads/DownloadProgress", () => ({
  useDownloadProgress: () => ({ status: "completed", progress: 100 }),
}));

vi.mock("@/hooks/useCivitaiPrefs", () => ({
  useCivitaiPrefs: () => ({
    apiKey: "test-api-key",
    setApiKey: vi.fn(),
  }),
}));

vi.mock("../CivitaiImage", () => ({
  default: () => <div data-testid="civitai-image" />,
}));

import CivitaiModelDetailModal, {
  sanitizeDownloadFilename,
} from "../CivitaiModelDetailModal";
import { DownloadButton } from "../CivitaiModelDetailDownload";

describe("CivitaiModelDetailModal", () => {
  beforeEach(() => {
    mockStartCivitaiFileDownload.mockReset();
    mockAddDownload.mockReset();
    mockMarkCompleted.mockReset();
  });

  it("sanitizes path traversal filenames before building output_path", async () => {
    mockStartCivitaiFileDownload.mockResolvedValue({ job_id: "dl-1" });

    render(
      <CivitaiModelDetailModal
        model={{
          id: 42,
          name: "Test Model",
          versions: [
            {
              id: 100,
              name: "v1.0",
              files: [
                {
                  id: 200,
                  name: "../../evil.safetensors",
                  downloadUrl: "https://civitai.com/api/download/models/100",
                },
              ],
            },
          ],
        }}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Download" }));

    await waitFor(() => {
      expect(mockStartCivitaiFileDownload).toHaveBeenCalledWith(
        expect.objectContaining({
          output_path: "/tmp/airunner/downloads/evil.safetensors",
        }),
      );
    });

    const sentPath = mockStartCivitaiFileDownload.mock.calls[0][0]
      .output_path as string;
    expect(sentPath).not.toContain("..");
    expect(sentPath).toBe("/tmp/airunner/downloads/evil.safetensors");
  });

  it("opens external CivitAI model links with noopener,noreferrer", () => {
    const openSpy = vi
      .spyOn(window, "open")
      .mockImplementation(() => null);

    render(
      <CivitaiModelDetailModal
        model={{ id: 42, name: "Test Model", versions: [] }}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /CivitAI/i }));

    expect(openSpy).toHaveBeenCalledWith(
      "https://civitai.com/models/42",
      "_blank",
      "noopener,noreferrer",
    );
    openSpy.mockRestore();
  });

  it("sanitizeDownloadFilename strips traversal and Windows separators", () => {
    expect(sanitizeDownloadFilename("../../evil.safetensors")).toBe(
      "evil.safetensors",
    );
    expect(sanitizeDownloadFilename("C:\\temp\\..\\payload.ckpt")).toBe(
      "payload.ckpt",
    );
    expect(sanitizeDownloadFilename("../..")).toBe("download");
  });

  it("DownloadButton triggers markCompleted inside useEffect when completed", () => {
    render(
      <DownloadButton
        selectedFile={{
          id: 1,
          name: "model.safetensors",
          downloadUrl: "https://civitai.com/api/download/models/1",
        }}
        downloads={[
          {
            jobId: "dl-99",
            label: "model.safetensors",
            downloadUrl: "https://civitai.com/api/download/models/1",
            startedAt: "2026-01-01T00:00:00Z",
          },
        ]}
        onDownloadClick={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByText("Downloaded")).toBeInTheDocument();
    expect(mockMarkCompleted).toHaveBeenCalledWith(
      "https://civitai.com/api/download/models/1",
    );
  });
});
