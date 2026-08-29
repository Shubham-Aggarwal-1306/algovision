import { z } from "zod";
import type { Frame, FrameState, Location, Structure, VizSpec } from "@/lib/spec";

/**
 * The shape Claude fills in, and the converter back to a VizSpec.
 *
 * This is deliberately NOT the internal VizSpec shape. Structured outputs
 * reject two things the internal shape relies on:
 *   - `additionalProperties` set to a schema (open-ended maps), so the
 *     structure-id → state map and the vars map become arrays of pairs.
 *   - `minItems`/`maxItems` and `type: [...]` unions, so tuples become objects
 *     and every union is spelled with `anyOf`.
 * Everything the model returns is normalized back into a VizSpec below.
 */

const CELL = { anyOf: [{ type: "string" }, { type: "number" }] } as const;
const NULLABLE_CELL = {
  anyOf: [{ type: "string" }, { type: "number" }, { type: "null" }],
} as const;

const LOCATION = {
  type: "object",
  additionalProperties: false,
  required: ["kind"],
  properties: {
    kind: {
      type: "string",
      enum: ["index", "cell", "node"],
      description:
        "'index' for array/list structures, 'cell' for grids, 'node' for tree/graph structures.",
    },
    index: { type: "integer", description: "Used when kind is 'index'." },
    row: { type: "integer", description: "Used when kind is 'cell'." },
    col: { type: "integer", description: "Used when kind is 'cell'." },
    node: { type: "string", description: "Node id; used when kind is 'node'." },
  },
} as const;

const STRUCTURE = {
  anyOf: [
    {
      type: "object",
      additionalProperties: false,
      required: ["id", "kind", "label", "values"],
      properties: {
        id: { type: "string" },
        kind: { type: "string", enum: ["array", "list"] },
        label: { type: "string" },
        values: { type: "array", items: CELL },
      },
    },
    {
      type: "object",
      additionalProperties: false,
      required: ["id", "kind", "label", "grid"],
      properties: {
        id: { type: "string" },
        kind: { type: "string", enum: ["grid"] },
        label: { type: "string" },
        grid: { type: "array", items: { type: "array", items: CELL } },
        rowLabels: { type: "array", items: { type: "string" } },
        colLabels: { type: "array", items: { type: "string" } },
      },
    },
    {
      type: "object",
      additionalProperties: false,
      required: ["id", "kind", "label", "root", "nodes"],
      properties: {
        id: { type: "string" },
        kind: { type: "string", enum: ["tree"] },
        label: { type: "string" },
        root: { type: "string" },
        nodes: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["id", "value"],
            properties: {
              id: { type: "string" },
              value: CELL,
              left: { anyOf: [{ type: "string" }, { type: "null" }] },
              right: { anyOf: [{ type: "string" }, { type: "null" }] },
            },
          },
        },
      },
    },
    {
      type: "object",
      additionalProperties: false,
      required: ["id", "kind", "label", "nodes", "edges"],
      properties: {
        id: { type: "string" },
        kind: { type: "string", enum: ["graph"] },
        label: { type: "string" },
        directed: { type: "boolean" },
        nodes: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["id"],
            properties: { id: { type: "string" }, label: { type: "string" } },
          },
        },
        edges: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["from", "to"],
            properties: {
              from: { type: "string" },
              to: { type: "string" },
              weight: { type: "number" },
            },
          },
        },
      },
    },
    {
      type: "object",
      additionalProperties: false,
      required: ["id", "kind", "label"],
      properties: {
        id: { type: "string" },
        kind: { type: "string", enum: ["stack", "queue", "vars"] },
        label: { type: "string" },
      },
    },
  ],
} as const;

