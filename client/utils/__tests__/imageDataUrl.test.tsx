import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("virtual:extensions", () => ({
  getRequestHeaders: () => ({}),
}));

vi.mock("@/types/api", () => ({
  BASE_URL: "",
}));

vi.mock("@/components/shared/LucideIcon", () => ({
  default: ({ name }: { name: string }) => <span data-icon={name} />,
}));

import { ensureDataUrl } from "../imageDataUrl";
import {
  dataUrlToBlob,
  exportFilenameForBlob,
} from "../../components/panels/image-browser/ImageContextMenu";
import { LeftIconBar } from "../../components/layout/IconBar";

describe("imageDataUrl, ImageContextMenu helpers, and IconBar fallback", () => {
  it("ensureDataUrl avoids double-prefixing data: URLs", () => {
    expect(ensureDataUrl("abc123")).toBe("data:image/png;base64,abc123");
    expect(ensureDataUrl("/9j/4AAQ")).toBe("data:image/png;base64,/9j/4AAQ");
    expect(ensureDataUrl("data:image/jpeg;base64,xyz")).toBe(
      "data:image/jpeg;base64,xyz",
    );
  });

  it("dataUrlToBlob handles base64, non-base64, and malformed data URLs", () => {
    const pngBlob = dataUrlToBlob("data:image/jpeg;base64,/9j/");
    expect(pngBlob.type).toBe("image/jpeg");

    const textBlob = dataUrlToBlob("data:text/plain;charset=utf-8,hello%20world");
    expect(textBlob.type).toBe("text/plain");
    expect(textBlob.size).toBe(11);

    expect(() => dataUrlToBlob("https://example.com/a.png")).toThrow();
    expect(() => dataUrlToBlob("data:image/png;base64")).toThrow();
    expect(() => dataUrlToBlob("data:image/png;base64,***")).toThrow();
  });

  it("exportFilenameForBlob derives extension from blob.type", () => {
    expect(
      exportFilenameForBlob("img-1", new Blob([], { type: "image/jpeg" })),
    ).toBe("img-1.jpg");
    expect(
      exportFilenameForBlob("img-2.png", new Blob([], { type: "image/webp" })),
    ).toBe("img-2.webp");
  });

  it("LeftIconBar renders fallback Settings button when bottomSlot is null", () => {
    const onOpenSettings = vi.fn();
    render(
      <LeftIconBar
        showChat={true}
        showCanvas={true}
        rightPanel={null}
        onToggleChat={vi.fn()}
        onToggleCanvas={vi.fn()}
        onRightPanel={vi.fn()}
        onOpenSettings={onOpenSettings}
        bottomSlot={null}
      />,
    );

    const settingsBtn = screen.getByRole("button", { name: "Settings" });
    fireEvent.click(settingsBtn);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });
});
