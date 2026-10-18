import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AdvancedRetrieval } from "../AdvancedRetrieval";
import { updateRetrievalSettings } from "../../../types/answerControls";

const open = async () =>
  userEvent.click(screen.getByRole("button", { name: /advanced retrieval/i }));

describe("updateRetrievalSettings", () => {
  it("removes fields set back to default", () => {
    expect(
      updateRetrievalSettings(
        { rerank: false, temperature: 0.5 },
        { rerank: true, temperature: undefined },
      ),
    ).toEqual({});
  });

  it("lowers topN when candidates drops below it", () => {
    expect(updateRetrievalSettings({ topN: 10 }, { candidates: 8 })).toEqual({
      candidates: 8,
      topN: 8,
    });
  });
});

describe("AdvancedRetrieval", () => {
  it("shows Default for untouched sliders and reports a moved candidates slider", async () => {
    const onChange = vi.fn();
    render(<AdvancedRetrieval onChange={onChange} />);
    await open();

    expect(screen.getAllByText("Default")).toHaveLength(3);
    fireEvent.change(screen.getByLabelText("Candidates to search"), {
      target: { value: "80" },
    });
    expect(onChange).toHaveBeenCalledWith({ candidates: 80 });
  });

  it("caps the passages slider at candidates and words it as up to N", async () => {
    render(
      <AdvancedRetrieval
        value={{ candidates: 8, topN: 5 }}
        onChange={vi.fn()}
      />,
    );
    await open();

    expect(screen.getByText("up to 5")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Passages given to the model"),
    ).toHaveAttribute("max", "8");
  });

  it("warns when the relevance check is off and sends false for it", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<AdvancedRetrieval onChange={onChange} />);
    await open();

    expect(screen.queryByText(/weak passages/i)).toBeNull();
    await userEvent.click(
      screen.getByRole("switch", { name: /check relevance/i }),
    );
    expect(onChange).toHaveBeenCalledWith({ relevanceCheck: false });

    rerender(
      <AdvancedRetrieval
        value={{ relevanceCheck: false }}
        onChange={onChange}
      />,
    );
    expect(screen.getByText(/weak passages/i)).toBeInTheDocument();
  });

  it("clears a slider with Use default and everything with Reset", async () => {
    const onChange = vi.fn();
    render(
      <AdvancedRetrieval
        value={{ temperature: 0.7, rerank: false }}
        onChange={onChange}
      />,
    );
    await open();

    await userEvent.click(
      screen.getByRole("button", { name: /use default for creativity/i }),
    );
    expect(onChange).toHaveBeenLastCalledWith({ rerank: false });

    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onChange).toHaveBeenLastCalledWith({});
  });
});

describe("AdvancedRetrieval model picker", () => {
  it("is hidden without models and pins a chosen model", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <AdvancedRetrieval value={{}} onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Advanced retrieval" }));
    expect(screen.queryByLabelText("Answer model")).toBeNull();

    rerender(
      <AdvancedRetrieval
        value={{}}
        onChange={onChange}
        models={[{ value: "openai/gpt-5", label: "openai/gpt-5" }]}
      />,
    );
    fireEvent.change(screen.getByLabelText("Answer model"), {
      target: { value: "openai/gpt-5" },
    });
    expect(onChange).toHaveBeenCalledWith({ generationModel: "openai/gpt-5" });
  });
});
