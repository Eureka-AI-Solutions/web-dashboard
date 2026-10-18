import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
  useParams: () => ({}),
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

beforeEach(() => {
  streams.length = 0;
  localStorage.clear();
  useChatSession.setState({
    activeChatSession: null,
    chatSessionHistory: [],
    sessionDocumentIds: [],
  });
  useAuth.setState({ accessToken: "tok", user: { id: "u1" } as never });
  get.mockResolvedValue({ status: 200, data: [] });
  post.mockResolvedValue({
    status: 201,
    data: {
      session: {
        id: "s1",
        userId: "u1",
        title: "T",
        createdAt: "",
        updatedAt: "",
      },
      message: { id: "m1" },
    },
  });
});

describe("ChatArea live stepper", () => {
  it("keeps every step event, ticks earlier ones, and clears on the first token", async () => {
    render(<ChatArea />);
    await userEvent.type(screen.getByTestId("chat-input"), "hi");
    await userEvent.click(screen.getByTestId("chat-send"));

    const stream = await waitFor(() => {
      const s = streams.find((x) => x.url.includes("message_id=m1"));
      if (!s) throw new Error("no stream yet");
      return s;
    });

    act(() => stream.emit("step", "Understanding your question"));
    act(() => stream.emit("step", "Searching your documents"));

    const list = await screen.findByTestId("pipeline-steps");
    expect(list).toHaveTextContent("Understanding your question");
    expect(list).toHaveTextContent("Searching your documents");
    expect(screen.getAllByLabelText("done")).toHaveLength(1);

    act(() => stream.emit("message", JSON.stringify("Hello")));
    await waitFor(() =>
      expect(screen.queryByTestId("pipeline-steps")).toBeNull(),
    );
  });
});
