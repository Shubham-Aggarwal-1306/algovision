"use client";

import { useState } from "react";
import type { VisualizeResponse } from "@/app/api/visualize/route";
import { Visualizer } from "./visualizer";

type Mode = "auto" | "preset" | "ai";

const EXAMPLES = [
  { slug: "two-sum", label: "Two Sum" },
  {
    slug: "longest-substring-without-repeating-characters",
    label: "Longest Substring",
  },
  { slug: "number-of-islands", label: "Number of Islands" },
  { slug: "binary-tree-level-order-traversal", label: "Level Order Traversal" },
  { slug: "daily-temperatures", label: "Daily Temperatures" },
];

const DIFFICULTY_CLASS: Record<string, string> = {
  Easy: "text-emerald-400 border-emerald-400/40 bg-emerald-400/10",
  Medium: "text-amber-400 border-amber-400/40 bg-amber-400/10",
  Hard: "text-rose-400 border-rose-400/40 bg-rose-400/10",
};

export function Studio({
  aiAvailable,
  presets,
}: {
  aiAvailable: boolean;
  presets: { id: string; name: string; examples: string[] }[];
}) {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<Mode>("auto");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VisualizeResponse | null>(null);
  const [showStatement, setShowStatement] = useState(false);
  // Bumped per successful run so the player remounts at frame 0 on a new spec.
  const [runId, setRunId] = useState(0);

  async function run(target: string, requestedMode: Mode, presetId?: string) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/visualize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: target, mode: requestedMode, presetId }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Something went wrong.");
        return;
      }
      setResult(payload as VisualizeResponse);
      setRunId((current) => current + 1);
      setShowStatement(false);
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!input.trim() || loading) return;
    void run(input, mode);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Algo<span className="text-amber-400">Vision</span>
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
          Paste a LeetCode link. Get an animated, step-by-step walkthrough of the
          solution — data structures on the left, the code highlighting itself on
          the right.
        </p>
      </header>

      <form onSubmit={onSubmit} className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="https://leetcode.com/problems/two-sum/"
            spellCheck={false}
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950/70 px-4 py-2.5 font-mono text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-amber-400/70"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? "Working…" : "Visualize"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/60 p-0.5">
            {(
              [
                ["auto", "Auto"],
                ["preset", "Preset"],
                ["ai", "AI"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                disabled={value === "ai" && !aiAvailable}
                className={`rounded-md px-3 py-1 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  mode === value
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-slate-500">
            {mode === "auto"
              ? aiAvailable
                ? "Uses a hand-written preset when one matches this exact problem, otherwise asks Claude."
                : "Uses the closest hand-written preset. Set ANTHROPIC_API_KEY to unlock AI mode."
              : mode === "preset"
                ? "Only uses the built-in pattern library — instant and always available."
                : "Always asks Claude to trace this specific problem."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-slate-600">Try</span>
          {EXAMPLES.map((example) => (
            <button
              key={example.slug}
              type="button"
              onClick={() => {
                const url = `https://leetcode.com/problems/${example.slug}/`;
                setInput(url);
                void run(url, mode);
              }}
              className="rounded-full border border-slate-800 px-3 py-1 text-xs text-slate-400 transition hover:border-slate-600 hover:text-slate-200"
            >
              {example.label}
            </button>
          ))}
        </div>
      </form>

      {error ? (
        <p className="mt-6 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      {loading && !result ? (
        <div className="mt-10 space-y-3">
          <div className="h-6 w-64 animate-pulse rounded bg-slate-800/70" />
          <div className="h-48 animate-pulse rounded-xl bg-slate-900/70" />
          <p className="text-xs text-slate-600">
            {mode === "preset"
              ? "Building the trace…"
              : "Claude is reading the problem and tracing a solution. This usually takes 20–60 seconds."}
          </p>
        </div>
      ) : null}

      {result ? (
        <div className={`mt-10 space-y-5 ${loading ? "opacity-50" : ""}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-white">
                  {result.problem.id}. {result.problem.title}
                </h2>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                    DIFFICULTY_CLASS[result.problem.difficulty] ??
                    "border-slate-700 text-slate-400"
                  }`}
                >
                  {result.problem.difficulty}
                </span>
                <a
                  href={result.problem.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-xs text-slate-500 underline decoration-slate-700 underline-offset-4 transition hover:text-slate-300"
                >
                  open on LeetCode ↗
                </a>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {result.problem.topicTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded bg-slate-800/70 px-1.5 py-0.5 text-[11px] text-slate-400"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <span
              className={`rounded-full border px-3 py-1 text-xs ${
                result.strategy.used === "ai"
                  ? "border-sky-400/40 bg-sky-400/10 text-sky-300"
                  : "border-slate-700 bg-slate-800/50 text-slate-300"
              }`}
            >
              {result.strategy.used === "ai" ? "AI-generated" : "Preset"} ·{" "}
              {result.strategy.label}
            </span>
          </div>

          <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="mb-1.5 font-mono text-xs uppercase tracking-wider text-slate-500">
              The idea
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              {result.spec.summary}
            </p>
            <p className="mt-2 text-xs text-slate-600">{result.strategy.note}</p>
          </section>

          <Visualizer key={runId} spec={result.spec} />

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="text-xs text-slate-600">Try another angle</span>
            {aiAvailable && result.strategy.used !== "ai" ? (
              <button
                type="button"
                onClick={() => void run(result.problem.url, "ai")}
                disabled={loading}
                className="rounded-full border border-sky-400/40 bg-sky-400/10 px-3 py-1 text-xs text-sky-300 transition hover:bg-sky-400/20 disabled:opacity-40"
              >
                Generate with AI
              </button>
            ) : null}
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => void run(result.problem.url, "preset", preset.id)}
                disabled={loading}
                className="rounded-full border border-slate-800 px-3 py-1 text-xs text-slate-400 transition hover:border-slate-600 hover:text-slate-200 disabled:opacity-40"
              >
                {preset.name}
              </button>
            ))}
          </div>

          <details
            open={showStatement}
            onToggle={(event) =>
              setShowStatement((event.target as HTMLDetailsElement).open)
            }
            className="rounded-xl border border-slate-800 bg-slate-950/60"
          >
            <summary className="cursor-pointer px-4 py-3 text-sm text-slate-400 transition hover:text-slate-200">
              Problem statement
            </summary>
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap px-4 pb-4 font-sans text-sm leading-relaxed text-slate-400">
              {result.problem.description}
            </pre>
          </details>
        </div>
      ) : null}

      {!result && !loading ? (
        <section className="mt-12">
          <h2 className="mb-3 font-mono text-xs uppercase tracking-wider text-slate-500">
            Built-in patterns ({presets.length})
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {presets.map((preset) => (
              <div
                key={preset.id}
                className="rounded-lg border border-slate-800 bg-slate-950/40 p-3"
              >
                <p className="text-sm text-slate-200">{preset.name}</p>
                <p className="mt-1 font-mono text-[11px] leading-relaxed text-slate-600">
                  {preset.examples.join(", ")}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
