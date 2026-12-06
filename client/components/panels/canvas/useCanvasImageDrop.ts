import { useState, useCallback, useEffect } from "react";
import Konva from "konva";
import { getRequestHeaders } from "virtual:extensions";
import { BASE_URL } from "@/types/api";
import type { PendingDrop } from "./CanvasPanelTypes";
import { IMAGE_MAGIC } from "./CanvasPanelTypes";
import { fitDimensions } from "../../../features/canvas/ImageDropModal";
import type { DropResizeMode } from "../../../features/canvas/ImageDropModal";

export const SAFE_RASTER_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/avif",
]);

interface AllowedFetchTarget {
  url: string;
  attachAuth: boolean;
}

/**
 * Validate a dragged/placed `text/image-url` against same-origin, same-origin
 * `blob:`, and configured `BASE_URL` allowlists.
 */
export function resolveAllowedImageFetch(
  rawUrl: string,
): AllowedFetchTarget | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith("//")) return null;

  const pageOrigin =
    typeof window !== "undefined" ? window.location.origin : "";

  if (trimmed.toLowerCase().startsWith("blob:")) {
    try {
      const parsed = new URL(trimmed);
      if (
        pageOrigin &&
        pageOrigin !== "null" &&
        parsed.origin !== "null" &&
        parsed.origin !== pageOrigin
      ) {
        return null;
      }
      return { url: trimmed, attachAuth: false };
    } catch {
      return null;
    }
  }

  try {
    const fallbackOrigin =
      pageOrigin && pageOrigin !== "null" ? pageOrigin : "http://localhost";
    const parsed = new URL(trimmed, fallbackOrigin);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    const isSameOrigin =
      Boolean(pageOrigin && pageOrigin !== "null") &&
      parsed.origin === pageOrigin;

    let isBaseUrlOrigin = false;
    if (BASE_URL) {
      try {
        const baseOrigin = new URL(BASE_URL, fallbackOrigin).origin;
        isBaseUrlOrigin = parsed.origin === baseOrigin;
      } catch {
        isBaseUrlOrigin = false;
      }
    }

    if (!isSameOrigin && !isBaseUrlOrigin) {
      return null;
    }
    const requestUrl = trimmed.startsWith("/") ? trimmed : parsed.toString();
    return { url: requestUrl, attachAuth: true };
  } catch {
    return null;
  }
}

export function isAllowedImageUrl(rawUrl: string): boolean {
  return resolveAllowedImageFetch(rawUrl) !== null;
}

