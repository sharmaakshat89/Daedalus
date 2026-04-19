import { useRef, useEffect } from "react";
import gsap from "gsap";

const RADIUS = 50;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function getColorByScore(score) {
  if (score <= 50) return "#ef4444";
  if (score <= 84) return "#f59e0b";
  return "#10b981";
}

export default function ConfidenceGauge({ score, recommendation }) {
  const arcRef = useRef(null);
  const colorRef = useRef(null);

  const targetOffset = CIRCUMFERENCE * (1 - score / 100);
  const targetColor = getColorByScore(score);

  useEffect(() => {
    if (arcRef.current) {
      gsap.to(arcRef.current, {
        strokeDashoffset: targetOffset,
        duration: 1.5,
        ease: "power2.out",
      });
    }
  }, [targetOffset]);

  useEffect(() => {
    gsap.to(colorRef.current, {
      color: targetColor,
      duration: 0.5,
    });
  }, [targetColor]);

  const getRecommendationColor = () => {
    if (recommendation === "proceed") return "#10b981";
    if (recommendation === "retry") return "#f59e0b";
    if (recommendation === "escalate") return "#ef4444";
    return "#6b7280";
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
      <div style={{ position: "relative", width: "120px", height: "120px" }}>
        <svg width="120" height="120" viewBox="0 0 120 120" style={{ position: "absolute" }}>
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            stroke="#374151"
            strokeWidth="10"
          />
          <circle
            ref={arcRef}
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            stroke={targetColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={targetOffset}
            transform="rotate(-90 60 60)"
          />
        </svg>
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            ref={colorRef}
            style={{
              fontSize: "28px",
              fontWeight: "bold",
              color: targetColor,
              lineHeight: 1,
            }}
          >
            {score}
          </span>
        </div>
      </div>
      <span
        style={{
          fontSize: "12px",
          color: "#9ca3af",
        }}
      >
        Confidence
      </span>
      <span
        style={{
          fontSize: "14px",
          fontWeight: "600",
          color: getRecommendationColor(),
        }}
      >
        {recommendation}
      </span>
    </div>
  );
}