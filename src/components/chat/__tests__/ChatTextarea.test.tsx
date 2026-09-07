import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { ChatTextarea } from "../ChatTextarea";


const baseProps = {
  input: "",
  inputRef: createRef<HTMLTextAreaElement>() as never,
  setInput: vi.fn(),
  handleSend: vi.fn(),
  isStreaming: false,
};

describe("ChatTextarea Socratic toggle", () => {
  it("is not rendered without an onToggleSocratic handler", () => {
    render(<ChatTextarea {...baseProps} />);
    expect(screen.queryByRole("button", { name: /socratic/i })).toBeNull();
  });

  it("reflects the off state via aria-pressed", () => {
    render(
      <ChatTextarea {...baseProps} socraticMode={false} onToggleSocratic={vi.fn()} />,
    );
    expect(
      screen.getByRole("button", { name: /socratic/i }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("reflects the on state via aria-pressed", () => {
    render(
      <ChatTextarea {...baseProps} socraticMode onToggleSocratic={vi.fn()} />,
    );
    expect(
      screen.getByRole("button", { name: /socratic/i }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("requests the negation of the current mode on click", async () => {
    const onToggleSocratic = vi.fn();
    render(
      <ChatTextarea {...baseProps} socraticMode onToggleSocratic={onToggleSocratic} />,
    );

    await userEvent.click(screen.getByRole("button", { name: /socratic/i }));

    expect(onToggleSocratic).toHaveBeenCalledWith(false);
  });
});