async function fetchAllowedImageDataUrl(
  rawUrl: string,
): Promise<string | null> {
  const target = resolveAllowedImageFetch(rawUrl);
  if (!target) return null;

  const init: RequestInit | undefined = target.attachAuth
    ? { headers: getRequestHeaders() }
    : undefined;
  const res = await fetch(target.url, init);
  if (!res.ok) return null;

  const blob = await res.blob();
  const mime = (blob.type || "").toLowerCase();
  if (
    mime === "image/svg+xml" ||
    (mime.startsWith("image/") && !SAFE_RASTER_IMAGE_TYPES.has(mime))
  ) {
    return null;
  }

  return await new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => resolve((ev.target?.result as string) || null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

export function useCanvasImageDrop(
  stageRef: React.RefObject<Konva.Stage>,
) {
  const [pendingDrop, setPendingDrop] = useState<PendingDrop | null>(
    null,
  );
  const [showDropModal, setShowDropModal] = useState(false);

  const canvasDropPos = useCallback(
    (clientX: number, clientY: number) => {
      const stage = stageRef.current;
      if (!stage) return { x: 0, y: 0 };
      const rect = stage.container().getBoundingClientRect();
      const scale = stage.scaleX();
      return {
        x: (clientX - rect.left - stage.x()) / scale,
        y: (clientY - rect.top - stage.y()) / scale,
      };
    },
    [stageRef],
  );

  /** Calculate the center of the viewport in canvas coordinates. */
  const viewportCenter = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };
    const container = stage.container();
    const rect = container.getBoundingClientRect();
    const scale = stage.scaleX();
    return {
      x: (rect.width / 2 - stage.x()) / scale,
      y: (rect.height / 2 - stage.y()) / scale,
    };
  }, [stageRef]);

  const queueDrop = useCallback(
    (dataUrl: string, x: number, y: number) => {
      const img = new Image();
      img.onload = () => {
        setPendingDrop({
          base64: dataUrl,
          x,
          y,
          naturalW: img.naturalWidth,
          naturalH: img.naturalHeight,
        });
        setShowDropModal(true);
      };
      img.src = dataUrl;
    },
    [],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  }, []);

  /**
   * Check whether a dropped file is a safe raster image (explicitly rejecting
   * active vector formats such as `image/svg+xml`), falling back to magic-byte
   * inspection only when the browser does not supply a MIME type.
   */
  const isImageFile = useCallback(
    async (file: File): Promise<boolean> => {
      const mime = (file.type || "").toLowerCase();
      if (mime === "image/svg+xml") return false;
      if (mime && SAFE_RASTER_IMAGE_TYPES.has(mime)) return true;
      if (mime.startsWith("image/")) return false;
      try {
        const buf = await file.slice(0, 8).arrayBuffer();
        const header = new Uint8Array(buf);
        return IMAGE_MAGIC.some(([sig]) =>
          sig.every((byte, i) => header[i] === byte),
        );
      } catch {
        return false;
      }
    },
    [],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      // Always center dropped images in the viewport
      const { x, y } = viewportCenter();

      const placeFromImageUrl = (rawUrl: string) => {
        if (!rawUrl) return;
        fetchAllowedImageDataUrl(rawUrl)
          .then((dataUrl) => {
            if (dataUrl) queueDrop(dataUrl, x, y);
          })
          .catch(() => {
            /* silently ignore invalid/blocked/failed URLs */
          });
      };

      const file = e.dataTransfer.files[0];
      if (file) {
        isImageFile(file).then((isImage) => {
          if (!isImage) {
            placeFromImageUrl(e.dataTransfer.getData("text/image-url"));
            return;
          }
          const reader = new FileReader();
          reader.onload = (ev) => {
            const dataUrl = ev.target?.result as string;
            if (dataUrl) queueDrop(dataUrl, x, y);
          };
          reader.readAsDataURL(file);
        });
        return;
      }

      placeFromImageUrl(e.dataTransfer.getData("text/image-url"));
    },
    [viewportCenter, queueDrop, isImageFile],
  );

  const handleDropConfirm = useCallback(
    (
      mode: DropResizeMode,
      pendingDrop: PendingDrop,
      _activeGridArea: { width: number; height: number },
      documentWidth: number,
      documentHeight: number,
      placeImageFn: (
        base64: string,
        x: number,
        y: number,
        w: number,
        h: number,
      ) => void,
    ) => {
      const { base64, x, y, naturalW, naturalH } = pendingDrop;
      let w = naturalW;
      let h = naturalH;
      if (mode === "fit-canvas") {
        const fit = fitDimensions(
          naturalW,
          naturalH,
          documentWidth,
          documentHeight,
        );
        w = fit.w;
        h = fit.h;
      }
      placeImageFn(
        base64,
        Math.max(0, x - w / 2),
        Math.max(0, y - h / 2),
        w,
        h,
      );
      setPendingDrop(null);
    },
    [],
  );

  /** Listen for the "canvas-place-image" event fired by ServerImageRow */
  const useCanvasPlaceImage = (
    queueDropFn: typeof queueDrop,
    getCenter?: () => { x: number; y: number },
  ) => {
    useEffect(() => {
      const handler = (e: Event) => {
        const { imageUrl } = (
          e as CustomEvent<{ imageUrl: string }>
        ).detail;
        if (!imageUrl) return;
        fetchAllowedImageDataUrl(imageUrl)
          .then((dataUrl) => {
            if (dataUrl) {
              const center = getCenter
                ? getCenter()
                : { x: 0, y: 0 };
              queueDropFn(dataUrl, center.x, center.y);
            }
          })
          .catch(() => {
            /* silently ignore */
          });
      };
      window.addEventListener("canvas-place-image", handler);
      return () =>
        window.removeEventListener("canvas-place-image", handler);
    }, [queueDropFn, getCenter]);
  };

  return {
    pendingDrop,
    showDropModal,
    setShowDropModal,
    canvasDropPos,
    viewportCenter,
    queueDrop,
    handleDragOver,
    isImageFile,
    handleDrop,
    handleDropConfirm,
    useCanvasPlaceImage,
  };
}
