import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("../CanvasLayersSidebar", () => ({
  default: () => <div data-testid="layers-sidebar">Layers</div>,
}));

vi.mock("../../../components/panels/ImageBrowserPanel", () => ({
  default: () => <div data-testid="image-browser-panel">Images</div>,
}));

vi.mock("../sidebar/CollapsedRail", () => ({
  default: () => <div data-testid="collapsed-rail">Collapsed</div>,
}));

import CanvasAssetsSidebar from "../CanvasAssetsSidebar";

describe("CanvasAssetsSidebar", () => {
  it("toggles visibility between false and true without React Hooks errors", () => {
    const { rerender } = render(
      <CanvasAssetsSidebar visible={false} activeTab="layers" />,
    );
    expect(screen.queryByTestId("layers-sidebar")).not.toBeInTheDocument();

    rerender(<CanvasAssetsSidebar visible={true} activeTab="layers" />);
    expect(screen.getByTestId("layers-sidebar")).toBeInTheDocument();

    rerender(<CanvasAssetsSidebar visible={false} activeTab="images" />);
    expect(screen.queryByTestId("image-browser-panel")).not.toBeInTheDocument();

    rerender(<CanvasAssetsSidebar visible={true} activeTab="images" />);
    expect(screen.getByTestId("image-browser-panel")).toBeInTheDocument();
  });
});
