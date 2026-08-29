import { z } from "zod";

/**
 * A VizSpec is the single contract between producers and renderers.
 *
 * Two producers exist: the preset tracers in `src/lib/presets` (real algorithm
 * implementations that emit a frame per step) and the AI path in
 * `/api/visualize` (Claude fills the same schema). Renderers never know which
 * one they are drawing.
 */

const Primitive = z.union([z.string(), z.number(), z.boolean()]);

export const HighlightSchema = z.enum([
  "active", // the cell being examined right now
  "compare", // participating in the current comparison
  "window", // inside the current window / subrange
  "visited", // already processed
  "match", // satisfies the condition
  "result", // part of the final answer
  "muted", // excluded from consideration
]);

const ArrayStructure = z.object({
  id: z.string(),
  kind: z.literal("array"),
  label: z.string(),
  values: z.array(Primitive),
});

const GridStructure = z.object({
  id: z.string(),
  kind: z.literal("grid"),
  label: z.string(),
  values: z.array(z.array(Primitive)),
  rowLabels: z.array(z.string()).optional(),
  colLabels: z.array(z.string()).optional(),
});

const ListStructure = z.object({
  id: z.string(),
  kind: z.literal("list"),
  label: z.string(),
  /** Rendered left-to-right in array order; `next` is implied by position. */
  values: z.array(Primitive),
});

const TreeStructure = z.object({
  id: z.string(),
  kind: z.literal("tree"),
  label: z.string(),
  nodes: z.array(
    z.object({
      id: z.string(),
      value: Primitive,
      left: z.string().nullable().optional(),
      right: z.string().nullable().optional(),
    }),
  ),
  root: z.string(),
});

const GraphStructure = z.object({
  id: z.string(),
  kind: z.literal("graph"),
  label: z.string(),
  nodes: z.array(z.object({ id: z.string(), label: z.string().optional() })),
  edges: z.array(
    z.object({
      from: z.string(),
      to: z.string(),
      weight: z.number().optional(),
    }),
  ),
  directed: z.boolean().optional(),
});

const StackStructure = z.object({
  id: z.string(),
  kind: z.enum(["stack", "queue"]),
  label: z.string(),
});

const VarsStructure = z.object({
  id: z.string(),
  kind: z.literal("vars"),
  label: z.string(),
});

export const StructureSchema = z.discriminatedUnion("kind", [
  ArrayStructure,
  GridStructure,
  ListStructure,
  TreeStructure,
  GraphStructure,
  StackStructure,
  VarsStructure,
]);

/** Where a mark or pointer sits: array index, [row, col], or a node id. */
export const LocationSchema = z.union([
  z.number(),
  z.tuple([z.number(), z.number()]),
  z.string(),
]);

export const FrameStateSchema = z.object({
  /** Replaces the structure's baseline values for this frame (mutation). */
  values: z.array(Primitive.nullable()).optional(),
  grid: z.array(z.array(Primitive.nullable())).optional(),
  pointers: z
    .array(
      z.object({
        name: z.string(),
        at: LocationSchema,
      }),
    )
    .optional(),
  marks: z
    .array(z.object({ at: LocationSchema, style: HighlightSchema }))
    .optional(),
  /** Contents of a stack/queue structure, bottom-first. */
  items: z.array(Primitive).optional(),
  vars: z.record(z.string(), Primitive.nullable()).optional(),
});

export const FrameSchema = z.object({
  /** 1-indexed line in `code.lines` to highlight. */
  line: z.number().optional(),
  explain: z.string(),
  /** structure id -> its state at this step. Omitted structures keep baseline. */
  states: z.record(z.string(), FrameStateSchema),
});

export const VizSpecSchema = z.object({
  title: z.string(),
  slug: z.string(),
  approach: z.string(),
  summary: z.string(),
  complexity: z.object({ time: z.string(), space: z.string() }),
  source: z.enum(["preset", "ai"]),
  code: z.object({
    language: z.string(),
    lines: z.array(z.string()),
  }),
  structures: z.array(StructureSchema),
  frames: z.array(FrameSchema).min(1),
});

export type Highlight = z.infer<typeof HighlightSchema>;
export type Structure = z.infer<typeof StructureSchema>;
export type Location = z.infer<typeof LocationSchema>;
export type FrameState = z.infer<typeof FrameStateSchema>;
export type Frame = z.infer<typeof FrameSchema>;
export type VizSpec = z.infer<typeof VizSpecSchema>;

export type Primitive = z.infer<typeof Primitive>;

