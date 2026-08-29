import type { Frame, FrameState, VizSpec } from "@/lib/spec";

export type PresetContext = { title: string; slug: string };

export type Preset = {
  id: string;
  name: string;
  /** Exact LeetCode slugs this preset was written for. */
  slugs: string[];
  /** LeetCode topic tags used for approximate matching. */
  tags?: string[];
  /** Words in the title or description used for approximate matching. */
  keywords?: string[];
  build: (context: PresetContext) => VizSpec;
};

/**
 * Resolves a 1-indexed code line by a distinctive substring, so tracers never
 * hard-code line numbers that silently drift when the snippet is edited.
 */
export function lineFinder(lines: string[]) {
  return (needle: string): number => {
    const index = lines.findIndex((line) => line.includes(needle));
    if (index === -1) {
      throw new Error(`No code line contains "${needle}"`);
    }
    return index + 1;
  };
}

/** Accumulates frames and lets a tracer describe one step at a time. */
export class Recorder {
  readonly frames: Frame[] = [];

  step(line: number, explain: string, states: Record<string, FrameState>) {
    this.frames.push({ line, explain, states });
  }
}
