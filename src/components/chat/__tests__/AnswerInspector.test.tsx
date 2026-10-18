import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MessageList } from "../MessageList";
import { BUNDLED_ANSWER_CONTROLS } from "../../../types/answerControls";
import type { AnswerTrace, Message } from "../../../types/message";

vi.mock("../../../hooks/useAnswerControls.ts", () => ({
  useAnswerControls: () => BUNDLED_ANSWER_CONTROLS,
}));

const full: AnswerTrace = {
  v: 1,
  route: "factual",
  strategy_pinned_by: "",
  settings: {
    retrieval_focus: "exact",
    answer_style: "brief",
    candidates: 30,
    top_n: 6,
    rerank: true,
    relevance_check: true,
    temperature: null,
  },
  steps: [
    {
      strategy: "hybrid_search",
      candidates: 30,
      kept: 3,
      crag: { verdict: "incorrect", confidence: 0.8 },
      ms: 900,
    },
    {
      strategy: "raptor_search",
      candidates: 24,
      kept: 5,
      crag: { verdict: "correct", confidence: 0.9 },
      ms: 1200,
    },
  ],
  abstained: false,
  meter: {
    ttft_ms: 3100,
    total_ms: 6900,
    stages_ms: {
      route: 420,
      retrieve: 1400,
      rerank: 600,
      grade: 1800,
      generate: 2100,
    },
    calls: [
      {
        preset: "generation",
        model: "m/gen",
        input_tokens: 2641,
        output_tokens: 77,
      },
      { preset: "fast", model: "m/fast", input_tokens: 300, output_tokens: 20 },
    ],
    cost_usd: 0.0016,
  },
  models: { fast: "m/fast", generation: "m/gen" },
};

const assistant = (trace?: AnswerTrace): Message => ({
  id: "a1",
  sessionId: "s1",
  sender: "assistant",
  content: "The answer.",
  trace,
});

const open = () =>
  userEvent.click(
    screen.getByRole("button", { name: /how this answer was made/i }),
  );

describe("AnswerInspector", () => {
  it.each([undefined, {}])("is absent for trace %j", (trace) => {
    render(<MessageList messages={[assistant(trace as AnswerTrace)]} />);
    expect(screen.queryByTestId("answer-inspector")).toBeNull();
  });

  it("is collapsed with a summary header until opened", async () => {
    render(<MessageList messages={[assistant(full)]} />);
    const toggle = screen.getByRole("button", {
      name: /how this answer was made/i,
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent(
      "factual > hybrid_search > raptor_search, 6.9 s, $0.0016",
    );
    expect(screen.queryByText("Decision path")).toBeNull();

    await open();
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Decision path")).toBeInTheDocument();
  });

  it("shows tiles, timeline with first-token marker and the decision path", async () => {
    render(<MessageList messages={[assistant(full)]} />);
    await open();

    expect(screen.getByText("Relevance verdict")).toBeInTheDocument();
    expect(screen.getByText("3.1 s", { selector: "div" })).toBeInTheDocument();
    expect(
      screen.getByText("$0.0016", { selector: "div" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Exact terms \+ meaning, Brief, 30 candidates, up to 6 passages/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByTestId("ttft-marker")).toBeInTheDocument();
    expect(screen.getByTestId("stage-generate")).toBeInTheDocument();

    const chips = screen.getAllByTestId("verdict-chip");
    expect(chips.map((c) => c.textContent)).toEqual([
      "incorrect",
      "correct",
    ]);
    expect(
      screen.getByText(/rejected as off-topic, so the next strategy was tried/),
    ).toBeInTheDocument();
  });

  it("copes with null cost, null crag and no timings", async () => {
    render(
      <MessageList
        messages={[
          assistant({
            v: 1,
            route: "",
            settings: { relevance_check: false },
            steps: [{ strategy: "web_search", kept: 4, crag: null }],
            meter: { cost_usd: null, calls: [] },
          }),
        ]}
      />,
    );
    await open();

    const path = screen.getByText("Decision path").parentElement!
      .nextElementSibling as HTMLElement;
    expect(within(path).getByTestId("verdict-chip")).toHaveTextContent(
      "not checked",
    );
    expect(screen.queryByTestId("ttft-marker")).toBeNull();
    expect(screen.getByText("check was turned off")).toBeInTheDocument();
    expect(screen.queryByText("Where the time went")).toBeNull();
  });
});

describe("AnswerInspector coverage", () => {
  it("flags a document that had no section index", async () => {
    render(
      <MessageList
        messages={[
          assistant({
            ...full,
            steps: [
              {
                strategy: "global_summary",
                kept: 12,
                ms: 100,
                coverage: [
                  { id: "a", name: "A.pdf", overview: true, sections: 3, chunks: 6 },
                  { id: "b", name: "B.pdf", overview: false, sections: 0, chunks: 12 },
                ],
              },
            ],
          }),
        ]}
      />,
    );
    await open();
    expect(screen.getByText(/No section index for B\.pdf/)).toBeInTheDocument();
    expect(screen.queryByText(/No section index for A\.pdf/)).toBeNull();
  });
});

describe("AnswerInspector question list", () => {
  it("renders one row per question with its verdict", async () => {
    render(
      <MessageList
        messages={[
          assistant({
            ...full,
            route: "batch",
            steps: [],
            batch: [
              { question: "What is the owl called?", route: "factual", strategy: "hybrid_search", kept: 10, crag: { verdict: "correct", confidence: 0.9 }, ms: 900 },
              { question: "Who is the brother?", route: "factual", strategy: "hybrid_search", kept: 0, crag: { verdict: "incorrect", confidence: 0.1 }, abstained: true, ms: 1200 },
            ],
          }),
        ]}
      />,
    );
    await open();
    expect(screen.getByText("Questions")).toBeInTheDocument();
    expect(screen.getByText("1/2 relevant")).toBeInTheDocument();
    expect(screen.getByText("1 declined")).toBeInTheDocument();
    expect(screen.getByText("What is the owl called?")).toBeInTheDocument();
    expect(screen.getByText(/No relevant passages were found for this question/)).toBeInTheDocument();
    const chips = screen.getAllByTestId("verdict-chip").map((c) => c.textContent);
    expect(chips).toEqual(["correct", "incorrect"]);
  });
});
