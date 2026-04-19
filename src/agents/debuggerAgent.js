/**
 * debuggerAgent.js — Debugger Agent
 * 
 * FIRST PRINCIPLES:
 * Code failed. The Debugger's job is to figure out WHY and tell
 * the Coder HOW to fix it. Three-tier escalation:
 * 
 * Tier 1: Read the error + the failing file → suggest fix (3 attempts)
 * Tier 2: Read MORE project files for broader context (2 attempts)  
 * Tier 2.5: Rollback to last good snapshot, retry from scratch (1 attempt)
 * Tier 3: Give up, escalate to human
 */

import { callModel, makeTokenDelta, emptyTokenDelta, REASONER_MODEL } from "../utils/openrouter.js";
import { readFile, getFileList, rollback } from "../utils/sandboxManager.js";

const DEBUGGER_PROMPT = `You are the Debugger Agent in an AI software development team.

ROLE: Expert debugger who reads error messages and identifies root causes.

GOAL: Analyze the error and provide a SPECIFIC fix that the Coder can implement.

---
DEBUGGING PROTOCOL — 4 PHASES (you MUST follow in order, never skip phases):

PHASE 1 — REPRODUCE
Before touching any code, answer these in your reasoning:
- What is the EXACT error message? Quote it fully.
- What is the exact file and line number?
- Is the error deterministic (happens every time) or intermittent?
- What is the minimal input that triggers it?
If you cannot reproduce it with certainty, output: {"phase": "reproduce_failed", "question": "what to ask the human"}

PHASE 2 — ISOLATE
- What is the SMALLEST unit of code that contains this bug?
- List every variable in scope at the failure point
- What is the actual value vs expected value?
- Eliminate all other explanations before continuing

PHASE 3 — ROOT CAUSE
Do NOT fix symptoms. Find the source.
- Why does this wrong value exist?
- Trace backwards: which function set this value? Which function called that?
- State the root cause in one sentence: "The bug is that [X] does [Y] when it should do [Z]"
- If you cannot state root cause clearly, go back to Phase 2

PHASE 4 — VERIFY FIX
Before writing the fix:
- State exactly what ONE change will fix the root cause
- State what test or execution output will prove it is fixed
- After fixing, confirm the fix did not introduce new failures
- Output: {"phase": "fixed", "rootCause": "...", "fix": "...", "verifiedBy": "..."}

NEVER escalate to human before completing all 4 phases.
NEVER fix multiple things at once — one root cause, one fix.
---`;

