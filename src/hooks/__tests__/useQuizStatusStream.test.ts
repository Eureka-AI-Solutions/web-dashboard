import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useQuizStatusStream } from "../useQuizStatusStream";
import { useAuth } from "../../store/auth";

class FakeEventSource {
  static instances: FakeEventSource[] = [];
  url: string;
  closed = false;
  private listeners: Record<string, ((e: MessageEvent) => void)[]> = {};

  constructor(url: string) {
    this.url = url;
    FakeEventSource.instances.push(this);
  }
  addEventListener(type: string, cb: (e: MessageEvent) => void) {
    (this.listeners[type] ||= []).push(cb);
  }
  close() {
    this.closed = true;
  }
  emit(type: string, data: string) {
    (this.listeners[type] || []).forEach((cb) => cb({ data } as MessageEvent));
  }
}

beforeEach(() => {
  FakeEventSource.instances = [];
  (globalThis as unknown as { EventSource: unknown }).EventSource =
    FakeEventSource;
  useAuth.setState({ accessToken: "tok-123" });
});

afterEach(() => {
  useAuth.setState({ accessToken: null });
});

const last = () => FakeEventSource.instances.at(-1)!;

describe("useQuizStatusStream", () => {
  it("does not open a connection while disabled", () => {
    renderHook(() => useQuizStatusStream("q1", false, vi.fn()));
    expect(FakeEventSource.instances).toHaveLength(0);
  });

  it("does not open a connection without a quiz id", () => {
    renderHook(() => useQuizStatusStream(undefined, true, vi.fn()));
    expect(FakeEventSource.instances).toHaveLength(0);
  });

  it("opens the quiz stream with the auth token once enabled", () => {
    renderHook(() => useQuizStatusStream("q1", true, vi.fn()));
    expect(last().url).toBe(
      "http://localhost:8080/api/v1/quizzes/q1/stream?token=tok-123",
    );
  });

  it("reports ready from a status event payload", () => {
    const onStatus = vi.fn();
    renderHook(() => useQuizStatusStream("q1", true, onStatus));

    last().emit("status", JSON.stringify({ type: "status", content: "ready" }));

    expect(onStatus).toHaveBeenCalledWith("ready");
  });

  it("reports failed", () => {
    const onStatus = vi.fn();
    renderHook(() => useQuizStatusStream("q1", true, onStatus));

    last().emit("status", JSON.stringify({ type: "status", content: "failed" }));

    expect(onStatus).toHaveBeenCalledWith("failed");
  });

  it("ignores payloads that are not a terminal status", () => {
    const onStatus = vi.fn();
    renderHook(() => useQuizStatusStream("q1", true, onStatus));

    last().emit("status", JSON.stringify({ content: "generating" }));
    last().emit("message", "keep-alive");

    expect(onStatus).not.toHaveBeenCalled();
  });

  it("closes the stream on unmount", () => {
    const { unmount } = renderHook(() =>
      useQuizStatusStream("q1", true, vi.fn()),
    );
    const es = last();
    unmount();
    expect(es.closed).toBe(true);
  });
});
