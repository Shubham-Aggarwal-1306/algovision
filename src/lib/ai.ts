import Anthropic from "@anthropic-ai/sdk";
import { AI_SPEC_JSON_SCHEMA, toVizSpec } from "@/lib/ai-schema";
import type { LeetCodeProblem } from "@/lib/leetcode";
import type { VizSpec } from "@/lib/spec";

const MODEL = "claude-opus-5";

/** Beta flag for `fallbacks: "default"` — see the refusal handling below. */
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

const SYSTEM_PROMPT = `You design algorithm visualizations for people learning to solve LeetCode problems.

Given a problem statement, you produce a step-by-step trace of the best-known solution as structured data. A renderer draws your output as an animated panel of data structures alongside the code, so the trace must be mechanically correct — a reader should be able to follow every value change.

Rules:
- Choose the idiomatic optimal solution, not a brute force, unless the problem only admits brute force.
- Invent ONE small concrete input: 5-9 elements for arrays, 4-8 nodes for trees/graphs, strings under 10 characters, grids no larger than 5x5. Small enough to animate, large enough to show the interesting case.
- Then mentally EXECUTE your code on that input and emit one frame per meaningful step. Every value you report must be what the code would actually compute. Do not skip the step where the answer is found.
- Aim for 12-40 frames. Collapse uneventful repetition rather than truncating the run — the trace must reach the final answer.
- Every "id" in a frame's "states" must be the id of a structure you declared. Reuse the same ids throughout.
- For "array"/"list"/"grid" structures, declare the INITIAL values in the structure. In a frame, only set "values"/"grid" when the contents actually change; use "marks" and "pointers" for read-only emphasis.
- A location is {kind:"index", index:N} for array/list structures, {kind:"cell", row:R, col:C} for grids, and {kind:"node", node:"id"} for tree/graph structures.
- A "vars" structure holds scalars — loop counters, running totals, hash map contents rendered as a short string. Include one; it is where a reader looks to understand the state.
- "line" is the 1-indexed line of code.lines that the frame is executing. Get this right; the code panel highlights it.
- "explain" is one plain sentence in the present tense. Say what the step does AND why when the why is not obvious. Never restate the code verbatim.
- "summary" explains the key insight — the observation that makes the efficient solution correct — not a restatement of the steps.`;

function buildUserPrompt(problem: LeetCodeProblem): string {
  const description =
    problem.description.length > 6000
      ? `${problem.description.slice(0, 6000)}\n[…truncated]`
      : problem.description;

  return `Problem ${problem.id}: ${problem.title}
Difficulty: ${problem.difficulty}
Topics: ${problem.topicTags.join(", ") || "none listed"}

${description}

Produce the visualization spec for this problem.`;
}

type GenerateResult = { spec: VizSpec; usedFallbackModel: boolean };

export class AiUnavailableError extends Error {}
export class AiRefusedError extends Error {}

export function isAiConfigured(): boolean {
  // The SDK also resolves an `ant auth login` profile from disk, but there is
  // no cheap way to detect one here — an explicit credential is the signal.
  return Boolean(
    process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN,
  );
}

export async function generateSpec(
  problem: LeetCodeProblem,
): Promise<GenerateResult> {
  if (!isAiConfigured()) {
    throw new AiUnavailableError(
      "ANTHROPIC_API_KEY is not set, so AI generation is unavailable.",
    );
  }

  const client = new Anthropic();

  const params = {
    model: MODEL,
    max_tokens: 32000,
    // Opus 5 thinks by default; stated explicitly because the trace has to be
    // mechanically correct, which is exactly what the reasoning pass buys us.
    thinking: { type: "adaptive" as const },
    output_config: {
      format: {
        type: "json_schema" as const,
        schema: AI_SPEC_JSON_SCHEMA,
      },
    },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user" as const, content: buildUserPrompt(problem) }],
  };

  let message: Anthropic.Beta.Messages.BetaMessage | Anthropic.Message;
  let usedFallbackModel = false;

  try {
    // Opus 5 safety classifiers can decline a request outright. `fallbacks:
    // "default"` re-serves it on Anthropic's recommended substitute model
    // inside the same call instead of returning an empty response.
    const stream = client.beta.messages.stream({
      ...params,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
    } as Parameters<typeof client.beta.messages.stream>[0]);
    message = await stream.finalMessage();
    usedFallbackModel = (message.usage.iterations ?? []).some(
      (entry) => entry.type === "fallback_message",
    );
  } catch (error) {
    // If the fallback beta is not enabled for this key, retry without it
    // rather than failing the whole request.
    if (!isBetaRejection(error)) throw error;
    const stream = client.messages.stream(params);
    message = await stream.finalMessage();
  }

  if (message.stop_reason === "refusal") {
    throw new AiRefusedError(
      "Claude declined to generate a visualization for this problem. Try a preset instead.",
    );
  }

  const text = message.content.find((block) => block.type === "text")?.text;
  if (!text) {
    throw new Error("Claude returned no text content.");
  }

  const spec = toVizSpec(JSON.parse(text), {
    title: problem.title,
    slug: problem.slug,
  });
  return { spec, usedFallbackModel };
}

function isBetaRejection(error: unknown): boolean {
  if (!(error instanceof Anthropic.APIError)) return false;
  if (error.status !== 400 && error.status !== 403) return false;
  return /beta|fallback/i.test(error.message);
}
