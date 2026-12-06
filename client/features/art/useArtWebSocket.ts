import { useState, useRef, useCallback, useEffect } from "react";

import { getRequestHeaders } from "virtual:extensions";
import { wsHost } from "@/api/client-base";

function wsUrl(): string {
  const proto = location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${wsHost()}/api/v1/art/ws`;
}

function currentWsToken(): string | null {
  try {
    const auth = getRequestHeaders()["Authorization"];
    return auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  } catch {
    return null;
  }
}

export interface ArtWebSocketState {
  generating: boolean;
  progress: number;
  jobId: string | null;
}

export interface ArtGenerateParams {
  prompt: string;
  negativePrompt?: string;
  seed?: number;
  artModel?: string;
  artVersion?: string;
  scheduler?: string;
  width?: number;
  height?: number;
  steps?: number;
  cfgScale?: number;
  numImages?: number;
  /** "txt2img" | "img2img" | "inpaint" — drives the pipeline on the daemon. */
  pipeline?: string;
  /** Init/source image for img2img & inpaint, raw base64 (no data: prefix). */
  imageB64?: string;
  /** Mask image for inpaint, raw base64 (no data: prefix). */
  maskB64?: string;
  /** Denoise strength for img2img, 0–1. */
  strength?: number;
  onComplete?: (imageBase64: string) => void;
}

export function useArtWebSocket() {
  const [state, setState] = useState<ArtWebSocketState>({
    generating: false,
    progress: 0,
    jobId: null,
  });
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const mountedRef = useRef(true);
  const jobIdRef = useRef<string | null>(null);
  const pendingResolve = useRef<((image: string) => void) | null>(null);
  const pendingReject = useRef<((err: Error) => void) | null>(null);
  const sendQueueRef = useRef<Record<string, unknown>[]>([]);

  const flushQueue = useCallback(() => {
    const q = sendQueueRef.current;
    sendQueueRef.current = [];
    for (const msg of q) {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(msg));
      }
    }
  }, []);

  const sendMessage = useCallback((msg: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    } else if (wsRef.current?.readyState === WebSocket.CONNECTING) {
      sendQueueRef.current.push(msg);
    }
  }, []);

  const connect = useCallback(() => {
    if (!mountedRef.current) return;
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onclose = null;
      wsRef.current.onerror = null;
      wsRef.current.onmessage = null;
      try {
        wsRef.current.close();
      } catch {
        /* ignore */
      }
      wsRef.current = null;
    }

    try {
      const socket = new WebSocket(wsUrl());
      wsRef.current = socket;

      socket.onopen = () => {
        const token = currentWsToken();
        if (token) {
          socket.send(JSON.stringify({ type: "auth", token }));
        }
        flushQueue();
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const type = data.type;

          if (type === "ack") {
            const jid = data.job_id ?? jobIdRef.current;
            jobIdRef.current = jid;
            setState((prev) => ({
              ...prev,
              generating: true,
              progress: 0,
              jobId: data.job_id ?? prev.jobId,
            }));
          } else if (type === "progress") {
            setState((prev) => ({
              ...prev,
              progress: data.progress ?? prev.progress,
            }));
          } else if (type === "complete") {
            jobIdRef.current = null;
            setState((prev) => ({
              ...prev,
              generating: false,
              progress: 100,
              jobId: null,
            }));
            if (data.image && pendingResolve.current) {
              const resolve = pendingResolve.current;
              pendingResolve.current = null;
              pendingReject.current = null;
              resolve(data.image);
            }
          } else if (type === "cancelled") {
            jobIdRef.current = null;
            setState((prev) => ({
              ...prev,
              generating: false,
              progress: 0,
              jobId: null,
            }));
            if (pendingReject.current) {
              const reject = pendingReject.current;
              pendingResolve.current = null;
              pendingReject.current = null;
              reject(new Error("Cancelled"));
            }
          } else if (type === "error") {
            jobIdRef.current = null;
            setState((prev) => ({
              ...prev,
              generating: false,
              progress: 0,
              jobId: null,
            }));
            if (pendingReject.current) {
              const reject = pendingReject.current;
              pendingResolve.current = null;
              pendingReject.current = null;
              reject(new Error(data.error || "Unknown"));
            }
          }
        } catch {
          // ignore malformed
        }
      };

      socket.onclose = (event) => {
        if (wsRef.current === socket) {
          wsRef.current = null;
        }
        jobIdRef.current = null;
        setState({
          generating: false,
          progress: 0,
          jobId: null,
        });
        if (pendingReject.current) {
          const reject = pendingReject.current;
          pendingResolve.current = null;
          pendingReject.current = null;
          reject(new Error("WebSocket disconnected"));
        }
        if (mountedRef.current && !event.wasClean) {
          reconnectTimerRef.current = setTimeout(connect, 5000);
        }
      };

      socket.onerror = () => {
        socket.close();
      };
    } catch {
      if (mountedRef.current) {
        reconnectTimerRef.current = setTimeout(connect, 5000);
      }
    }
  }, [flushQueue]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      pendingResolve.current = null;
      pendingReject.current = null;
      if (wsRef.current) {
        wsRef.current.onopen = null;
        wsRef.current.onclose = null;
        wsRef.current.onerror = null;
        wsRef.current.onmessage = null;
        wsRef.current.close();
        wsRef.current = null;
      }
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };
  }, []);

  const generate = useCallback(
    (params: ArtGenerateParams): Promise<string> => {
      if (pendingReject.current) {
        const prevReject = pendingReject.current;
        pendingResolve.current = null;
        pendingReject.current = null;
        prevReject(new Error("Superseded by a new generation request"));
      }
      // Lazily connect if not already connected
      connect();
      return new Promise((resolve, reject) => {
        const ready =
          wsRef.current?.readyState === WebSocket.OPEN ||
          wsRef.current?.readyState === WebSocket.CONNECTING;
        if (!ready) {
          reject(new Error("WebSocket connection failed"));
          return;
        }
        pendingResolve.current = resolve;
        pendingReject.current = reject;
        sendMessage({
          type: "generate",
          prompt: params.prompt,
          negative_prompt: params.negativePrompt,
          seed: params.seed,
          model: params.artModel,
          version: params.artVersion,
          scheduler: params.scheduler,
          width: params.width,
          height: params.height,
          ...(params.steps !== undefined ? { steps: params.steps } : {}),
          ...(params.cfgScale !== undefined
            ? { cfg_scale: params.cfgScale }
            : {}),
          ...(params.numImages !== undefined
            ? { num_images: params.numImages }
            : {}),
          // img2img / inpaint conditioning. Omitted keys default to txt2img
          // behaviour on the daemon side.
          ...(params.pipeline ? { pipeline: params.pipeline } : {}),
          ...(params.imageB64 ? { image_b64: params.imageB64 } : {}),
          ...(params.maskB64 ? { mask_b64: params.maskB64 } : {}),
          ...(params.strength !== undefined
            ? { strength: params.strength }
            : {}),
        });
      });
    },
    [sendMessage, connect],
  );

  const cancel = useCallback(() => {
    const jid = jobIdRef.current ?? state.jobId;
    if (jid) {
      // Reuse active socket via connect()'s open/connecting guard
      connect();
      sendMessage({ type: "cancel", job_id: jid });
    }
    jobIdRef.current = null;
    if (pendingReject.current) {
      const reject = pendingReject.current;
      pendingResolve.current = null;
      pendingReject.current = null;
      reject(new Error("Cancelled"));
    }
    setState((prev) => ({
      ...prev,
      generating: false,
      progress: 0,
      jobId: null,
    }));
  }, [sendMessage, connect, state.jobId]);

  const unload = useCallback(
    (modelId: string) => {
      // Reuse active socket via connect()'s open/connecting guard
      connect();
      sendMessage({ type: "unload", model_id: modelId });
    },
    [sendMessage, connect],
  );

  return {
    ...state,
    generate,
    cancel,
    unload,
  };
}
