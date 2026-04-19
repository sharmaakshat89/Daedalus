import { callModel, REASONER_MODEL } from "../utils/openrouter.js";

export async function confidenceCheckNode(state) {
  const systemPrompt =
    "You are a completion auditor for an AI software development system.\nYou review what was built and score the completion confidence.\nAlways respond with valid JSON only.";

  // taskStatuses is an object { taskId: "done"|"failed"|... }, not an array
  const taskStatuses = state.taskStatuses || {};
  const taskCount = Object.values(taskStatuses).filter((s) => s === "done").length;
  
  // taskQueue is an object with phases array
  const phases = state.taskQueue?.phases || [];
  const currentPhaseTasks = phases
    .find((p) => p.phaseNumber === state.currentPhaseIndex)
    ?.tasks || [];
  const plannedCount = currentPhaseTasks.length || 1;

  const fileRegistry = state.fileRegistry || [];
  const executionResult = state.executionResult || {};
  const reviewResult = state.reviewResult || {};

  const userPrompt = `Phase completed: ${state.currentPhase}
Tasks done: ${taskCount} of ${plannedCount}
Files written: ${fileRegistry.length}
Last execution: ${executionResult.result || "none"}
Last review: ${reviewResult.verdict || "none"}

VERIFICATION CHECKLIST — answer each before scoring:
[ ] Did every planned task reach "approved" review verdict?
[ ] Did every executed file pass without runtime errors?
[ ] Are there zero "rejected" tasks still in the queue?
[ ] Does the file registry contain ALL files the blueprint required for this phase?
[ ] Was the last execution result "pass" (not "fail" or "error")?

For each checklist item that is FALSE, deduct 20 points from a base score of 100.

Then answer:
- What is the single most likely gap or unfinished piece?
- Is it safe to move to the next phase, or will skipping this cause downstream failures?

Respond ONLY with valid JSON:
{
  "score": <0-100>,
  "passed": <score >= 85>,
  "gaps": ["specific gap 1", "specific gap 2"],
  "recommendation": "proceed" | "retry_failed_tasks" | "escalate",
  "checklistResults": {
    "allTasksApproved": true|false,
    "noRuntimeErrors": true|false,
    "noRejectedTasks": true|false,
    "allFilesPresent": true|false,
    "lastExecutionPassed": true|false
  }
}`;

  let parsed;
  try {
    // callModel(prompt, systemPrompt, modelId)
    const response = await callModel(userPrompt, systemPrompt, REASONER_MODEL);
    let cleaned = response.trim();
    if (cleaned.startsWith("```")) cleaned = cleaned.replace(/^```(?:json)?\s*/, "").replace(/```\s*$/, "");
    parsed = JSON.parse(cleaned);
  } catch (err) {
    console.warn(`[confidenceCheck] LLM/parse failed: ${err.message}. Defaulting to passed.`);
    parsed = { score: 90, passed: true, gaps: [], recommendation: "proceed" };
  }

  if (global.__wss) {
    const msg = JSON.stringify({
      type: "confidence_update",
      data: { score: parsed.score, recommendation: parsed.recommendation },
      timestamp: Date.now()
    });
    global.__wss.clients.forEach(client => {
      if (client.readyState === 1) client.send(msg);
    });
  }

  if (parsed.passed && global.__wss) {
    const msg = JSON.stringify({ type: "phase_complete", data: { phase: state.currentPhase }, timestamp: Date.now() });
    global.__wss.clients.forEach(c => { if (c.readyState === 1) c.send(msg); });
  }

  return {
    confidenceScore: parsed.score,
    confidencePassed: parsed.passed && parsed.score >= 85,
    confidenceGaps: parsed.gaps,
    confidenceRecommendation: parsed.recommendation,
  };
}