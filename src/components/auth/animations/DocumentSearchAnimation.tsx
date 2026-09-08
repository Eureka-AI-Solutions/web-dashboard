import { useEffect, useRef } from "react";
import { animate, createTimeline, stagger } from "animejs";

// Login animation: query, retrieval, cited answer. viewBox 400x130, stages centred at y=65.
const DocumentSearchAnimation = () => {
  const containerRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = containerRef.current;
    if (!svg) return;

    const queryBox = svg.querySelectorAll(".anim-query");
    const arrow1 = svg.querySelectorAll(".anim-arrow1");
    const dot1 = svg.querySelectorAll(".anim-dot1");
    const docNodes = svg.querySelectorAll(".anim-doc-node");
    const docInner = svg.querySelectorAll(".anim-doc-inner");
    const scan = svg.querySelectorAll(".anim-scan");
    const arrow2 = svg.querySelectorAll(".anim-arrow2");
    const dot2 = svg.querySelectorAll(".anim-dot2");
    const answerBox = svg.querySelectorAll(".anim-answer");
    const citations = svg.querySelectorAll(".anim-cite");

    animate(queryBox, { opacity: 0, translateX: -10, duration: 0 });
    animate(arrow1, { opacity: 0, strokeDashoffset: 32, duration: 0 });
    animate(dot1, { opacity: 0, translateX: 0, duration: 0 });
    animate(docNodes, { opacity: 0, translateY: 8, duration: 0 });
    animate(docInner, { opacity: 0, duration: 0 });
    animate(scan, { opacity: 0, translateY: 0, duration: 0 });
    animate(arrow2, { opacity: 0, strokeDashoffset: 32, duration: 0 });
    animate(dot2, { opacity: 0, translateX: 0, duration: 0 });
    animate(answerBox, { opacity: 0, translateX: 10, duration: 0 });
    animate(citations, { opacity: 0, scale: 0.4, duration: 0 });

    const tl = createTimeline({ loop: true, loopDelay: 1000 });

    // 1. Query box slides in
    tl.add(
      queryBox,
      {
        opacity: [0, 1],
        translateX: [-10, 0],
        duration: 420,
        ease: "outExpo",
      },
      "+=300",
    );

    // 2. Arrow 1 draws
    tl.add(
      arrow1,
      {
        opacity: [0, 1],
        strokeDashoffset: [32, 0],
        duration: 360,
        ease: "outSine",
      },
      "+=60",
    );

    // Dot travels arrow 1
    tl.add(
      dot1,
      {
        opacity: [0, 1, 0],
        translateX: [0, 30],
        duration: 360,
        ease: "inOutSine",
      },
      "-=340",
    );

    // 3. Docs appear with stagger
    tl.add(
      docNodes,
      {
        opacity: [0, 1],
        translateY: [8, 0],
        duration: 340,
        ease: "outExpo",
        delay: stagger(90),
      },
      "-=80",
    );

    tl.add(
      docInner,
      {
        opacity: [0, 0.65],
        duration: 260,
        ease: "outSine",
        delay: stagger(25),
      },
      "-=180",
    );

    // 4. Scan line sweeps
    tl.add(
      scan,
      {
        opacity: [0, 0.9, 0.9, 0],
        translateY: [0, 50],
        duration: 680,
        ease: "inOutSine",
      },
      "+=40",
    );

    // 5. Arrow 2 draws
    tl.add(
      arrow2,
      {
        opacity: [0, 1],
        strokeDashoffset: [32, 0],
        duration: 360,
        ease: "outSine",
      },
      "-=160",
    );

    tl.add(
      dot2,
      {
        opacity: [0, 1, 0],
        translateX: [0, 30],
        duration: 360,
        ease: "inOutSine",
      },
      "-=340",
    );

    // 6. Answer box slides in
    tl.add(
      answerBox,
      {
        opacity: [0, 1],
        translateX: [10, 0],
        duration: 380,
        ease: "outExpo",
      },
      "-=200",
    );

    // 7. Citations pop in
    tl.add(
      citations,
      {
        opacity: [0, 1],
        scale: [0.4, 1],
        duration: 300,
        ease: "outBack",
        delay: stagger(100),
      },
      "+=80",
    );

    // 8. Fade everything out
    tl.add(
      queryBox,
      { opacity: 0, translateX: -6, duration: 320, ease: "inSine" },
      "+=1100",
    );
    tl.add(arrow1, { opacity: 0, duration: 200 }, "-=280");
    tl.add(
      docNodes,
      {
        opacity: 0,
        translateY: -5,
        duration: 280,
        ease: "inSine",
        delay: stagger(50),
      },
      "-=260",
    );
    tl.add(arrow2, { opacity: 0, duration: 200 }, "-=220");
    tl.add(
      answerBox,
      { opacity: 0, translateX: 6, duration: 320, ease: "inSine" },
      "-=280",
    );
    tl.add(citations, { opacity: 0, scale: 0.5, duration: 200 }, "-=300");

    return () => {
      tl.pause();
    };
  }, []);

  // Query [4,20 w90 h90], Retrieval [124,15 w152 h100], Answer [306,20 w90 h90], 30px arrow gaps.

  return (
    <svg
      ref={containerRef}
      viewBox="0 0 400 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: "100%", display: "block" }}
      aria-hidden="true"
    >
      {/* Stage 1: Query */}
      <g className="anim-query" style={{ opacity: 0 }}>
        <rect
          x="4"
          y="20"
          width="90"
          height="90"
          rx="10"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
          fill="rgba(255,255,255,0.05)"
        />

        {/* Section label */}
        <text
          x="49"
          y="36"
          textAnchor="middle"
          fontSize="8"
          fill="rgba(255,255,255,0.38)"
          fontFamily="system-ui,sans-serif"
          letterSpacing="0.5"
        >
          Query
        </text>

        {/* Skeleton message lines */}
        <rect
          x="14"
          y="46"
          width="70"
          height="7"
          rx="3.5"
          fill="rgba(255,255,255,0.2)"
        />
        <rect
          x="14"
          y="58"
          width="58"
          height="7"
          rx="3.5"
          fill="rgba(255,255,255,0.14)"
        />
        <rect
          x="14"
          y="70"
          width="44"
          height="7"
          rx="3.5"
          fill="rgba(255,255,255,0.09)"
        />

        {/* User dot */}
        <circle cx="49" cy="96" r="4" fill="rgba(139,92,246,0.55)" />
      </g>

      {/* Arrow 1 */}
      {/* line: x=96 to 116, y=65; arrowhead tip at x=122 */}
      <line
        className="anim-arrow1"
        x1="96"
        y1="65"
        x2="116"
        y2="65"
        stroke="rgba(139,92,246,0.65)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="32"
        style={{ opacity: 0 }}
      />
      <polygon
        className="anim-arrow1"
        points="116,61 124,65 116,69"
        fill="rgba(139,92,246,0.65)"
        style={{ opacity: 0 }}
      />
      <circle
        className="anim-dot1"
        cx="96"
        cy="65"
        r="3"
        fill="rgba(139,92,246,0.95)"
        style={{ opacity: 0 }}
      />

      {/* Stage 2: Retrieval */}
      {/* Box: x=124, y=15, w=152, h=100. Inner x: 134-266 (132px) */}
      {/* 3 docs: each 34px wide, gaps 10px, 3x34 + 2x10 = 122, padding 5px each side */}
      {/* Doc positions: x=139, x=183, x=227  (139+34+10=183, 183+34+10=227, 227+34=261 < 266) */}
      <g className="anim-doc-node" style={{ opacity: 0 }}>
        {/* Retrieval box */}
        <rect
          x="124"
          y="15"
          width="152"
          height="100"
          rx="10"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1.5"
          fill="rgba(255,255,255,0.04)"
        />
        <text
          x="200"
          y="107"
          textAnchor="middle"
          fontSize="7.5"
          fill="rgba(255,255,255,0.32)"
          fontFamily="system-ui,sans-serif"
          letterSpacing="0.4"
        >
          Retrieval
        </text>
      </g>

      {/* Doc A (left) */}
      <g className="anim-doc-node" style={{ opacity: 0 }}>
        <rect
          x="139"
          y="27"
          width="34"
          height="54"
          rx="4"
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="1.2"
          fill="rgba(255,255,255,0.05)"
        />
        {/* corner fold */}
        <path
          d="M164 27 L173 36"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="1"
        />
        <line
          className="anim-doc-inner"
          x1="146"
          y1="42"
          x2="168"
          y2="42"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
        <line
          className="anim-doc-inner"
          x1="146"
          y1="50"
          x2="168"
          y2="50"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
        <line
          className="anim-doc-inner"
          x1="146"
          y1="58"
          x2="162"
          y2="58"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
        <line
          className="anim-doc-inner"
          x1="146"
          y1="66"
          x2="165"
          y2="66"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
      </g>

      {/* Doc B (center, highlighted) */}
      <g className="anim-doc-node" style={{ opacity: 0 }}>
        <rect
          x="183"
          y="22"
          width="34"
          height="62"
          rx="4"
          stroke="rgba(139,92,246,0.6)"
          strokeWidth="1.5"
          fill="rgba(139,92,246,0.09)"
        />
        <path
          d="M208 22 L217 31"
          stroke="rgba(139,92,246,0.4)"
          strokeWidth="1"
        />
        <line
          className="anim-doc-inner"
          x1="190"
          y1="38"
          x2="212"
          y2="38"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
        <line
          className="anim-doc-inner"
          x1="190"
          y1="46"
          x2="212"
          y2="46"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
        <line
          className="anim-doc-inner"
          x1="190"
          y1="54"
          x2="207"
          y2="54"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
        <line
          className="anim-doc-inner"
          x1="190"
          y1="62"
          x2="210"
          y2="62"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
        <line
          className="anim-doc-inner"
          x1="190"
          y1="70"
          x2="204"
          y2="70"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
      </g>

      {/* Doc C (right) */}
      <g className="anim-doc-node" style={{ opacity: 0 }}>
        <rect
          x="227"
          y="27"
          width="34"
          height="54"
          rx="4"
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="1.2"
          fill="rgba(255,255,255,0.05)"
        />
        <path
          d="M252 27 L261 36"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="1"
        />
        <line
          className="anim-doc-inner"
          x1="234"
          y1="42"
          x2="256"
          y2="42"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
        <line
          className="anim-doc-inner"
          x1="234"
          y1="50"
          x2="256"
          y2="50"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
        <line
          className="anim-doc-inner"
          x1="234"
          y1="58"
          x2="250"
          y2="58"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
        <line
          className="anim-doc-inner"
          x1="234"
          y1="66"
          x2="253"
          y2="66"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{ opacity: 0 }}
        />
      </g>

      {/* Scan bar: spans all 3 docs, x=139 to x=261, y=27 */}
      <rect
        className="anim-scan"
        x="139"
        y="27"
        width="122"
        height="2.5"
        rx="1.25"
        fill="rgba(139,92,246,0.85)"
        style={{ opacity: 0 }}
      />

      {/* Arrow 2 */}
      {/* line: x=278 to 298, y=65; tip at x=304 */}
      <line
        className="anim-arrow2"
        x1="278"
        y1="65"
        x2="298"
        y2="65"
        stroke="rgba(139,92,246,0.65)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="32"
        style={{ opacity: 0 }}
      />
      <polygon
        className="anim-arrow2"
        points="298,61 306,65 298,69"
        fill="rgba(139,92,246,0.65)"
        style={{ opacity: 0 }}
      />
      <circle
        className="anim-dot2"
        cx="278"
        cy="65"
        r="3"
        fill="rgba(139,92,246,0.95)"
        style={{ opacity: 0 }}
      />

      {/* Stage 3: Answer */}
      <g className="anim-answer" style={{ opacity: 0 }}>
        <rect
          x="308"
          y="20"
          width="88"
          height="90"
          rx="10"
          stroke="rgba(139,92,246,0.45)"
          strokeWidth="1.5"
          fill="rgba(139,92,246,0.07)"
        />
        <text
          x="352"
          y="36"
          textAnchor="middle"
          fontSize="8"
          fill="rgba(255,255,255,0.38)"
          fontFamily="system-ui,sans-serif"
          letterSpacing="0.5"
        >
          Answer
        </text>

        {/* Response skeleton lines */}
        <rect
          x="318"
          y="46"
          width="68"
          height="7"
          rx="3.5"
          fill="rgba(255,255,255,0.18)"
        />
        <rect
          x="318"
          y="58"
          width="56"
          height="7"
          rx="3.5"
          fill="rgba(255,255,255,0.12)"
        />
        <rect
          x="318"
          y="70"
          width="40"
          height="7"
          rx="3.5"
          fill="rgba(255,255,255,0.08)"
        />
      </g>

      {/* Citation badges: y=88, evenly inside answer box */}
      <g
        className="anim-cite"
        style={{ opacity: 0, transformOrigin: "326px 92px" }}
      >
        <rect
          x="318"
          y="86"
          width="18"
          height="12"
          rx="3.5"
          fill="rgba(139,92,246,0.4)"
          stroke="rgba(139,92,246,0.7)"
          strokeWidth="0.9"
        />
        <text
          x="327"
          y="95.5"
          textAnchor="middle"
          fontSize="6.5"
          fill="rgba(255,255,255,0.92)"
          fontFamily="monospace"
        >
          [1]
        </text>
      </g>
      <g
        className="anim-cite"
        style={{ opacity: 0, transformOrigin: "348px 92px" }}
      >
        <rect
          x="340"
          y="86"
          width="18"
          height="12"
          rx="3.5"
          fill="rgba(139,92,246,0.4)"
          stroke="rgba(139,92,246,0.7)"
          strokeWidth="0.9"
        />
        <text
          x="349"
          y="95.5"
          textAnchor="middle"
          fontSize="6.5"
          fill="rgba(255,255,255,0.92)"
          fontFamily="monospace"
        >
          [2]
        </text>
      </g>
      <g
        className="anim-cite"
        style={{ opacity: 0, transformOrigin: "370px 92px" }}
      >
        <rect
          x="362"
          y="86"
          width="18"
          height="12"
          rx="3.5"
          fill="rgba(139,92,246,0.4)"
          stroke="rgba(139,92,246,0.7)"
          strokeWidth="0.9"
        />
        <text
          x="371"
          y="95.5"
          textAnchor="middle"
          fontSize="6.5"
          fill="rgba(255,255,255,0.92)"
          fontFamily="monospace"
        >
          [3]
        </text>
      </g>
    </svg>
  );
};

export default DocumentSearchAnimation;
