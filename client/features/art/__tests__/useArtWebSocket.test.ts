import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("virtual:extensions", () => ({
  getRequestHeaders: () => ({ Authorization: "Bearer secret-jwt-token" }),
}));

vi.mock("@/api/client-base", () => ({
  wsHost: () => "localhost:8188",
}));

import { useArtWebSocket } from "../useArtWebSocket";

class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  static instances: MockWebSocket[] = [];

  url: string;
  readyState = MockWebSocket.CONNECTING;
  sent: string[] = [];
  onopen: ((ev: Event) => void) | null = null;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onclose: ((ev: CloseEvent) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }

  send(data: string) {
    this.sent.push(data);
  }

  close() {
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.({ wasClean: true } as CloseEvent);
  }

  triggerOpen() {
    this.readyState = MockWebSocket.OPEN;
    this.onopen?.(new Event("open"));
  }

  triggerMessage(payload: unknown) {
    this.onmessage?.({ data: JSON.stringify(payload) } as MessageEvent);
  }

  triggerError() {
    this.onerror?.(new Event("error"));
  }
}

describe("useArtWebSocket", () => {
  const OriginalWebSocket = globalThis.WebSocket;

  beforeEach(() => {
    MockWebSocket.instances = [];
    (globalThis as unknown as { WebSocket: typeof WebSocket }).WebSocket =
      MockWebSocket as unknown as typeof WebSocket;
  });

  afterEach(() => {
    (globalThis as unknown as { WebSocket: typeof WebSocket }).WebSocket =
      OriginalWebSocket;
  });

  it("authenticates via first-frame JSON auth and never puts token in URL", async () => {
    const { result } = renderHook(() => useArtWebSocket());

    let promise!: Promise<string>;
    act(() => {
      promise = result.current.generate({ prompt: "a cat" });
    });

    expect(MockWebSocket.instances).toHaveLength(1);
    const ws = MockWebSocket.instances[0];
    expect(ws.url).toBe("ws://localhost:8188/api/v1/art/ws");
    expect(ws.url).not.toContain("token=");

    act(() => {
      ws.triggerOpen();
    });

    expect(ws.sent.map((m) => JSON.parse(m))).toEqual([
      { type: "auth", token: "secret-jwt-token" },
      expect.objectContaining({ type: "generate", prompt: "a cat" }),
    ]);

    act(() => {
      ws.triggerMessage({ type: "complete", image: "rawb64" });
    });

    await expect(promise).resolves.toBe("rawb64");
  });

  it("reuses a single open socket across generate() and cancel()", async () => {
    const { result } = renderHook(() => useArtWebSocket());

    let promise!: Promise<string>;
    act(() => {
      promise = result.current.generate({ prompt: "mountain" });
    });

    const ws = MockWebSocket.instances[0];
    act(() => {
      ws.triggerOpen();
      ws.triggerMessage({ type: "ack", job_id: "job-123" });
    });

    expect(result.current.generating).toBe(true);
    expect(result.current.jobId).toBe("job-123");

    act(() => {
      result.current.cancel();
    });

    expect(MockWebSocket.instances).toHaveLength(1);
    expect(ws.sent.map((m) => JSON.parse(m))).toContainEqual({
      type: "cancel",
      job_id: "job-123",
    });
    expect(result.current.generating).toBe(false);
    expect(result.current.jobId).toBeNull();
    await expect(promise).rejects.toThrow("Cancelled");
  });

  it("rejects active generate() promise and resets state on socket error/close", async () => {
    const { result } = renderHook(() => useArtWebSocket());

    let promise!: Promise<string>;
    act(() => {
      promise = result.current.generate({ prompt: "ocean" });
    });

    const ws = MockWebSocket.instances[0];
    act(() => {
      ws.triggerOpen();
      ws.triggerMessage({ type: "ack", job_id: "job-456" });
    });
    expect(result.current.generating).toBe(true);

    act(() => {
      ws.triggerError();
    });

    await expect(promise).rejects.toThrow("WebSocket disconnected");
    expect(result.current.generating).toBe(false);
    expect(result.current.progress).toBe(0);
    expect(result.current.jobId).toBeNull();
  });

  it("rejects superseded promise if generate() is called concurrently", async () => {
    const { result } = renderHook(() => useArtWebSocket());

    let firstPromise!: Promise<string>;
    let secondPromise!: Promise<string>;

    act(() => {
      firstPromise = result.current.generate({ prompt: "first" });
    });
    act(() => {
      secondPromise = result.current.generate({ prompt: "second" });
    });

    await expect(firstPromise).rejects.toThrow(
      "Superseded by a new generation request",
    );

    const ws = MockWebSocket.instances[0];
    act(() => {
      ws.triggerOpen();
      ws.triggerMessage({ type: "complete", image: "second-img" });
    });

    await expect(secondPromise).resolves.toBe("second-img");
  });
});
