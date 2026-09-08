import { useEffect, useRef } from "react";
import { animate, createTimeline, stagger } from "animejs";

// Quiz animation: a document is scanned and three MCQ cards appear, then the loop restarts.
// viewBox 360x150; doc stack at [24,26 to 108,124]; cards x=150 w=188 h=34 at y=18, 58, 98.

const VIOLET = "rgba(139,92,246,0.9)";
const VIOLET_SOFT = "rgba(139,92,246,0.16)";
const LINE = "var(--color-text-secondary)";

const CARDS = [
  { y: 18, correct: 2 },
  { y: 58, correct: 0 },
  { y: 98, correct: 3 },
];

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const QuizGeneratingAnimation = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const svg = svgRef.current;
    if (!svg) return;

    const doc = svg.querySelectorAll(".qg-doc");
    const docInner = svg.querySelectorAll(".qg-doc-line");
    const scan = svg.querySelectorAll(".qg-scan");
    const arrow = svg.querySelectorAll(".qg-arrow");
    const dot = svg.querySelectorAll(".qg-dot");
    const cards = svg.querySelectorAll(".qg-card");
    const stems = svg.querySelectorAll(".qg-stem");
    const bubbles = svg.querySelectorAll(".qg-bubble");
    const correct = svg.querySelectorAll(".qg-correct");

    animate(doc, { opacity: 0, translateY: 8, duration: 0 });
    animate(docInner, { opacity: 0, duration: 0 });
    animate(scan, { opacity: 0, translateY: 0, duration: 0 });
    animate(arrow, { opacity: 0, strokeDashoffset: 30, duration: 0 });
    animate(dot, { opacity: 0, translateX: 0, duration: 0 });
    animate(cards, { opacity: 0, translateX: 10, duration: 0 });
    animate(stems, { opacity: 0, duration: 0 });
    animate(bubbles, { opacity: 0, scale: 0.4, duration: 0 });
    animate(correct, { opacity: 0, scale: 0.4, duration: 0 });

    const tl = createTimeline({ loop: true, loopDelay: 900 });

    tl.add(
      doc,
      { opacity: [0, 1], translateY: [8, 0], duration: 420, ease: "outExpo" },
      "+=200",
    );
    tl.add(
      docInner,
      { opacity: [0, 0.6], duration: 260, delay: stagger(40) },
      "-=160",
    );
    tl.add(
      scan,
      {
        opacity: [0, 0.9, 0.9, 0],
        translateY: [0, 74],
        duration: 720,
        ease: "inOutSine",
      },
      "+=40",
    );
    tl.add(
      arrow,
      {
        opacity: [0, 1],
        strokeDashoffset: [30, 0],
        duration: 320,
        ease: "outSine",
      },
      "-=220",
    );
    tl.add(
      dot,
      {
        opacity: [0, 1, 0],
        translateX: [0, 34],
        duration: 360,
        ease: "inOutSine",
      },
      "-=300",
    );
    tl.add(
      cards,
      {
        opacity: [0, 1],
        translateX: [10, 0],
        duration: 360,
        ease: "outExpo",
        delay: stagger(180),
      },
      "-=120",
    );
    tl.add(
      stems,
      { opacity: [0, 0.7], duration: 240, delay: stagger(180) },
      "-=520",
    );
    tl.add(
      bubbles,
      {
        opacity: [0, 1],
        scale: [0.4, 1],
        duration: 260,
        ease: "outBack",
        delay: stagger(45),
      },
      "-=460",
    );
    tl.add(
      correct,
      {
        opacity: [0, 1],
        scale: [0.4, 1],
        duration: 320,
        ease: "outBack",
        delay: stagger(180),
      },
      "-=140",
    );

    // Fade the whole scene out together before the loop resets. The arrow,
    // dot and scan bar were never faded, so they used to snap out on restart.
    tl.add(
      [doc, cards, arrow, dot, scan],
      { opacity: 0, duration: 360, ease: "inSine" },
      "+=1100",
    );
    tl.add([stems, bubbles, correct], { opacity: 0, duration: 200 }, "-=320");

    return () => {
      tl.pause();
    };
  }, [reduced]);

  const rest = reduced ? 1 : 0;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 360 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: "100%", maxWidth: 320, display: "block" }}
      aria-hidden="true"
    >
      {/* Document stack (left) */}
      <g className="qg-doc" style={{ opacity: rest }}>
        <rect
          x="32"
          y="32"
          width="76"
          height="88"
          rx="7"
          stroke="var(--color-border)"
          strokeWidth="1.4"
          fill="var(--color-surface-elevated)"
        />
        <rect
          x="24"
          y="26"
          width="76"
          height="88"
          rx="7"
          stroke={VIOLET}
          strokeWidth="1.5"
          fill="var(--color-surface)"
        />
        {[40, 50, 60, 70, 80, 90].map((y, i) => (
          <line
            key={y}
            className="qg-doc-line"
            x1="34"
            y1={y}
            x2={i % 3 === 2 ? 78 : 90}
            y2={y}
            stroke={LINE}
            strokeWidth="1.4"
            strokeLinecap="round"
            style={{ opacity: reduced ? 0.6 : 0 }}
          />
        ))}
        <rect
          className="qg-scan"
          x="24"
          y="28"
          width="76"
          height="2.5"
          rx="1.25"
          fill={VIOLET}
          style={{ opacity: 0 }}
        />
      </g>

      {/* Connector */}
      <line
        className="qg-arrow"
        x1="112"
        y1="75"
        x2="140"
        y2="75"
        stroke={VIOLET}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="30"
        style={{ opacity: rest }}
      />
      <polygon
        className="qg-arrow"
        points="140,71 148,75 140,79"
        fill={VIOLET}
        style={{ opacity: rest }}
      />
      <circle
        className="qg-dot"
        cx="112"
        cy="75"
        r="3"
        fill={VIOLET}
        style={{ opacity: 0 }}
      />

      {/* MCQ cards (right) */}
      {CARDS.map((card) => (
        <g key={card.y}>
          <rect
            className="qg-card"
            x="150"
            y={card.y}
            width="188"
            height="34"
            rx="6"
            stroke="var(--color-border)"
            strokeWidth="1.4"
            fill="var(--color-surface)"
            style={{ opacity: rest }}
          />
          <line
            className="qg-stem"
            x1="160"
            y1={card.y + 11}
            x2="300"
            y2={card.y + 11}
            stroke={LINE}
            strokeWidth="2"
            strokeLinecap="round"
            style={{ opacity: reduced ? 0.7 : 0 }}
          />
          {[0, 1, 2, 3].map((b) =>
            b === card.correct ? (
              <circle
                key={b}
                className="qg-correct"
                cx={162 + b * 20}
                cy={card.y + 24}
                r="4.5"
                fill={VIOLET}
                style={{ opacity: rest }}
              />
            ) : (
              <circle
                key={b}
                className="qg-bubble"
                cx={162 + b * 20}
                cy={card.y + 24}
                r="4.5"
                stroke={LINE}
                strokeWidth="1.4"
                fill={VIOLET_SOFT}
                style={{ opacity: rest }}
              />
            ),
          )}
        </g>
      ))}
    </svg>
  );
};

export default QuizGeneratingAnimation;
