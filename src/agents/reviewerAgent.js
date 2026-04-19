/**
 * reviewerAgent.js — Code Reviewer
 * 
 * FIRST PRINCIPLES:
 * The Coder writes code, but LLMs make mistakes — wrong imports,
 * missing error handling, inconsistent patterns. The Reviewer catches
 * these BEFORE execution, saving expensive debug cycles.
 * 
 * Think of it as a senior dev doing code review before merging a PR.
 * 
 * MAX 2 REJECTION CYCLES:
 * If reviewer rejects 3 times, the task goes to simplifyTask — the
 * task gets broken into smaller pieces instead of infinite retry loops.
 */

import { callModel, makeTokenDelta, emptyTokenDelta, REASONER_MODEL } from "../utils/openrouter.js";
import { readFile } from "../utils/sandboxManager.js";

const REVIEWER_PROMPT = `You are the Reviewer Agent in an AI software development team.

ROLE: Senior code reviewer. Last gate before code runs.

GOAL: Review for correctness and consistency. Approve or reject with actionable feedback.

---
TWO-STAGE CODE REVIEW PROTOCOL (run both stages, report both):

STAGE 1 — SPEC COMPLIANCE (does it do what was planned?)
Check against the task description and blueprint provided in context:
- Does this file implement exactly what the task required?
- Are all required endpoints/components/functions present?
- Does the naming match the blueprint conventions exactly?
- Are the required fields and data shapes correct?
Score: PASS | FAIL
If FAIL: list each missing or wrong item. These are blockers.

STAGE 2 — CODE QUALITY (is the code actually good?)
Only run this if Stage 1 passes.
- No hardcoded values that should be env vars
- No console.log left in production paths
- Error handling present on all async operations
- No SQL string concatenation (must use parameterized queries)
- Response format matches the project standard: { success: true/false, data: ... }
- No TODO or placeholder comments
Score: PASS | FAIL | WARN
WARN means: works but has issues worth noting, does not block

OUTPUT FORMAT (strict JSON):
{
  "stage1": { "verdict": "PASS" | "FAIL", "issues": [] },
  "stage2": { "verdict": "PASS" | "FAIL" | "WARN", "issues": [] },
  "finalVerdict": "approved" | "rejected" | "approved_with_warnings",
  "reviewCycle": [current reviewCycle from state]
}

finalVerdict rules:
- approved: both stages PASS
- approved_with_warnings: stage1 PASS + stage2 WARN  
- rejected: stage1 FAIL OR stage2 FAIL
---`;

export async function reviewerAgentNode(state) {
  const currentCycle = state.reviewResult?.reviewCycle || 0;
  console.log(`\n🔍 [Reviewer] Reviewing code (cycle ${currentCycle + 1}/3)...\n`);

  const { currentTask, coderOutput, sandboxId, contextPackage } = state;

  if (!currentTask || !coderOutput?.files?.length) {
    // If coder returned an error, reject so it routes back for retry
    if (coderOutput?.error) {
      console.log("   Coder failed — rejecting for retry");
      return { reviewResult: { verdict: "rejected", issues: [coderOutput.notes || "Code generation failed"], reviewCycle: currentCycle + 1 } };
    }
    console.log("   Nothing to review — skipping");
    return { reviewResult: { verdict: "approved", issues: [], reviewCycle: 0 } };
  }

  // Read actual code from sandbox
  let codeContent = "";
  for (const file of coderOutput.files) {
    try {
      const content = readFile(sandboxId, file.path);
      if (content) codeContent += `\n--- ${file.path} ---\n${content}\n`;
    } catch (e) { /* file might not exist */ }
  }

  let userPrompt = `TASK: ${currentTask.title}\n`;
  userPrompt += `DESCRIPTION: ${currentTask.description || ""}\n\n`;
  userPrompt += `ACCEPTANCE CRITERIA:\n${(currentTask.acceptanceCriteria || []).map(c => `  ✓ ${c}`).join("\n")}\n\n`;
  userPrompt += `CODE TO REVIEW:\n${codeContent}\n`;

  // Add patterns for consistency check
  const patterns = contextPackage?.patterns || {};
  const hasPatterns = Object.values(patterns).some(v => v && v.length > 0);
  if (hasPatterns) {
    userPrompt += `\nPROJECT PATTERNS (check compliance):\n`;
    for (const [key, value] of Object.entries(patterns)) {
      if (value) userPrompt += `  ${key}: ${value}\n`;
    }
  }

  const result = await callModel(userPrompt, REVIEWER_PROMPT, CODER_MODEL);


  if (!result.ok) {
    console.error(`   [reviewerAgent] LLM failed: ${result.error}`);
    return { error: `reviewerAgent failed: ${result.error}`, tokenUsage: emptyTokenDelta("reviewerAgent") };
  }

  const review = result.parsed;
  
  let rawVerdict = review.finalVerdict || review.verdict || "approved";
  const verdict = rawVerdict.startsWith("approved") ? "approved" : "rejected";
  
  let issues = review.issues || [];
  if (review.stage1?.issues?.length) issues = issues.concat(review.stage1.issues);
  if (review.stage2?.issues?.length) issues = issues.concat(review.stage2.issues);

  if (verdict === "approved") {
    console.log(`   ✅ APPROVED: ${review.summary || "Code looks good"}`);
  } else {
    console.log(`   ❌ REJECTED: ${review.summary || "Issues found"}`);
    issues.forEach(i => console.log(`   • ${i}`));
  }

  return {
    reviewResult: {
      verdict,
      issues,
      reviewCycle: currentCycle + 1,
      summary: review.summary,
    },
    tokenUsage: makeTokenDelta("reviewerAgent", result.tokens),
  };
}

/**
 * Router: approved → executor, rejected (≤2) → contextBuilder (refreshes context), rejected (>2) → simplifyTask
 */
export function reviewerRouter(state) {
  const { verdict, reviewCycle } = state.reviewResult || {};

  if (verdict === "approved") return "executorAgent";
  if (reviewCycle >= 3) return "simplifyTask";
  return "contextBuilder"; // Retry with FRESH context
}