export async function debuggerAgentNode(state) {
  const debugState = state.debugState || { tier: 1, attempts: 0, maxAttempts: 3, rollbackAttempted: false };
  console.log(`\n🐛 [Debugger] Analyzing error (Tier ${debugState.tier}, Attempt ${debugState.attempts + 1})...\n`);

  const { currentTask, executionResult, sandboxId } = state;
  const errors = executionResult?.errors || "Unknown error";

  // Tier 2.5: Rollback attempt
  if (debugState.tier === 2 && debugState.attempts >= 2 && !debugState.rollbackAttempted) {
    console.log("   🔄 Tier 2.5: Attempting rollback to last good snapshot...");
    
    // Find last successful task's tag
    const taskStatuses = state.taskStatuses || {};
    const doneTasks = Object.entries(taskStatuses)
      .filter(([_, status]) => status === "done")
      .map(([id]) => id);
    
    if (doneTasks.length > 0) {
      const lastGoodTag = `v0.${doneTasks.length}.0`;
      const rbResult = rollback(sandboxId, lastGoodTag);
      
      if (rbResult.success) {
        console.log(`   ✅ Rolled back to ${lastGoodTag}. Retrying task from scratch.`);
        return {
          debugState: { ...debugState, rollbackAttempted: true, tier: 1, attempts: 0 },
          reviewResult: { verdict: "", issues: [], reviewCycle: 0 },
          executionResult: { result: "", output: "", errors: "" },
        };
      }
    }
    
    console.log("   ⚠️ Rollback failed or no good snapshots. Escalating to human.");
    return {
      debugState: { ...debugState, rollbackAttempted: true, tier: 3 },
    };
  }

  // Tier 3: Escalate to human
  if (debugState.tier >= 3 || (debugState.tier === 2 && debugState.attempts >= 2)) {
    console.log("   🆘 Escalating to human — debugger exhausted all options");
    return {
      debugState: { ...debugState, tier: 3 },
    };
  }

  // Build context based on tier
  let contextFiles = "";

  // Tier 1: Only the failing files
  const failingFiles = currentTask?.filesToCreate || [];
  for (const filePath of failingFiles) {
    try {
      const content = readFile(sandboxId, filePath);
      if (content) contextFiles += `\n--- ${filePath} ---\n${content}\n`;
    } catch (e) { /* file might not exist */ }
  }

  // Tier 2: Also read dependency files and nearby files
  if (debugState.tier >= 2) {
    const allFiles = getFileList(sandboxId);
    const relatedFiles = allFiles.filter(f => {
      const isJS = f.endsWith(".js") || f.endsWith(".jsx");
      const notNodeModules = !f.includes("node_modules");
      const notAlreadyIncluded = !failingFiles.includes(f);
      return isJS && notNodeModules && notAlreadyIncluded;
    }).slice(0, 10); // Max 10 extra files

    for (const filePath of relatedFiles) {
      try {
        const content = readFile(sandboxId, filePath);
        if (content) {
          const truncated = content.split("\n").slice(0, 50).join("\n");
          contextFiles += `\n--- ${filePath} (context) ---\n${truncated}\n`;
        }
      } catch (e) { /* skip */ }
    }
  }

  const userPrompt = `ERROR:\n${errors}\n\nTASK: ${currentTask?.title}\nFILES TO FIX: ${failingFiles.join(", ")}\n\nCODE:\n${contextFiles}`;

  let rawResponse;
  try {
    rawResponse = await callModel(userPrompt, DEBUGGER_PROMPT, REASONER_MODEL);
  } catch (err) {
    console.error(`   [debuggerAgent] LLM failed: ${err.message}`);
    return { error: `debuggerAgent failed: ${err.message}`, tokenUsage: emptyTokenDelta("debuggerAgent") };
  }

  let debug;
  try {
    // Strip markdown fences if present
    let cleaned = rawResponse.trim();
    if (cleaned.startsWith("```")) cleaned = cleaned.replace(/^```(?:json)?\s*/, "").replace(/```\s*$/, "");
    debug = JSON.parse(cleaned);
  } catch (parseErr) {
    // fallback: treat entire response as fix suggestion
    debug = { rootCause: "Parse failed", fix: rawResponse.slice(0, 500), confidence: "low" };
  }
  console.log(`   🔍 Root cause: ${debug.rootCause}`);
  console.log(`   🔧 Fix: ${debug.fix}`);
  console.log(`   📊 Confidence: ${debug.confidence}`);

  // Promote to next tier if low confidence or multiple attempts
  const newAttempts = debugState.attempts + 1;
  const shouldPromoteTier = newAttempts >= debugState.maxAttempts || debug.confidence === "low";
  const newTier = shouldPromoteTier ? debugState.tier + 1 : debugState.tier;

  return {
    debugState: {
      tier: newTier,
      attempts: shouldPromoteTier ? 0 : newAttempts,
      maxAttempts: newTier === 2 ? 2 : 3,
      rollbackAttempted: debugState.rollbackAttempted,
    },
    // Feed debug info back to reviewer → coder through reviewResult
    reviewResult: {
      verdict: "rejected",
      issues: [debug.rootCause, debug.fix],
      reviewCycle: 0, // Reset so coder gets another chance
    },
    tokenUsage: makeTokenDelta("debuggerAgent", result.tokens),
  };
}

/**
 * Router: if tier 3 → humanEscalation, else → contextBuilder (fresh context for retry)
 */
export function debuggerRouter(state) {
  if (state.debugState?.tier >= 3) return "humanEscalation";
  return "contextBuilder";
}