const FRAME_STATE = {
  type: "object",
  additionalProperties: false,
  required: ["id"],
  properties: {
    id: { type: "string", description: "Id of a structure you declared." },
    values: {
      type: "array",
      items: NULLABLE_CELL,
      description: "New contents of an array/list structure, if they changed.",
    },
    grid: {
      type: "array",
      items: { type: "array", items: NULLABLE_CELL },
      description: "New contents of a grid structure, if they changed.",
    },
    items: {
      type: "array",
      items: CELL,
      description: "Contents of a stack/queue, bottom or front first.",
    },
    pointers: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "at"],
        properties: { name: { type: "string" }, at: LOCATION },
      },
    },
    marks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["at", "style"],
        properties: {
          at: LOCATION,
          style: {
            type: "string",
            enum: [
              "active",
              "compare",
              "window",
              "visited",
              "match",
              "result",
              "muted",
            ],
          },
        },
      },
    },
    vars: {
      type: "array",
      description: "Scalar state for a 'vars' structure.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "value"],
        properties: {
          name: { type: "string" },
          value: { type: "string", description: "Rendered as-is." },
        },
      },
    },
  },
} as const;

export const AI_SPEC_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["approach", "summary", "complexity", "code", "structures", "frames"],
  properties: {
    approach: {
      type: "string",
      description: "Name of the algorithm, e.g. 'Sliding window with a hash set'.",
    },
    summary: {
      type: "string",
      description:
        "2-4 sentences on the key insight that makes this solution correct and efficient.",
    },
    complexity: {
      type: "object",
      additionalProperties: false,
      required: ["time", "space"],
      properties: { time: { type: "string" }, space: { type: "string" } },
    },
    code: {
      type: "object",
      additionalProperties: false,
      required: ["language", "lines"],
      properties: {
        language: { type: "string", enum: ["python", "javascript", "java"] },
        lines: {
          type: "array",
          description: "One entry per source line, no trailing newlines.",
          items: { type: "string" },
        },
      },
    },
    structures: {
      type: "array",
      description:
        "Panels to draw. Keep to 1-3 data structures plus one 'vars' panel.",
      items: STRUCTURE,
    },
    frames: {
      type: "array",
      description:
        "One entry per algorithm step, in execution order. Aim for 12-40.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["explain", "states"],
        properties: {
          line: {
            type: "integer",
            description: "1-indexed line of code.lines executing at this step.",
          },
          explain: {
            type: "string",
            description: "One present-tense sentence describing this step.",
          },
          states: {
            type: "array",
            description:
              "State of each structure this step touches. Omit a structure to leave it as it was.",
            items: FRAME_STATE,
          },
        },
      },
    },
  },
} as const;

// --- Runtime validation of what actually comes back -------------------------

const Cell = z.union([z.string(), z.number()]);
const NullableCell = z.union([z.string(), z.number(), z.null()]);

const AiLocation = z.object({
  kind: z.enum(["index", "cell", "node"]),
  index: z.number().optional(),
  row: z.number().optional(),
  col: z.number().optional(),
  node: z.string().optional(),
});

const AiFrameState = z.object({
  id: z.string(),
  values: z.array(NullableCell).optional(),
  grid: z.array(z.array(NullableCell)).optional(),
  items: z.array(Cell).optional(),
  pointers: z.array(z.object({ name: z.string(), at: AiLocation })).optional(),
  marks: z
    .array(
      z.object({
        at: AiLocation,
        style: z.enum([
          "active",
          "compare",
          "window",
          "visited",
          "match",
          "result",
          "muted",
        ]),
      }),
    )
    .optional(),
  vars: z.array(z.object({ name: z.string(), value: z.string() })).optional(),
});

const AiStructure = z.union([
  z.object({
    id: z.string(),
    kind: z.enum(["array", "list"]),
    label: z.string(),
    values: z.array(Cell),
  }),
  z.object({
    id: z.string(),
    kind: z.literal("grid"),
    label: z.string(),
    grid: z.array(z.array(Cell)),
    rowLabels: z.array(z.string()).optional(),
    colLabels: z.array(z.string()).optional(),
  }),
  z.object({
    id: z.string(),
    kind: z.literal("tree"),
    label: z.string(),
    root: z.string(),
    nodes: z.array(
      z.object({
        id: z.string(),
        value: Cell,
        left: z.string().nullable().optional(),
        right: z.string().nullable().optional(),
      }),
    ),
  }),
  z.object({
    id: z.string(),
    kind: z.literal("graph"),
    label: z.string(),
    directed: z.boolean().optional(),
    nodes: z.array(z.object({ id: z.string(), label: z.string().optional() })),
    edges: z.array(
      z.object({
        from: z.string(),
        to: z.string(),
        weight: z.number().optional(),
      }),
    ),
  }),
  z.object({
    id: z.string(),
    kind: z.enum(["stack", "queue", "vars"]),
    label: z.string(),
  }),
]);

