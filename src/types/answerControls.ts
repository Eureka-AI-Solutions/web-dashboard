export const DEFAULT_RETRIEVAL_FOCUS = "auto";
export const DEFAULT_ANSWER_STYLE = "standard";

export interface AnswerControlOption {
  value: string;
  label: string;
  bestFor: string;
}

export interface AnswerControls {
  retrievalFocus: AnswerControlOption[];
  answerStyle: AnswerControlOption[];
}

export interface AnswerControlsSelection {
  retrievalFocus: string;
  answerStyle: string;
}

// used when /chat/answer-controls is unreachable, keep in sync with the api
export const BUNDLED_ANSWER_CONTROLS: AnswerControls = {
  retrievalFocus: [
    {
      value: "auto",
      label: "Auto",
      bestFor: "Let the system pick based on your question.",
    },
    {
      value: "pinpoint",
      label: "Pinpoint a fact",
      bestFor:
        "One specific definition, date, number, or name from a document.",
    },
    {
      value: "conceptual",
      label: "Explain a concept",
      bestFor: "How or why something works — ideas spread across sections.",
    },
    {
      value: "compare",
      label: "Compare & connect",
      bestFor: "Weighing two topics, or combining facts across documents.",
    },
    {
      value: "summary",
      label: "Whole document",
      bestFor: "What a document is about overall — its purpose, main points.",
    },
    {
      value: "web",
      label: "Search the web",
      bestFor: "Something outside your uploaded material.",
    },
  ],
  answerStyle: [
    { value: "standard", label: "Standard", bestFor: "A direct, grounded answer." },
    {
      value: "socratic",
      label: "Socratic",
      bestFor:
        "Guides you with questions instead of giving the answer outright.",
    },
    { value: "brief", label: "Brief", bestFor: "Just the answer, no elaboration." },
    {
      value: "deep",
      label: "Walk me through it",
      bestFor: "Step by step, with terms defined and an example.",
    },
    {
      value: "exam",
      label: "Exam prep",
      bestFor: "The answer, then a few self-check questions to test yourself.",
    },
  ],
};

export const isDefaultSelection = (s: AnswerControlsSelection): boolean =>
  s.retrievalFocus === DEFAULT_RETRIEVAL_FOCUS &&
  s.answerStyle === DEFAULT_ANSWER_STYLE;
