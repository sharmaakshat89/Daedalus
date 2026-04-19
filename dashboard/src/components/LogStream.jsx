/**
 * LogStream.jsx — Real-time Event Log
 * No emojis. Monospace terminal style. Color-coded by event type.
 */

import { useEffect, useRef } from "react";
import useProjectStore, { NODE_LABELS } from "../store/projectStore";

const EVENT_LABELS = {
  run_started: "INIT",
  node_complete: "NODE",
  phase_change: "PHASE",
  spec_ready: "SPEC",
  blueprint_update: "ARCH",
  validation_result: "VALID",
  taskqueue_ready: "PLAN",
  sandbox_created: "SANDBOX",
  task_started: "TASK",
  task_progress: "PROGRESS",
  code_written: "CODE",
  review_result: "REVIEW",
  execution_result: "EXEC",
  token_update: "TOKENS",
  human_input_needed: "INPUT",
  run_complete: "DONE",
  run_cancelled: "ABORT",
  error: "ERROR",
  ack: "ACK",
  status: "STATUS",
};

function formatTime(ts) {
  if (!ts) return "--:--:--";
  return new Date(ts).toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function getEventDetail(event) {
  switch (event.type) {
    case "node_complete":
      return NODE_LABELS[event.node] || event.node;
    case "phase_change":
      return event.phase?.toUpperCase();
    case "task_started":
      return event.task?.title || "";
    case "review_result":
      return event.review?.verdict?.toUpperCase() || "";
    case "execution_result":
      return event.execution?.result?.toUpperCase() || "";
    case "token_update":
      return `$${(event.usage?.estimatedCost || 0).toFixed(4)}`;
    case "human_input_needed":
      return event.inputType === "pm_clarification" ? "PM questions" : "Escalation";
    case "error":
      return event.message;
    case "validation_result":
      return event.validation?.isValid ? "PASSED" : "FAILED";
    default:
      return "";
  }
}

export default function LogStream() {
  const events = useProjectStore((s) => s.events);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events.length]);

  return (
    <div style={{
      background: 'var(--white)',
      border: '3px solid var(--black)',
      boxShadow: '4px 4px 0px var(--black)',
      height: '340px',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Terminal header bar */}
      <div style={{
        background: 'var(--black)',
        color: 'var(--yellow)',
        padding: '8px 14px',
        fontFamily: 'var(--font-mono)',
        fontSize: '11px',
        fontWeight: 700,
        letterSpacing: '0.08em',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        borderBottom: '2px solid var(--black)'
      }}>
        <span style={{ color: 'var(--coral)' }}>●</span>
        <span style={{ color: 'var(--yellow)' }}>●</span>
        <span style={{ color: 'var(--mint)' }}>●</span>
        <span style={{ marginLeft: '8px' }}>AGENT LOG STREAM</span>
      </div>

      {/* Log lines */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0' }}>
        {events.length === 0 && (
          <div style={{ padding: '20px 16px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#999' }}>
            Waiting for agent activity...
          </div>
        )}
        {events.map((log, i) => {
          const isError = log.type === 'error' || log.level === 'error';
          const isDone  = log.type === 'done'  || log.level === 'success';
          const isWarn  = log.type === 'warn'  || log.level === 'warn';

          const prefix = isError ? '[ERR]' : isDone ? '[OK] ' : isWarn ? '[WRN]' : '[INF]';
          const prefixColor = isError ? 'var(--coral)' : isDone ? 'var(--mint)' : isWarn ? 'var(--orange)' : 'var(--purple)';
          const rowBg = i % 2 === 0 ? 'var(--white)' : '#f5f0e8';

          return (
            <div
              key={i}
              className="nb-log-line"
              style={{ background: rowBg, borderBottom: '1px solid #ddd' }}
            >
              <span style={{ color: prefixColor, fontWeight: 700, flexShrink: 0, fontSize: '10px', marginTop: '1px' }}>
                {prefix}
              </span>
              <span style={{ color: '#333', wordBreak: 'break-word' }}>
                {log.message || log.text || JSON.stringify(log)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