export const AiSpecSchema = z.object({
  approach: z.string(),
  summary: z.string(),
  complexity: z.object({ time: z.string(), space: z.string() }),
  code: z.object({ language: z.string(), lines: z.array(z.string()) }),
  structures: z.array(AiStructure).min(1),
  frames: z
    .array(
      z.object({
        line: z.number().optional(),
        explain: z.string(),
        states: z.array(AiFrameState),
      }),
    )
    .min(1),
});

type AiSpec = z.infer<typeof AiSpecSchema>;

function toLocation(location: z.infer<typeof AiLocation>): Location | null {
  if (location.kind === "index" && typeof location.index === "number") {
    return location.index;
  }
  if (
    location.kind === "cell" &&
    typeof location.row === "number" &&
    typeof location.col === "number"
  ) {
    return [location.row, location.col];
  }
  if (location.kind === "node" && location.node) return location.node;
  return null;
}

function toStructure(structure: AiSpec["structures"][number]): Structure {
  switch (structure.kind) {
    case "grid":
      return {
        id: structure.id,
        kind: "grid",
        label: structure.label,
        values: structure.grid,
        rowLabels: structure.rowLabels,
        colLabels: structure.colLabels,
      };
    case "tree":
      return {
        id: structure.id,
        kind: "tree",
        label: structure.label,
        root: structure.root,
        nodes: structure.nodes,
      };
    case "graph":
      return {
        id: structure.id,
        kind: "graph",
        label: structure.label,
        directed: structure.directed,
        nodes: structure.nodes,
        edges: structure.edges,
      };
    case "stack":
    case "queue":
      return { id: structure.id, kind: structure.kind, label: structure.label };
    case "vars":
      return { id: structure.id, kind: "vars", label: structure.label };
    default:
      return {
        id: structure.id,
        kind: structure.kind,
        label: structure.label,
        values: structure.values,
      };
  }
}

/**
 * Converts Claude's output into a VizSpec, dropping anything that points at a
 * structure or code line that does not exist. Structured outputs guarantee the
 * shape; only the renderer's own invariants are enforced here.
 */
export function toVizSpec(
  raw: unknown,
  meta: { title: string; slug: string },
): VizSpec {
  const parsed = AiSpecSchema.parse(raw);
  const structures = parsed.structures.map(toStructure);
  const knownIds = new Set(structures.map((structure) => structure.id));
  const lineCount = parsed.code.lines.length;

  const frames: Frame[] = parsed.frames.map((frame) => {
    const states: Record<string, FrameState> = {};

    for (const state of frame.states) {
      if (!knownIds.has(state.id)) continue;

      const pointers = (state.pointers ?? [])
        .map((pointer) => {
          const at = toLocation(pointer.at);
          return at === null ? null : { name: pointer.name, at };
        })
        .filter((pointer): pointer is { name: string; at: Location } => pointer !== null);

      const marks = (state.marks ?? [])
        .map((mark) => {
          const at = toLocation(mark.at);
          return at === null ? null : { at, style: mark.style };
        })
        .filter((mark): mark is NonNullable<typeof mark> => mark !== null);

      states[state.id] = {
        values: state.values,
        grid: state.grid,
        items: state.items,
        pointers: pointers.length > 0 ? pointers : undefined,
        marks: marks.length > 0 ? marks : undefined,
        vars: state.vars
          ? Object.fromEntries(state.vars.map((entry) => [entry.name, entry.value]))
          : undefined,
      };
    }

    return {
      line:
        frame.line !== undefined && frame.line >= 1 && frame.line <= lineCount
          ? frame.line
          : undefined,
      explain: frame.explain,
      states,
    };
  });

  return {
    title: meta.title,
    slug: meta.slug,
    source: "ai",
    approach: parsed.approach,
    summary: parsed.summary,
    complexity: parsed.complexity,
    code: parsed.code,
    structures,
    frames,
  };
}
