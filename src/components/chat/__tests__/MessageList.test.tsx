import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MessageList } from "../MessageList";
import { BUNDLED_ANSWER_CONTROLS } from "../../../types/answerControls";
import type { Message } from "../../../types/message";

vi.mock("../../../hooks/useAnswerControls.ts", () => ({
  useAnswerControls: () => BUNDLED_ANSWER_CONTROLS,
}));

const assistant = (over: Partial<Message> = {}): Message => ({
  id: "m1",
  sessionId: "s1",
  sender: "assistant",
  content: "The answer.",
  retrievalFocus: "auto",
  answerStyle: "standard",
  ...over,
});

describe("MessageList answer-control badges", () => {
  it("badges an assistant message with a non-default retrieval focus", () => {
    render(<MessageList messages={[assistant({ retrievalFocus: "pinpoint" })]} />);
    expect(screen.getByText("Pinpoint a fact")).toBeInTheDocument();
  });

  it("badges a non-default answer style with the Socratic look", () => {
    render(<MessageList messages={[assistant({ answerStyle: "socratic" })]} />);
    expect(screen.getByText("Socratic")).toBeInTheDocument();
  });

  it("shows no badge for a default assistant message", () => {
    render(<MessageList messages={[assistant()]} />);
    expect(screen.queryByText("Pinpoint a fact")).toBeNull();
    expect(screen.queryByText("Socratic")).toBeNull();
    expect(screen.queryByText("Standard")).toBeNull();
    expect(screen.queryByText("Auto")).toBeNull();
  });

  it("does not badge historical messages from a current-session value", () => {
    // switching the live session control must not badge older messages
    render(
      <MessageList
        messages={[assistant({ id: "a" }), assistant({ id: "b" })]}
      />,
    );
    expect(screen.queryByText("Socratic")).toBeNull();
  });
});
