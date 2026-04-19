/**
 * HumanInputPanel.jsx — Human-in-the-Loop
 * No emojis. Clean, urgent styling with border accent.
 */

import { useState } from "react";

export default function HumanInputPanel({ request, onSubmit }) {
  const [answers, setAnswers] = useState({});

  if (!request) return null;

  const handleAnswerChange = (index, value) => {
    setAnswers(prev => ({ ...prev, [index]: value }));
  };

  const handleSubmit = () => {
    const answerValues = Object.values(answers).filter(a => a.trim());
    if (answerValues.length > 0) {
      onSubmit({ type: "pm_answers", answers: answerValues });
      setAnswers({});
    }
  };

  return (
    <div style={{
      background: 'var(--white)',
      border: '3px solid var(--black)',
      boxShadow: '6px 6px 0px var(--black)',
      overflow: 'hidden',
      marginTop: '8px'
    }}>
      {/* Yellow header */}
      <div style={{
        background: 'var(--yellow)',
        borderBottom: '3px solid var(--black)',
        padding: '14px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
      }}>
        <span style={{ fontWeight: 900, fontSize: '18px' }}>?</span>
        <div>
          <div style={{ fontWeight: 900, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            AGENT NEEDS YOUR INPUT
          </div>
          <div style={{ fontSize: '12px', fontWeight: 500, marginTop: '2px' }}>
            Answer to continue — the agent is paused
          </div>
        </div>
      </div>

      {/* Questions */}
      <div style={{ padding: '20px 24px' }}>
        {request?.questions?.map((q, i) => (
          <div key={i} style={{ marginBottom: '16px' }}>
            <label style={{
              display: 'block',
              fontWeight: 800,
              fontSize: '13px',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}>
              {String(i + 1).padStart(2, '0')}. {q}
            </label>
            <input
              className="nb-input"
              placeholder="Your answer..."
              value={answers?.[i] || ''}
              onChange={e => handleAnswerChange(i, e.target.value)}
            />
          </div>
        ))}

        {/* Single question fallback if no questions array */}
        {!request?.questions && request?.message && (
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '10px' }}>{request.message}</div>
            <input
              className="nb-input"
              placeholder="Your answer..."
              value={answers?.[0] || ''}
              onChange={e => handleAnswerChange(0, e.target.value)}
            />
          </div>
        )}

        <button
          className="nb-btn"
          onClick={handleSubmit}
          style={{ marginTop: '8px', width: '100%', textAlign: 'center', justifyContent: 'center' }}
        >
          SUBMIT ANSWERS — RESUME AGENT
        </button>
      </div>
    </div>
  );
}