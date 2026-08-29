import type { Frame, FrameState, Primitive, VizSpec } from "@/lib/spec";

export type ResolvedState = {
  values?: (Primitive | null)[];
  grid?: (Primitive | null)[][];
  items?: Primitive[];
  pointers?: FrameState["pointers"];
  marks?: FrameState["marks"];
  vars?: FrameState["vars"];
};

/**
 * Frames are sparse: a frame only describes what it touches.
 *
 * Content (`values` / `grid` / `items`) persists until a later frame replaces
 * it, so a mutation stays visible. Emphasis (`pointers` / `marks` / `vars`) is
 * replaced wholesale by the most recent frame that mentioned the structure —
 * so a structure a frame omits entirely keeps its previous appearance, while
 * one it mentions shows exactly what that frame specified.
 */
export function resolveStates(
  spec: VizSpec,
  index: number,
): Record<string, ResolvedState> {
  const content: Record<string, Pick<ResolvedState, "values" | "grid" | "items">> =
    {};
  const emphasis: Record<string, FrameState> = {};

  const upTo = Math.min(index, spec.frames.length - 1);
  for (let step = 0; step <= upTo; step++) {
    const frame: Frame = spec.frames[step];
    for (const [id, state] of Object.entries(frame.states)) {
      if (state.values !== undefined) {
        content[id] = { ...content[id], values: state.values };
      }
      if (state.grid !== undefined) {
        content[id] = { ...content[id], grid: state.grid };
      }
      if (state.items !== undefined) {
        content[id] = { ...content[id], items: state.items };
      }
      emphasis[id] = state;
    }
  }

  const resolved: Record<string, ResolvedState> = {};
  for (const structure of spec.structures) {
    const id = structure.id;
    resolved[id] = {
      ...content[id],
      pointers: emphasis[id]?.pointers,
      marks: emphasis[id]?.marks,
      vars: emphasis[id]?.vars,
    };
  }
  return resolved;
}

/** Every highlight style actually used by a spec, for the legend. */
export function usedHighlights(spec: VizSpec): string[] {
  const seen = new Set<string>();
  for (const frame of spec.frames) {
    for (const state of Object.values(frame.states)) {
      for (const mark of state.marks ?? []) seen.add(mark.style);
    }
  }
  return [...seen];
}
