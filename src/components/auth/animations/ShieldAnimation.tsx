import { useEffect, useRef } from "react";
import { animate, createTimeline, type Target } from "animejs";

const ShieldAnimation = () => {
  const containerRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = containerRef.current;
    if (!svg) return;

    const shield = svg.querySelectorAll(".anim-shield");
    const shackle = svg.querySelectorAll(".anim-shackle");
    const lockBody = svg.querySelectorAll(".anim-lock-body");
    const check = svg.querySelectorAll(".anim-check");
    const rings = svg.querySelectorAll(".anim-ring");
    const dots = svg.querySelectorAll(".anim-dot");

    animate(shield, { opacity: 0, scale: 0.7, duration: 0 });
    animate(shackle, { opacity: 0, translateY: -6, duration: 0 });
    animate(lockBody, { opacity: 0, duration: 0 });
    animate(check, { opacity: 0, scale: 0.4, duration: 0 });
    animate(rings, { opacity: 0, scale: 0.3, duration: 0 });
    animate(dots, { opacity: 0, duration: 0 });

    const tl = createTimeline({ loop: true, loopDelay: 700 });

    // Shield appears
    tl.add(shield, {
      opacity: [0, 1],
      scale: [0.7, 1],
      duration: 500,
      ease: "outBack",
    });

    // Lock body appears
    tl.add(
      lockBody,
      {
        opacity: [0, 1],
        duration: 300,
        ease: "outSine",
      },
      "-=200",
    );

    // Shackle drops into place (locked)
    tl.add(
      shackle,
      {
        opacity: [0, 1],
        translateY: [-6, 0],
        duration: 400,
        ease: "outBounce",
      },
      "-=100",
    );

    // Orbit dots appear
    tl.add(
      dots,
      {
        opacity: [0, 0.7],
        duration: 300,
        ease: "outSine",
        delay: (_el: Target, i: number) => i * 100,
      },
      "+=200",
    );

    // Pulse rings expand
    tl.add(
      rings,
      {
        opacity: [0, 0.5, 0],
        scale: [0.3, 1.8],
        duration: 900,
        ease: "outExpo",
        delay: (_el: Target, i: number) => i * 250,
      },
      "-=200",
    );

    // Checkmark appears
    tl.add(
      check,
      {
        opacity: [0, 1],
        scale: [0.4, 1],
        duration: 350,
        ease: "outBack",
      },
      "+=100",
    );

    // Fade out
    tl.add(
      shield,
      {
        opacity: 0,
        scale: 0.85,
        duration: 400,
        ease: "inSine",
      },
      "+=900",
    );
    tl.add(check, { opacity: 0, duration: 250 }, "-=400");
    tl.add(lockBody, { opacity: 0, duration: 250 }, "-=400");
    tl.add(shackle, { opacity: 0, duration: 250 }, "-=400");
    tl.add(dots, { opacity: 0, duration: 200 }, "-=350");

    return () => {
      tl.pause();
    };
  }, []);

  return (
    <svg
      ref={containerRef}
      viewBox="0 0 200 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: "100%", maxWidth: 200, display: "block" }}
      aria-hidden="true"
    >
      {/* Shield */}
      <g
        className="anim-shield"
        style={{ opacity: 0, transformOrigin: "100px 72px" }}
      >
        <path
          d="M100 18 L132 30 L132 70 Q132 96 100 110 Q68 96 68 70 L68 30 Z"
          stroke="rgba(139,92,246,0.7)"
          strokeWidth="1.5"
          fill="rgba(139,92,246,0.1)"
        />
        {/* Inner shield highlight */}
        <path
          d="M100 26 L126 36 L126 70 Q126 90 100 102 Q74 90 74 70 L74 36 Z"
          stroke="rgba(139,92,246,0.3)"
          strokeWidth="1"
          fill="none"
        />
      </g>

      {/* Lock body */}
      <g className="anim-lock-body" style={{ opacity: 0 }}>
        <rect
          x="88"
          y="60"
          width="24"
          height="18"
          rx="3"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="1.5"
          fill="rgba(255,255,255,0.08)"
        />
        <circle cx="100" cy="90" r="2.5" fill="rgba(255,255,255,0.4)" />
      </g>

      {/* Lock shackle */}
      <path
        className="anim-shackle"
        d="M91 60 L91 53 Q91 46 100 46 Q109 46 109 53 L109 60"
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        style={{ opacity: 0 }}
      />

      {/* Checkmark badge */}
      <g
        className="anim-check"
        style={{ opacity: 0, transformOrigin: "122px 42px" }}
      >
        <circle
          cx="122"
          cy="42"
          r="10"
          fill="rgba(139,92,246,0.5)"
          stroke="rgba(139,92,246,0.8)"
          strokeWidth="1.5"
        />
        <polyline
          points="117,42 121,46 128,37"
          stroke="rgba(255,255,255,0.95)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>

      {/* Orbit dots */}
      <circle
        className="anim-dot"
        cx="68"
        cy="45"
        r="2"
        fill="rgba(139,92,246,0.6)"
        style={{ opacity: 0 }}
      />
      <circle
        className="anim-dot"
        cx="132"
        cy="95"
        r="2"
        fill="rgba(139,92,246,0.5)"
        style={{ opacity: 0 }}
      />
      <circle
        className="anim-dot"
        cx="72"
        cy="98"
        r="1.5"
        fill="rgba(139,92,246,0.4)"
        style={{ opacity: 0 }}
      />

      {/* Pulse rings */}
      <circle
        className="anim-ring"
        cx="100"
        cy="60"
        r="28"
        stroke="rgba(139,92,246,0.4)"
        strokeWidth="1"
        fill="none"
        style={{ opacity: 0, transformOrigin: "100px 72px" }}
      />
      <circle
        className="anim-ring"
        cx="100"
        cy="69"
        r="28"
        stroke="rgba(139,92,246,0.25)"
        strokeWidth="1"
        fill="none"
        style={{ opacity: 0, transformOrigin: "100px 72px" }}
      />
    </svg>
  );
};

export default ShieldAnimation;
