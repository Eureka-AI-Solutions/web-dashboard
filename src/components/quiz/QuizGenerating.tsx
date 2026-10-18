import QuizGeneratingAnimation from "./animations/QuizGeneratingAnimation.tsx";

export const QuizGenerating = ({ title }: { title?: string }) => (
  <div
    data-testid="quiz-generating"
    className="flex flex-col items-center justify-center h-full gap-4 px-6 text-center"
  >
    <div className="w-full max-w-xs">
      <QuizGeneratingAnimation />
    </div>
    <div className="text-[var(--color-text)] font-semibold">
      Generating {title ? `"${title}"` : "your quiz"}...
    </div>
    <div className="text-sm text-[var(--color-text-secondary)] max-w-sm">
      We're reading across your documents and writing questions. This usually
      takes under a minute - the page updates automatically.
    </div>
  </div>
);
