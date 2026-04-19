import { useEffect, useRef } from "react";
import gsap from "gsap";
import useProjectStore, {
  PIPELINE_PHASES,
  NODE_LABELS,
} from "../store/projectStore";

export default function AnimatedPipeline() {
  const completedNodes = useProjectStore((s) => s.completedNodes);
  const activeNode = useProjectStore((s) => s.activeNode);
  const currentPhase = useProjectStore((s) => s.currentPhase);
  const phases = Object.entries(PIPELINE_PHASES);
  const phaseRefs = useRef([]);
  const dotRefs = useRef({});

  useEffect(() => {
    gsap.from(".phase-block", {
      opacity: 0,
      x: -20,
      stagger: 0.1,
      duration: 0.4,
    });
  }, []);

  useEffect(() => {
    phases.forEach(([phaseKey], idx) => {
      const ref = phaseRefs.current[idx];
      if (!ref) return;
      const isActivePhase = currentPhase === phaseKey;
      const phaseData = PIPELINE_PHASES[phaseKey];
      const phaseDone = phaseData.nodes.every((n) => completedNodes.includes(n));

      if (isActivePhase) {
        gsap.to(ref, {
          borderLeftColor: "#a855f7",
          duration: 0.3,
        });
      } else if (phaseDone) {
        gsap.fromTo(ref,
          { scale: 1 },
          { scale: 1.05, duration: 0.15, yoyo: true, repeat: 1 }
        );
      }
    });
  }, [currentPhase, completedNodes]);

  useEffect(() => {
    if (!activeNode) return;
    const phaseKey = Object.keys(PIPELINE_PHASES).find(
      (k) => PIPELINE_PHASES[k].nodes.includes(activeNode)
    );
    if (!phaseKey) return;
    const phaseIdx = phases.findIndex(([k]) => k === phaseKey);
    const dotKey = `${phaseKey}-${activeNode}`;
    const dot = dotRefs.current[dotKey];
    if (dot) {
      gsap.to(dot, { scale: 1.2, duration: 0.5, repeat: -1, yoyo: true });
    }
    return () => gsap.killTweensOf(dot);
  }, [activeNode]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {phases.map(([phaseKey, phase], idx) => {

        const isActive = currentPhase === phaseKey;
        const isDone = phase.nodes.every(n => completedNodes.includes(n));
        const hasStarted = phase.nodes.some(n => completedNodes.includes(n));

        const borderColor = isDone ? 'var(--mint)' : isActive ? 'var(--yellow)' : '#ccc';
        const bgColor     = isDone ? 'var(--mint)' : isActive ? 'var(--yellow)' : 'var(--white)';
        const labelBg     = isDone ? 'var(--black)' : isActive ? 'var(--black)' : '#ddd';
        const labelColor  = isDone ? 'var(--mint)'  : isActive ? 'var(--yellow)' : '#888';

        return (
          <div
            key={phaseKey}
            className="phase-block"
            style={{
              background: bgColor,
              border: '3px solid var(--black)',
              boxShadow: isActive ? '4px 4px 0px var(--black)' : '2px 2px 0px var(--black)',
              padding: '12px 16px',
              transform: isActive ? 'translate(-1px, -1px)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span style={{
                background: labelBg, color: labelColor,
                fontFamily: 'var(--font-mono)', fontSize: '10px', fontWeight: 700,
                padding: '2px 8px', letterSpacing: '0.06em'
              }}>
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span style={{ fontWeight: 800, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {phase.label}
              </span>
              {isDone && <span className="nb-tag-mint" style={{ marginLeft: 'auto' }}>DONE</span>}
              {isActive && !isDone && <span className="nb-tag" style={{ marginLeft: 'auto' }}>RUNNING</span>}
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {phase.nodes.map(nodeName => {
                const nodeActive = nodeName === activeNode;
                const nodeDone   = completedNodes.includes(nodeName);
                return (
                  <div
                    key={nodeName}
                    className={`nb-dot ${nodeActive ? 'nb-dot-active' : nodeDone ? 'nb-dot-done' : 'nb-dot-idle'}`}
                    title={nodeName}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}