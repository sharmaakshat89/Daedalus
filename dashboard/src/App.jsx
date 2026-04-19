import { useCallback, useState } from "react";
import useProjectStore from "./store/projectStore";
import useWebSocket from "./hooks/useWebSocket";
import { createProject, resumeProject } from "./lib/api";
import NeuralBackground from "./components/NeuralBackground";
import AgentOrbGrid from "./components/AgentOrbGrid";
import AnimatedPipeline from "./components/AnimatedPipeline";
import LiveMetricsHUD from "./components/LiveMetricsHUD";
import LogStream from "./components/LogStream";
import OutputPanel from "./components/OutputPanel";
import HumanInputPanel from "./components/HumanInputPanel";
import TokenBudgetBar from "./components/TokenBudgetBar";

const PHASE_AGENT_MAP = {
  pm: ["PM"],
  architect: ["Architect"],
  planner: ["Planner"],
  dev_loop: ["Coder", "Reviewer", "Debugger"],
  deploy: ["Planner"],
};

export default function App() {
  const [requirementInput, setRequirementInput] = useState("");
  const [isStarting, setIsStarting] = useState(false);

  const projectId = useProjectStore((s) => s.projectId);
  const requirement = useProjectStore((s) => s.requirement);
  const status = useProjectStore((s) => s.status);
  const wsConnected = useProjectStore((s) => s.wsConnected);
  const humanInputRequest = useProjectStore((s) => s.humanInputRequest);
  const error = useProjectStore((s) => s.error);
  const errorRecoverable = useProjectStore((s) => s.errorRecoverable);
  const setProject = useProjectStore((s) => s.setProject);
  const reset = useProjectStore((s) => s.reset);
  const currentTask = useProjectStore((s) => s.currentTask);
  const activeAgents = useProjectStore((s) => s.activeAgents);
  const currentPhase = useProjectStore((s) => s.currentPhase);
  const fileRegistry = useProjectStore((s) => s.fileRegistry) || [];
  const completedPhases = useProjectStore((s) => s.completedPhases) || 0;
  const tokenUsage = useProjectStore((s) => s.tokenUsage);
  const confidenceScore = useProjectStore((s) => s.confidenceScore) || 0;

  const { sendMessage, disconnect } = useWebSocket(projectId);

  const displayActiveAgents =
    Array.isArray(activeAgents) && activeAgents.length > 0
      ? activeAgents
      : PHASE_AGENT_MAP[currentPhase] || [];

  const handleStart = useCallback(async () => {
    if (!requirementInput.trim()) return;
    setIsStarting(true);

    try {
      const result = await createProject(requirementInput.trim());
      setProject(result.projectId, requirementInput.trim());
      setRequirementInput("");
    } catch (e) {
      alert(`Failed to start project: ${e.message}`);
    } finally {
      setIsStarting(false);
    }
  }, [requirementInput, setProject]);

  const handleHumanResponse = useCallback(
    (data) => {
      sendMessage({ type: "human_response", data });
      useProjectStore.setState({ status: "running", humanInputRequest: null });
    },
    [sendMessage]
  );

  const handleCancel = useCallback(() => {
    sendMessage({ type: "cancel" });
  }, [sendMessage]);

  const handleResume = useCallback(async () => {
    if (!projectId) return;

    try {
      useProjectStore.setState({
        status: "running",
        error: null,
        errorRecoverable: false,
      });
      await resumeProject(projectId);
    } catch (e) {
      useProjectStore.setState({
        status: "error",
        error: `Resume failed: ${e.message}`,
      });
    }
  }, [projectId]);

  const handleNewProject = useCallback(() => {
    disconnect();
    reset();
  }, [disconnect, reset]);

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>

      {/* TOP HEADER BAR */}
      <div style={{
        background: 'var(--black)',
        color: 'white',
        padding: '0 32px',
        height: '56px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '3px solid var(--black)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ background: 'var(--yellow)', color: 'var(--black)', fontWeight: 900, fontSize: '13px', padding: '4px 10px', letterSpacing: '0.06em' }}>AI DEV TEAM</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#aaa' }}>v2.0 — MISSION CONTROL</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className={`nb-dot ${wsConnected ? 'nb-dot-done' : 'nb-dot-error'}`} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#aaa' }}>
            {wsConnected ? 'CONNECTED' : 'OFFLINE'}
          </span>
        </div>
      </div>

      {/* REQUIREMENT INPUT BAR */}
      <div style={{ background: 'var(--yellow)', borderBottom: '3px solid var(--black)', padding: '20px 32px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 900, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
              DESCRIBE YOUR APP
            </div>
            <input
              className="nb-input"
              placeholder="e.g. Build a project management tool with teams, tasks, and deadlines..."
              value={requirementInput}
              onChange={e => setRequirementInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !isStarting && handleStart()}
              disabled={status === 'running'}
              style={{ fontSize: '15px' }}
            />
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '27px' }}>
            <button className="nb-btn" onClick={handleStart} disabled={isStarting || status === 'running'}>
              {isStarting ? 'STARTING...' : 'BUILD IT'}
            </button>
            {status === 'running' && (
              <button className="nb-btn-coral nb-btn" onClick={handleCancel}>STOP</button>
            )}
            {status === 'error' && errorRecoverable && (
              <button className="nb-btn" style={{ background: 'var(--blue)', color: 'white' }} onClick={handleResume}>RESUME</button>
            )}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px 32px' }}>

        {/* METRICS ROW */}
        <div className="nb-grid-4" style={{ marginBottom: '24px' }}>
          <div className="nb-metric">
            <div className="nb-metric-num">{fileRegistry?.length || 0}</div>
            <div className="nb-metric-label">Files Written</div>
          </div>
          <div className="nb-metric" style={{ background: 'var(--purple)', color: 'white' }}>
            <div className="nb-metric-num">{completedPhases || 0}</div>
            <div className="nb-metric-label" style={{ color: '#ddd' }}>Phases Done</div>
          </div>
          <div className="nb-metric" style={{ background: 'var(--yellow)' }}>
            <div className="nb-metric-num">{tokenUsage?.totalInput || 0}</div>
            <div className="nb-metric-label">Tokens Used</div>
          </div>
          <div className="nb-metric" style={{ background: confidenceScore >= 85 ? 'var(--mint)' : 'var(--white)' }}>
            <div className="nb-metric-num">{confidenceScore || 0}%</div>
            <div className="nb-metric-label">Confidence</div>
          </div>
        </div>

        {/* TWO COLUMN: pipeline + logs */}
        <div className="nb-grid-2" style={{ marginBottom: '24px' }}>
          <div>
            <div className="nb-h3" style={{ marginBottom: '12px' }}>Pipeline</div>
            <AnimatedPipeline />
          </div>
          <div>
            <div className="nb-h3" style={{ marginBottom: '12px' }}>Live Logs</div>
            <LogStream />
          </div>
        </div>

        {/* OUTPUT */}
        <div className="nb-h3" style={{ marginBottom: '12px' }}>Output</div>
        <OutputPanel />

        {/* HUMAN INPUT */}
        {humanInputRequest && (
          <div style={{ marginTop: '24px' }}>
            <HumanInputPanel onSubmit={handleHumanResponse} request={humanInputRequest} />
          </div>
        )}

        {/* ERROR BANNER */}
        {error && (
          <div className="nb-card-coral" style={{ marginTop: '24px' }}>
            <div style={{ fontWeight: 800, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>ERROR</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>{error}</div>
          </div>
        )}

      </div>
    </div>
  );
}
