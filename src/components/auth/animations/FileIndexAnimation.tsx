import { useEffect, useRef } from "react";
import { animate, createTimeline, stagger } from "animejs";

// Sign-up animation: upload, index, ready. viewBox 400x130, stages centred at y=65.
const FileIndexAnimation = () => {
  const containerRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = containerRef.current;
    if (!svg) return;

    const uploadBox = svg.querySelectorAll(".anim-upload");
    const arrow1 = svg.querySelectorAll(".anim-arrow1");
    const dot1 = svg.querySelectorAll(".anim-dot1");
    const indexBox = svg.querySelectorAll(".anim-index");
    const bars = svg.querySelectorAll(".anim-bar");
    const progress = svg.querySelectorAll(".anim-progress");
    const arrow2 = svg.querySelectorAll(".anim-arrow2");
    const dot2 = svg.querySelectorAll(".anim-dot2");
    const readyBox = svg.querySelectorAll(".anim-ready");
    const checkmark = svg.querySelectorAll(".anim-check");

    animate(uploadBox, { opacity: 0, translateY: 8, duration: 0 });
    animate(arrow1, { opacity: 0, strokeDashoffset: 32, duration: 0 });
    animate(dot1, { opacity: 0, translateX: 0, duration: 0 });
    animate(indexBox, { opacity: 0, duration: 0 });
    animate(bars, { opacity: 0, scaleY: 0, duration: 0 });
    animate(progress, { opacity: 0, scaleX: 0, duration: 0 });
    animate(arrow2, { opacity: 0, strokeDashoffset: 32, duration: 0 });
    animate(dot2, { opacity: 0, translateX: 0, duration: 0 });
    animate(readyBox, { opacity: 0, translateY: 8, duration: 0 });
    animate(checkmark, { opacity: 0, scale: 0, duration: 0 });

    const tl = createTimeline({ loop: true, loopDelay: 1000 });

    // 1. Upload box
    tl.add(
      uploadBox,
      {
        opacity: [0, 1],
        translateY: [8, 0],
        duration: 420,
        ease: "outExpo",
      },
      "+=300",
    );

    // 2. Arrow 1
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

    // 3. Index box frame
    tl.add(
      indexBox,
      {
        opacity: [0, 1],
        duration: 280,
        ease: "outSine",
      },
      "-=80",
    );

    // 4. Bars grow up with stagger
    tl.add(
      bars,
      {
        opacity: [0, 1],
        scaleY: [0, 1],
        duration: 320,
        ease: "outExpo",
        delay: stagger(60),
      },
      "+=40",
    );

    // 5. Progress fill
    tl.add(
      progress,
      {
        opacity: [0, 1],
        scaleX: [0, 1],
        duration: 480,
        ease: "outSine",
      },
      "-=200",
    );

    // 6. Arrow 2
    tl.add(
      arrow2,
      {
        opacity: [0, 1],
        strokeDashoffset: [32, 0],
        duration: 360,
        ease: "outSine",
      },
      "+=100",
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

    // 7. Ready box
    tl.add(
      readyBox,
      {
        opacity: [0, 1],
        translateY: [8, 0],
        duration: 380,
        ease: "outExpo",
      },
      "-=200",
    );

    // 8. Checkmark
    tl.add(
      checkmark,
      {
        opacity: [0, 1],
        scale: [0, 1],
        duration: 340,
        ease: "outBack",
      },
      "+=60",
    );

    // 9. Fade out
    tl.add(
      uploadBox,
      { opacity: 0, translateY: -5, duration: 300, ease: "inSine" },
      "+=1000",
    );
    tl.add(arrow1, { opacity: 0, duration: 200 }, "-=260");
    tl.add(indexBox, { opacity: 0, duration: 280, ease: "inSine" }, "-=240");
    tl.add(bars, { opacity: 0, duration: 200 }, "-=240");
    tl.add(progress, { opacity: 0, duration: 200 }, "-=200");
    tl.add(arrow2, { opacity: 0, duration: 200 }, "-=220");
    tl.add(
      readyBox,
      { opacity: 0, translateY: -5, duration: 300, ease: "inSine" },
      "-=260",
    );
    tl.add(checkmark, { opacity: 0, scale: 0.5, duration: 200 }, "-=280");

    return () => {
      tl.pause();
    };
  }, []);

  // Five 10px bars with 4px gaps, centred on x=200, baseline y=80.
  const bars = [
    { x: 167, y: 60, h: 20 },
    { x: 181, y: 48, h: 32 },
    { x: 195, y: 36, h: 44 },
    { x: 209, y: 48, h: 32 },
    { x: 223, y: 60, h: 20 },
  ];

  return (
    <svg
      ref={containerRef}
      viewBox="0 0 400 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: "100%", display: "block" }}
      aria-hidden="true"
    >
      {/* Stage 1: Upload */}
      <g className="anim-upload" style={{ opacity: 0 }}>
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
        <text
          x="49"
          y="36"
          textAnchor="middle"
          fontSize="8"
          fill="rgba(255,255,255,0.38)"
          fontFamily="system-ui,sans-serif"
          letterSpacing="0.5"
        >
          Upload
        </text>

        {/* File body */}
        <path
          d="M32 46 L32 88 Q32 90 34 90 L64 90 Q66 90 66 88 L66 58 L56 46 Z"
          stroke="rgba(255,255,255,0.38)"
          strokeWidth="1.4"
          fill="rgba(255,255,255,0.06)"
        />
        {/* Corner fold */}
        <path
          d="M56 46 L56 58 L66 58"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
          fill="none"
        />
        {/* Upload arrow: centered in file at x=49, from y=78 up */}
        <line
          x1="49"
          y1="78"
          x2="49"
          y2="64"
          stroke="rgba(139,92,246,0.8)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <polyline
          points="43,70 49,64 55,70"
          stroke="rgba(139,92,246,0.8)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>

      {/* Arrow 1 */}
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

      {/* Stage 2: Indexing */}
      {/* Box: x=124, y=15, w=152, h=100 */}
      <g className="anim-index" style={{ opacity: 0 }}>
        <rect
          x="124"
          y="15"
          width="152"
          height="100"
          rx="10"
          stroke="rgba(139,92,246,0.32)"
          strokeWidth="1.5"
          fill="rgba(139,92,246,0.05)"
        />
        <text
          x="200"
          y="32"
          textAnchor="middle"
          fontSize="8"
          fill="rgba(255,255,255,0.38)"
          fontFamily="system-ui,sans-serif"
          letterSpacing="0.4"
        >
          Indexing
        </text>

        {/* Progress track: same span as bars */}
        <rect
          x="167"
          y="88"
          width="66"
          height="4"
          rx="2"
          fill="rgba(255,255,255,0.07)"
        />
      </g>

      {/* Bars: scale up from bottom baseline y=80 */}
      {bars.map((b, i) => {
        const opacities = [0.42, 0.58, 0.75, 0.58, 0.42];
        return (
          <rect
            key={i}
            className="anim-bar"
            x={b.x}
            y={b.y}
            width="10"
            height={b.h}
            rx="3"
            fill={`rgba(139,92,246,${opacities[i]})`}
            style={{ opacity: 0, transformOrigin: `${b.x + 5}px 80px` }}
          />
        );
      })}

      {/* Progress fill: same x span as bars, x=167 w=66 */}
      <rect
        className="anim-progress"
        x="167"
        y="88"
        width="66"
        height="4"
        rx="2"
        fill="rgba(139,92,246,0.65)"
        style={{ opacity: 0, transformOrigin: "167px 90px" }}
      />

      {/* ────────────────── Arrow 2 ────────────────── */}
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

      {/* Stage 3: Ready */}
      <g className="anim-ready" style={{ opacity: 0 }}>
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
          Searchable
        </text>

        {/* Search bar */}
        <rect
          x="318"
          y="44"
          width="68"
          height="14"
          rx="7"
          fill="rgba(255,255,255,0.08)"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="1"
        />
        <circle
          cx="328"
          cy="51"
          r="3.5"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.2"
          fill="none"
        />
        <line
          x1="330.5"
          y1="53.5"
          x2="333"
          y2="56"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Result lines */}
        <rect
          x="318"
          y="66"
          width="52"
          height="6"
          rx="3"
          fill="rgba(255,255,255,0.16)"
        />
        <rect
          x="318"
          y="76"
          width="40"
          height="6"
          rx="3"
          fill="rgba(255,255,255,0.1)"
        />
        <rect
          x="318"
          y="86"
          width="48"
          height="6"
          rx="3"
          fill="rgba(255,255,255,0.07)"
        />
      </g>

      {/* Checkmark badge: inside top-right corner of Ready box (box right = 396) */}
      <g
        className="anim-check"
        style={{ opacity: 0, transformOrigin: "381px 30px" }}
      >
        <circle
          cx="385"
          cy="30"
          r="7"
          fill="rgba(139,92,246,0.8)"
          stroke="rgba(139,92,246,0.9)"
          strokeWidth="1.0"
        />
        <polyline
          points="382,30 384,32 388,27"
          stroke="rgba(255,255,255,0.95)"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
    </svg>
  );
};

export default FileIndexAnimation;
