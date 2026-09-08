import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { ChatTextarea } from "../ChatTextarea";
import { BUNDLED_ANSWER_CONTROLS } from "../../../types/answerControls";

vi.mock("../../../api/answerControls.ts", () => ({
  fetchAnswerControls: () => Promise.resolve(BUNDLED_ANSWER_CONTROLS),
  __resetAnswerControlsCache: () => {},
}));

const baseProps = {
  input: "",
  inputRef: createRef<HTMLTextAreaElement>() as never,
  setInput: vi.fn(),
  handleSend: vi.fn(),
  isStreaming: false,
};

const defaults = { retrievalFocus: "auto", answerStyle: "standard" };

describe("ChatTextarea answer controls", () => {
  it("renders neither control without an onAnswerControlsChange handler", () => {
    render(<ChatTextarea {...baseProps} />);
    expect(
      screen.queryByRole("button", { name: /retrieval focus/i }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: /answer style/i })).toBeNull();
  });

  it("renders both control triggers when wired", () => {
    render(
      <ChatTextarea
        {...baseProps}
        answerControls={defaults}
        onAnswerControlsChange={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: /retrieval focus/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /answer style/i }),
    ).toBeInTheDocument();
  });

  it("shows the current selection label on each trigger", () => {
    render(
      <ChatTextarea
        {...baseProps}
        answerControls={{ retrievalFocus: "pinpoint", answerStyle: "standard" }}
        onAnswerControlsChange={vi.fn()}
      />,
    );
    expect(
      within(screen.getByRole("button", { name: /retrieval focus/i })).getByText(
        "Pinpoint a fact",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("button", { name: /answer style/i })).getByText(
        "Standard",
      ),
    ).toBeInTheDocument();
  });

  it("reports the new answer style when an option is picked", async () => {
    const onAnswerControlsChange = vi.fn();
    render(
      <ChatTextarea
        {...baseProps}
        answerControls={defaults}
        onAnswerControlsChange={onAnswerControlsChange}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: /answer style/i }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: /Brief/i }),
    );

    expect(onAnswerControlsChange).toHaveBeenCalledWith({
      retrievalFocus: "auto",
      answerStyle: "brief",
    });
  });
});
