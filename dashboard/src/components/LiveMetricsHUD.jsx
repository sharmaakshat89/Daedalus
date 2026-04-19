import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import useProjectStore from "../store/projectStore";

function MetricCard({ label, value, suffix = "", tone = "default" }) {
  const [displayValue, setDisplayValue] = useState(0);
  const previousValueRef = useRef(0);

  useEffect(() => {
    const startValue = previousValueRef.current;
    const endValue = Number.isFinite(value) ? value : 0;

    gsap.to(
      { current: startValue },
      {
        current: endValue,
        duration: 0.8,
        ease: "power2.out",
        onUpdate() {
          setDisplayValue(Math.round(this.targets()[0].current));
        },
      }
    );

    previousValueRef.current = endValue;
  }, [value]);

  return (
    <div className={`metric-card metric-card--${tone}`}>
      <span className="metric-label">{label}</span>
      <span className="metric-value">
        {displayValue}
        {suffix}
      </span>
    </div>
  );
}

export default function LiveMetricsHUD() {
  const tokenUsage = useProjectStore((s) => s.tokenUsage);
  const fileRegistry = useProjectStore((s) => s.fileRegistry);
  const completedPhases = useProjectStore((s) => s.completedPhases);
  const confidenceScore = useProjectStore((s) => s.confidenceScore);

  const totalTokens = (tokenUsage?.totalInput || 0) + (tokenUsage?.totalOutput || 0);
  const fileCount = fileRegistry?.length || 0;
  const confidenceTone =
    confidenceScore >= 85 ? "good" : confidenceScore > 0 ? "warn" : "default";

  return (
    <div className="metrics-hud">
      <MetricCard label="Tokens" value={totalTokens} tone="default" />
      <MetricCard label="Files" value={fileCount} tone="default" />
      <MetricCard label="Phases" value={completedPhases} tone="default" />
      <MetricCard
        label="Confidence"
        value={confidenceScore}
        suffix="%"
        tone={confidenceTone}
      />
    </div>
  );
}
