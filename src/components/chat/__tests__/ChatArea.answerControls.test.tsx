import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ChatArea from "../ChatArea";
import { useAuth } from "../../../store/auth";
import { useChatSession } from "../../../store/chatSession";
import { BUNDLED_ANSWER_CONTROLS } from "../../../types/answerControls";
import { ANSWER_CONTROLS_DEFAULT_KEY } from "../../../utils/contants";

const { get, post, del, patch, navigate } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  del: vi.fn(),
  patch: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("../../../api/api.ts", () => ({
  api: {
    get,
    post,
    delete: del,
    patch,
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

class FakeEventSource {
  addEventListener() {}
  removeEventListener() {}
  close() {}
}
vi.stubGlobal("EventSource", FakeEventSource);

const resetChatStore = () =>
  useChatSession.setState({
    activeChatSession: null,
    activeDocumentInPreview: null,
    previewHighlight: null,
    chatSessionHistory: [],
    sessionDocumentIds: [],
    documentsVersion: 0,
  });

beforeEach(() => {
  localStorage.clear();
  get.mockReset();
  post.mockReset();
  del.mockReset();
  patch.mockReset();
  navigate.mockReset();
  resetChatStore();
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

const send = async (text: string) => {
  await userEvent.type(screen.getByTestId("chat-input"), text);
  await userEvent.click(screen.getByTestId("chat-send"));
};

const lastMessageBody = () =>
  post.mock.calls.find((c) => c[0] === "/v1/chat/message")?.[1];

describe("ChatArea answer controls", () => {
  it("sends auto / standard by default on POST /v1/chat/message", async () => {
    render(<ChatArea />);
    await send("hello");

    await waitFor(() =>
      expect(
        post.mock.calls.some((c) => c[0] === "/v1/chat/message"),
      ).toBe(true),
    );
    expect(lastMessageBody()).toMatchObject({
      retrievalFocus: "auto",
      answerStyle: "standard",
    });
    expect(lastMessageBody()).not.toHaveProperty("retrievalSettings");
  });

  it("sends only the retrieval settings moved off Default", async () => {
    localStorage.setItem(
      ANSWER_CONTROLS_DEFAULT_KEY,
      JSON.stringify({
        retrievalFocus: "auto",
        answerStyle: "standard",
        retrievalSettings: { candidates: 60, relevanceCheck: false },
      }),
    );
    render(<ChatArea />);
    await send("hello");

    await waitFor(() => expect(lastMessageBody()).toBeDefined());
    expect(lastMessageBody().retrievalSettings).toEqual({
      candidates: 60,
      relevanceCheck: false,
    });
  });

  it("sends a non-default selection and persists it to localStorage", async () => {
    render(<ChatArea />);

    await userEvent.click(
      screen.getByRole("button", { name: /retrieval focus/i }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: /Pinpoint a fact/i }),
    );
    await send("what is x");

    await waitFor(() =>
      expect(lastMessageBody()).toMatchObject({
        retrievalFocus: "pinpoint",
        answerStyle: "standard",
      }),
    );
    expect(
      JSON.parse(localStorage.getItem(ANSWER_CONTROLS_DEFAULT_KEY) as string),
    ).toEqual({ retrievalFocus: "pinpoint", answerStyle: "standard" });
  });

  it("shows the retrieval strategy under each focus option", async () => {
    render(<ChatArea />);

    await userEvent.click(
      screen.getByRole("button", { name: /retrieval focus/i }),
    );
    expect(
      await screen.findByText("Hybrid search (BM25 + vectors)"),
    ).toBeInTheDocument();
  });

  it("rehydrates the last selection from localStorage", async () => {
    localStorage.setItem(
      ANSWER_CONTROLS_DEFAULT_KEY,
      JSON.stringify({ retrievalFocus: "auto", answerStyle: "brief" }),
    );
    render(<ChatArea />);

    expect(await screen.findByText("Brief")).toBeInTheDocument();

    await send("hi");
    await waitFor(() =>
      expect(lastMessageBody()).toMatchObject({ answerStyle: "brief" }),
    );
  });

  it("persists a moved advanced setting and sends it", async () => {
    render(<ChatArea />);

    await userEvent.click(
      screen.getByRole("button", { name: /advanced retrieval/i }),
    );
    await userEvent.click(
      await screen.findByRole("switch", { name: /re-rank/i }),
    );
    await send("q");

    await waitFor(() => expect(lastMessageBody()).toBeDefined());
    expect(lastMessageBody().retrievalSettings).toEqual({ rerank: false });
    expect(
      JSON.parse(localStorage.getItem(ANSWER_CONTROLS_DEFAULT_KEY) as string)
        .retrievalSettings,
    ).toEqual({ rerank: false });
  });
});
