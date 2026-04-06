import { useEffect, useRef } from "react";
import { animate, createTimeline, type Target } from "animejs";

const EmailSendAnimation = () => {
  const containerRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = containerRef.current;
    if (!svg) return;

    const envelope = svg.querySelectorAll(".anim-envelope");
    const flap = svg.querySelectorAll(".anim-flap");
    const letter = svg.querySelectorAll(".anim-letter");
    const rings = svg.querySelectorAll(".anim-ring");
    const dots = svg.querySelectorAll(".anim-send-dot");
    const trail = svg.querySelectorAll(".anim-trail");

    animate(envelope, { opacity: 0, scale: 0.7, duration: 0 });
    animate(flap, { opacity: 0, duration: 0 });
    animate(letter, { opacity: 0, translateY: 0, duration: 0 });
    animate(rings, { opacity: 0, scale: 0.3, duration: 0 });
    animate(dots, { opacity: 0, translateX: 0, duration: 0 });
    animate(trail, { opacity: 0, strokeDashoffset: 80, duration: 0 });

    const tl = createTimeline({ loop: true, loopDelay: 600 });

    tl.add(envelope, {
      opacity: [0, 1],
      scale: [0.7, 1],
      duration: 450,
      ease: "outBack",
    });

    tl.add(
      flap,
      {
        opacity: [0, 1],
        duration: 300,
        ease: "outSine",
      },
      "-=150",
    );

    tl.add(
      letter,
      {
        opacity: [0, 1, 1, 0],
        translateY: [0, -18, -18, -26],
        duration: 1000,
        ease: "outExpo",
      },
      "+=200",
    );

    tl.add(
      trail,
      {
        opacity: [0, 0.6, 0],
        strokeDashoffset: [80, 0],
        duration: 700,
        ease: "outSine",
      },
      "-=600",
    );

    tl.add(
      rings,
      {
        opacity: [0, 0.5, 0],
        scale: [0.3, 1.6],
        duration: 800,
        ease: "outExpo",
        delay: (_el: Target, i: number) => i * 220,
      },
      "-=400",
    );

    tl.add(
      dots,
      {
        opacity: [0, 1, 1, 0],
        translateX: [0, 32],
        duration: 600,
        ease: "inOutSine",
        delay: (_el: Target, i: number) => i * 140,
      },
      "-=700",
    );

    tl.add(
      envelope,
      {
        opacity: 0,
        scale: 0.85,
        duration: 350,
        ease: "inSine",
      },
      "+=500",
    );

    tl.add(flap, { opacity: 0, duration: 200 }, "-=350");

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
      <g
        className="anim-envelope"
        style={{ opacity: 0, transformOrigin: "100px 80px" }}
      >
        <rect
          x="44"
          y="62"
          width="76"
          height="52"
          rx="3"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1.5"
          fill="rgba(255,255,255,0.04)"
        />
        <path
          d="M44 70 L82 96 L120 70"
          stroke="rgba(255,255,255,0.25)"
          strokeWidth="1"
          fill="none"
        />
      </g>

      <path
        className="anim-flap"
        d="M44 62 L82 88 L120 62"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.5"
        fill="rgba(139,92,246,0.12)"
        style={{ opacity: 0 }}
      />

      <g className="anim-letter" style={{ opacity: 0 }}>
        <rect
          x="60"
          y="46"
          width="44"
          height="34"
          rx="3"
          stroke="rgba(139,92,246,0.7)"
          strokeWidth="1.5"
          fill="rgba(139,92,246,0.15)"
        />
        <line
          x1="67"
          y1="56"
          x2="97"
          y2="56"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="67"
          y1="63"
          x2="97"
          y2="63"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="67"
          y1="70"
          x2="85"
          y2="70"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>

      <path
        className="anim-trail"
        d="M122 60 Q150 40 175 30"
        stroke="rgba(139,92,246,0.5)"
        strokeWidth="1"
        strokeDasharray="80"
        strokeLinecap="round"
        style={{ opacity: 0 }}
      />

      <circle
        className="anim-send-dot"
        cx="130"
        cy="55"
        r="2"
        fill="rgba(139,92,246,0.8)"
        style={{ opacity: 0 }}
      />
      <circle
        className="anim-send-dot"
        cx="140"
        cy="48"
        r="2"
        fill="rgba(139,92,246,0.6)"
        style={{ opacity: 0 }}
      />
      <circle
        className="anim-send-dot"
        cx="150"
        cy="42"
        r="2"
        fill="rgba(139,92,246,0.4)"
        style={{ opacity: 0 }}
      />

      <circle
        className="anim-ring"
        cx="82"
        cy="88"
        r="14"
        stroke="rgba(139,92,246,0.5)"
        strokeWidth="1"
        fill="none"
        style={{ opacity: 0, transformOrigin: "82px 88px" }}
      />
      <circle
        className="anim-ring"
        cx="82"
        cy="88"
        r="14"
        stroke="rgba(139,92,246,0.35)"
        strokeWidth="1"
        fill="none"
        style={{ opacity: 0, transformOrigin: "82px 88px" }}
      />
    </svg>
  );
};

export default EmailSendAnimation;
