export const ORCHESTRATOR_MODEL = "openai/gpt-4o-mini";
export const CODER_MODEL = "openai/gpt-4o-mini";
export const REASONER_MODEL = "openai/gpt-4o-mini";
export const PLANNER_MODEL = "openai/gpt-4o-mini";

/**
 * Raw callModel — returns the string content from the LLM.
 * Arguments: callModel(prompt, systemPrompt, modelId, maxTokens?)
 */
export async function callModel(prompt, systemPrompt, modelId, maxTokens = 2048) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OpenRouter API error: OPENROUTER_API_KEY is not set in environment");
  }
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "AI Dev Team"
    },
    body: JSON.stringify({
      model: modelId,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt }
      ],
      max_tokens: Math.min(maxTokens, 2048)
    })
  });

  if (!response.ok) {
    let errorText;
    try { errorText = await response.text(); } catch (e) { errorText = "Failed to read error response text"; }
    throw new Error(`OpenRouter API error: HTTP ${response.status} ${response.statusText} - ${errorText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

/**
 * safeCallGemini-compatible wrapper around callModel.
 * Returns { ok, parsed, raw, tokens } — same shape agents expect.
 * Handles JSON parsing, markdown stripping, and error catching.
 */
export async function safeCallGemini({ systemPrompt, userPrompt, agentName = "unknown", model = null, maxTokens = 4096 }) {
  const modelId = model || CODER_MODEL;
  try {
    const raw = await callModel(userPrompt, systemPrompt, modelId, maxTokens);

    // Parse JSON from response
    let parsed = null;
    let cleaned = raw.trim();
    if (cleaned.startsWith("```")) {
      cleaned = cleaned.replace(/^```(?:json|JSON|js)?\s*\n?/, "").replace(/\n?\s*```\s*$/, "");
    }
    // Find JSON boundaries
    const firstBrace = cleaned.indexOf("{");
    const firstBracket = cleaned.indexOf("[");
    const startIdx = firstBrace === -1 ? firstBracket
                   : firstBracket === -1 ? firstBrace
                   : Math.min(firstBrace, firstBracket);
    if (startIdx > 0) cleaned = cleaned.slice(startIdx);
    const lastBrace = cleaned.lastIndexOf("}");
    const lastBracket = cleaned.lastIndexOf("]");
    const endIdx = Math.max(lastBrace, lastBracket);
    if (endIdx !== -1 && endIdx < cleaned.length - 1) cleaned = cleaned.slice(0, endIdx + 1);

    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      // Return ok:false with error so agents can handle it
      return { ok: false, error: `JSON parse failed: ${e.message}`, parsed: null, raw, tokens: { input: 0, output: 0, cost: 0 } };
    }

    // Estimate token counts (OpenRouter doesn't always return usage)
    const inputTokens = Math.ceil((systemPrompt.length + userPrompt.length) / 4);
    const outputTokens = Math.ceil(raw.length / 4);
    const cost = (inputTokens / 1_000_000) * 0.15 + (outputTokens / 1_000_000) * 0.60;

    return { ok: true, parsed, raw, tokens: { input: inputTokens, output: outputTokens, cost } };
  } catch (error) {
    console.error(`[${agentName}] callModel failed: ${error.message}`);
    return { ok: false, error: error.message, parsed: null, raw: "", tokens: { input: 0, output: 0, cost: 0 } };
  }
}

export function makeTokenDelta(agentName, tokens) {
  return {
    newCalls: [{
      agent: agentName,
      inputTokens: tokens.input,
      outputTokens: tokens.output,
      timestamp: Date.now(),
    }],
    addedInput: tokens.input,
    addedOutput: tokens.output,
    addedCost: tokens.cost,
  };
}

export function emptyTokenDelta(agentName) {
  return makeTokenDelta(agentName, { input: 0, output: 0, cost: 0 });
}