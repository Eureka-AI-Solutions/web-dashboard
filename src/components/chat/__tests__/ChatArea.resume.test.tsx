import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import ChatArea from "../ChatArea";
import { useAuth } from "../../../store/auth";
import { useChatSession } from "../../../store/chatSession";
import { BUNDLED_ANSWER_CONTROLS } from "../../../types/answerControls";

const { get, post, navigate } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("../../../api/api.ts", () => ({
  api: {
    get,
    post,
    delete: vi.fn(),
    patch: vi.fn(),
    defaults: { baseURL: "" },
  },
}));
vi.mock("../../../api/answerControls.ts", () => ({
  fetchAnswerControls: () => Promise.resolve(BUNDLED_ANSWER_CONTROLS),
  __resetAnswerControlsCache: () => {},
}));
vi.mock("react-router-dom", () => ({
  useNavigate: () => navigate,
  useParams: () => ({ chatId: "s1" }),
}));
vi.mock("../../../hooks/useMobile.ts", () => ({ default: () => false }));
vi.mock("../Sidebar.tsx", () => ({ Sidebar: () => null }));
vi.mock("../MobileSidebar.tsx", () => ({ MobileSidebar: () => null }));
vi.mock("../DocumentPreviewPanel.tsx", () => ({
  DocumentPreviewPanel: () => null,
}));
vi.mock("../../MobileTopNavbar.tsx", () => ({ MobileTopNavbar: () => null }));
vi.mock("../../shared/LoadingFallback.tsx", () => ({
  LoadingFallback: () => null,
}));

const streams: FakeEventSource[] = [];
class FakeEventSource {
  listeners: Record<string, ((e: { data: string }) => void)[]> = {};
  url: string;
  constructor(url: string) {
    this.url = url;
    streams.push(this);
  }
  addEventListener(name: string, fn: (e: { data: string }) => void) {
    (this.listeners[name] ||= []).push(fn);
  }
  removeEventListener() {}
  close() {}
  emit(name: string, data = "") {
    this.listeners[name]?.forEach((fn) => fn({ data }));
  }
}
vi.stubGlobal("EventSource", FakeEventSource);

const session = {
  id: "s1",
  userId: "u1",
  title: "T",
  createdAt: "",
  updatedAt: "",
};

beforeEach(() => {
  streams.length = 0;
  useChatSession.setState({
    activeChatSession: null,
    chatSessionHistory: [],
    sessionDocumentIds: [],
  });
  useAuth.setState({ accessToken: "tok", user: { id: "u1" } as never });
  post.mockResolvedValue({ status: 201, data: {} });
});

const mockGet = (pendingId: string) =>
  get.mockImplementation((url: string) => {
    if (url === "/v1/chat/s1")
      return Promise.resolve({ status: 200, data: session });
    if (url === "/v1/chat/s1/messages")
      return Promise.resolve({
        status: 200,
        data: [
          {
            id: "u-1",
            sessionId: "s1",
            sender: "user",
            content: "29 questions",
            createdAt: "",
          },
        ],
      });
    if (url === "/v1/chat/s1/pending")
      return Promise.resolve({ status: 200, data: { messageId: pendingId } });
    return Promise.resolve({ status: 200, data: [] });
  });

describe("ChatArea resumes an in-flight answer after reload", () => {
  it("reopens the stream and shows replayed steps", async () => {
    mockGet("m9");
    render(<ChatArea />);
    const stream = await waitFor(() => {
      const s = streams.find((x) => x.url.includes("message_id=m9"));
      if (!s) throw new Error("no stream yet");
      return s;
    });
    act(() => stream.emit("step", "Answering 29 questions"));
    act(() => stream.emit("step", "Answered 12 of 29"));
    const list = await screen.findByTestId("pipeline-steps");
    expect(list).toHaveTextContent("Answered 12 of 29");
  });

  it("shows replayed steps without a clock and times the live ones", async () => {
    mockGet("m9");
    render(<ChatArea />);
    const stream = await waitFor(() => {
      const s = streams.find((x) => x.url.includes("message_id=m9"));
      if (!s) throw new Error("no stream yet");
      return s;
    });
    act(() => stream.emit("connected", "m9"));
    act(() => stream.emit("step", "Answering 29 questions"));
    act(() => stream.emit("step", "Answered 4 of 29"));
    act(() => stream.emit("replayed"));
    act(() => stream.emit("step", "Answered 5 of 29"));
    const list = await screen.findByTestId("pipeline-steps");
    const items = list.querySelectorAll("li");
    expect(items).toHaveLength(3);
    expect(items[0]).not.toHaveTextContent("ms");
    expect(items[1]).not.toHaveTextContent("ms");
    expect(items[2]).toHaveTextContent(/ms|s/);
  });

  it("does nothing when no answer is pending", async () => {
    mockGet("");
    render(<ChatArea />);
    await waitFor(() =>
      expect(get).toHaveBeenCalledWith("/v1/chat/s1/pending"),
    );
    expect(streams.filter((s) => s.url.includes("message_id="))).toHaveLength(
      0,
    );
  });
});
