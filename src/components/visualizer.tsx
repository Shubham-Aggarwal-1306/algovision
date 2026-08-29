"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Highlight, VizSpec } from "@/lib/spec";
import { HIGHLIGHT_CLASS, HIGHLIGHT_LABEL } from "./highlight";
import { StructurePanel } from "./renderers";
import { resolveStates, usedHighlights } from "./resolve";

const SPEEDS = [0.5, 1, 2, 4] as const;
const BASE_INTERVAL_MS = 950;

export function Visualizer({ spec }: { spec: VizSpec }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);

  const lastIndex = spec.frames.length - 1;
  const frame = spec.frames[Math.min(index, lastIndex)];
  const states = useMemo(() => resolveStates(spec, index), [spec, index]);
  const legend = useMemo(() => usedHighlights(spec) as Highlight[], [spec]);

  // Playback stops at the last frame without writing state: `playing` stays
  // set, but nothing is scheduled once there is nowhere left to advance.
  const atEnd = index >= lastIndex;
  const isPlaying = playing && !atEnd;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(
      () => setIndex((current) => Math.min(current + 1, lastIndex)),
      BASE_INTERVAL_MS / speed,
    );
    return () => clearTimeout(timer);
  }, [isPlaying, index, lastIndex, speed]);

  const step = useCallback(
    (delta: number) => {
      setPlaying(false);
      setIndex((current) => Math.min(Math.max(current + delta, 0), lastIndex));
    },
    [lastIndex],
  );

  const toggle = useCallback(() => {
    if (atEnd) {
      setIndex(0);
      setPlaying(true);
      return;
    }
    setPlaying((current) => !current);
  }, [atEnd]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
      } else if (event.key === " ") {
        event.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step, toggle]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          {spec.structures.map((structure) => (
            <StructurePanel
              key={structure.id}
              structure={structure}
              state={states[structure.id] ?? {}}
            />
          ))}
        </div>
        <CodePane spec={spec} activeLine={frame.line} />
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/60">
        <p className="border-b border-slate-800 px-4 py-3 text-sm leading-relaxed text-slate-200">
          <span className="mr-2 font-mono text-xs text-slate-500">
            {index + 1}/{spec.frames.length}
          </span>
          {frame.explain}
        </p>

        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={index === 0}
            className="rounded-md border border-slate-700 px-2.5 py-1.5 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white disabled:opacity-35 disabled:hover:border-slate-700"
            aria-label="Previous step"
          >
            ←
          </button>
          <button
            type="button"
            onClick={toggle}
            className="min-w-20 rounded-md bg-amber-400 px-3 py-1.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
          >
            {isPlaying ? "Pause" : atEnd ? "Replay" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            disabled={index >= lastIndex}
            className="rounded-md border border-slate-700 px-2.5 py-1.5 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white disabled:opacity-35 disabled:hover:border-slate-700"
            aria-label="Next step"
          >
            →
          </button>

          <input
            type="range"
            min={0}
            max={lastIndex}
            value={Math.min(index, lastIndex)}
            onChange={(event) => {
              setPlaying(false);
              setIndex(Number(event.target.value));
            }}
            className="h-1 min-w-40 flex-1 cursor-pointer appearance-none rounded-full bg-slate-700 accent-amber-400"
            aria-label="Step through the trace"
          />

          <div className="flex items-center gap-1">
            {SPEEDS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setSpeed(option)}
                className={`rounded-md px-2 py-1 font-mono text-xs transition ${
                  speed === option
                    ? "bg-slate-700 text-white"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                {option}×
              </button>
            ))}
          </div>
        </div>
      </div>

      {legend.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-xs text-slate-500">
          <span className="text-slate-600">Legend</span>
          {legend.map((style) => (
            <span key={style} className="flex items-center gap-1.5">
              <span
                className={`inline-block h-3 w-3 rounded-sm border ${HIGHLIGHT_CLASS[style]}`}
              />
              {HIGHLIGHT_LABEL[style]}
            </span>
          ))}
          <span className="ml-auto text-slate-600">
            ← → to step, space to play
          </span>
        </div>
      ) : null}
    </div>
  );
}

function CodePane({ spec, activeLine }: { spec: VizSpec; activeLine?: number }) {
  const activeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeLine]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/60">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
        <h3 className="font-mono text-xs uppercase tracking-wider text-slate-500">
          {spec.code.language}
        </h3>
        <span className="font-mono text-[11px] text-slate-600">
          {spec.complexity.time} time · {spec.complexity.space} space
        </span>
      </div>
      <div className="max-h-[28rem] overflow-auto py-2">
        {spec.code.lines.map((line, index) => {
          const isActive = activeLine === index + 1;
          return (
            <div
              key={index}
              ref={isActive ? activeRef : undefined}
              className={`flex gap-3 px-4 py-0.5 font-mono text-[13px] leading-6 transition-colors duration-150 ${
                isActive
                  ? "bg-amber-400/15 text-amber-50"
                  : "text-slate-400"
              }`}
            >
              <span
                className={`w-5 shrink-0 select-none text-right text-[11px] leading-6 ${
                  isActive ? "text-amber-400" : "text-slate-700"
                }`}
              >
                {index + 1}
              </span>
              <pre className="whitespace-pre">{line || " "}</pre>
            </div>
          );
        })}
      </div>
    </div>
  );
}
