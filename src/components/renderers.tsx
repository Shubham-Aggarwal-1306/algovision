"use client";

import type { Primitive, Structure } from "@/lib/spec";
import { cellClass, pointersAt, styleAt } from "./highlight";
import type { ResolvedState } from "./resolve";

function PointerTags({ names }: { names: string[] }) {
  return (
    <div className="flex h-5 items-end justify-center gap-1">
      {names.map((name) => (
        <span
          key={name}
          className="rounded-sm bg-amber-400 px-1 text-[10px] font-semibold leading-4 text-slate-950"
        >
          {name}
        </span>
      ))}
    </div>
  );
}

function display(value: Primitive | null | undefined): string {
  if (value === null || value === undefined) return "·";
  if (typeof value === "boolean") return value ? "T" : "F";
  return String(value);
}

function ArrayView({
  structure,
  state,
  showIndices = true,
}: {
  structure: Extract<Structure, { kind: "array" }>;
  state: ResolvedState;
  showIndices?: boolean;
}) {
  const values = state.values ?? structure.values;

  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex gap-1">
        {values.map((value, index) => (
          <div key={index} className="flex flex-col items-center">
            <PointerTags names={pointersAt(state.pointers, index)} />
            <div
              className={`flex h-11 min-w-11 items-center justify-center rounded-md border px-2 font-mono text-sm transition-colors duration-200 ${cellClass(
                styleAt(state.marks, index),
              )}`}
            >
              {display(value)}
            </div>
            {showIndices ? (
              <span className="mt-1 font-mono text-[10px] text-slate-600">{index}</span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function ListView({
  structure,
  state,
}: {
  structure: Extract<Structure, { kind: "list" }>;
  state: ResolvedState;
}) {
  const values = state.values ?? structure.values;

  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex items-end gap-0">
        {values.map((value, index) => (
          <div key={index} className="flex items-end">
            <div className="flex flex-col items-center">
              <PointerTags names={pointersAt(state.pointers, index)} />
              <div
                className={`flex h-11 min-w-12 items-center justify-center rounded-md border px-2 font-mono text-sm transition-colors duration-200 ${cellClass(
                  styleAt(state.marks, index),
                )}`}
              >
                {display(value)}
              </div>
            </div>
            <span className="mb-3 px-1 text-slate-600">→</span>
          </div>
        ))}
        <span className="mb-3 font-mono text-xs text-slate-600">null</span>
      </div>
    </div>
  );
}

function GridView({
  structure,
  state,
}: {
  structure: Extract<Structure, { kind: "grid" }>;
  state: ResolvedState;
}) {
  const values = state.grid ?? structure.values;
  const { rowLabels, colLabels } = structure;

  return (
    <div className="overflow-x-auto pb-1">
      <table className="border-separate border-spacing-1">
        {colLabels ? (
          <thead>
            <tr>
              {rowLabels ? <th /> : null}
              {colLabels.map((label, index) => (
                <th
                  key={index}
                  className="font-mono text-[10px] font-normal text-slate-500"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {values.map((row, r) => (
            <tr key={r}>
              {rowLabels ? (
                <th className="pr-1 font-mono text-[10px] font-normal text-slate-500">
                  {rowLabels[r] ?? r}
                </th>
              ) : null}
              {row.map((value, c) => {
                const names = pointersAt(state.pointers, [r, c]);
                return (
                  <td key={c} className="p-0">
                    <div
                      className={`relative flex h-10 w-10 items-center justify-center rounded-md border font-mono text-sm transition-colors duration-200 ${cellClass(
                        styleAt(state.marks, [r, c]),
                      )}`}
                    >
                      {display(value)}
                      {names.length > 0 ? (
                        <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-sm bg-amber-400 px-1 text-[9px] font-semibold leading-3 text-slate-950">
                          {names.join(",")}
                        </span>
                      ) : null}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TreeView({
  structure,
  state,
}: {
  structure: Extract<Structure, { kind: "tree" }>;
  state: ResolvedState;
}) {
  const byId = new Map(structure.nodes.map((node) => [node.id, node]));

  // In-order x placement, depth-based y. Keeps siblings from overlapping
  // without needing a full tidy-tree implementation.
  const positions = new Map<string, { x: number; y: number }>();
  let cursor = 0;
  const place = (id: string | null | undefined, depth: number) => {
    if (!id) return;
    const node = byId.get(id);
    if (!node) return;
    place(node.left, depth + 1);
    positions.set(id, { x: cursor++, y: depth });
    place(node.right, depth + 1);
  };
  place(structure.root, 0);

  const columns = Math.max(cursor, 1);
  const depth = Math.max(...[...positions.values()].map((p) => p.y), 0) + 1;
  const stepX = 56;
  const stepY = 64;
  const width = columns * stepX;
  const height = depth * stepY;
  const cx = (x: number) => x * stepX + stepX / 2;
  const cy = (y: number) => y * stepY + 26;

  return (
    <div className="overflow-x-auto pb-1">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="max-w-full"
        role="img"
        aria-label={structure.label}
      >
        {structure.nodes.flatMap((node) => {
          const from = positions.get(node.id);
          if (!from) return [];
          return [node.left, node.right].flatMap((childId) => {
            const to = childId ? positions.get(childId) : undefined;
            if (!to || !childId) return [];
            return (
              <line
                key={`${node.id}-${childId}`}
                x1={cx(from.x)}
                y1={cy(from.y)}
                x2={cx(to.x)}
                y2={cy(to.y)}
                stroke="rgb(51 65 85)"
                strokeWidth={1.5}
              />
            );
          });
        })}
        {structure.nodes.map((node) => {
          const position = positions.get(node.id);
          if (!position) return null;
          const style = styleAt(state.marks, node.id);
          const fill =
            style === "active"
              ? "rgb(251 191 36)"
              : style === "result" || style === "match"
                ? "rgb(52 211 153)"
                : style === "window"
                  ? "rgb(56 189 248)"
                  : style === "visited"
                    ? "rgb(51 65 85)"
                    : style === "muted"
                      ? "rgb(30 41 59)"
                      : "rgb(15 23 42)";
          const stroke =
            style === "active"
              ? "rgb(253 230 138)"
              : style === "result" || style === "match"
                ? "rgb(110 231 183)"
                : "rgb(71 85 105)";
          const text =
            style === "active" || style === "result" || style === "match"
              ? "rgb(2 6 23)"
              : "rgb(226 232 240)";
          const names = pointersAt(state.pointers, node.id);

          return (
            <g key={node.id} className="transition-all duration-200">
              <circle
                cx={cx(position.x)}
                cy={cy(position.y)}
                r={17}
                fill={fill}
                stroke={stroke}
                strokeWidth={1.5}
              />
              <text
                x={cx(position.x)}
                y={cy(position.y) + 4}
                textAnchor="middle"
                fontSize={12}
                fontFamily="var(--font-geist-mono), monospace"
                fill={text}
              >
                {display(node.value)}
              </text>
              {names.length > 0 ? (
                <text
                  x={cx(position.x)}
                  y={cy(position.y) - 23}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="rgb(251 191 36)"
                >
                  {names.join(",")}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function GraphView({
  structure,
  state,
}: {
  structure: Extract<Structure, { kind: "graph" }>;
  state: ResolvedState;
}) {
  const count = structure.nodes.length;
  const radius = Math.max(70, count * 16);
  const size = radius * 2 + 60;
  const center = size / 2;

  const positions = new Map(
    structure.nodes.map((node, index) => {
      const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
      return [
        node.id,
        { x: center + radius * Math.cos(angle), y: center + radius * Math.sin(angle) },
      ] as const;
    }),
  );

  return (
    <div className="overflow-x-auto pb-1">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="max-w-full"
        role="img"
        aria-label={structure.label}
      >
        {structure.edges.map((edge, index) => {
          const from = positions.get(edge.from);
          const to = positions.get(edge.to);
          if (!from || !to) return null;
          return (
            <g key={index}>
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="rgb(51 65 85)"
                strokeWidth={1.5}
              />
              {edge.weight !== undefined ? (
                <text
                  x={(from.x + to.x) / 2}
                  y={(from.y + to.y) / 2 - 4}
                  textAnchor="middle"
                  fontSize={10}
                  fill="rgb(100 116 139)"
                >
                  {edge.weight}
                </text>
              ) : null}
            </g>
          );
        })}
        {structure.nodes.map((node) => {
          const position = positions.get(node.id);
          if (!position) return null;
          const style = styleAt(state.marks, node.id);
          const fill =
            style === "active"
              ? "rgb(251 191 36)"
              : style === "result" || style === "match"
                ? "rgb(52 211 153)"
                : style === "window"
                  ? "rgb(56 189 248)"
                  : style === "visited"
                    ? "rgb(51 65 85)"
                    : "rgb(15 23 42)";
          const text =
            style === "active" || style === "result" || style === "match"
              ? "rgb(2 6 23)"
              : "rgb(226 232 240)";
          const names = pointersAt(state.pointers, node.id);

          return (
            <g key={node.id}>
              <circle
                cx={position.x}
                cy={position.y}
                r={18}
                fill={fill}
                stroke="rgb(71 85 105)"
                strokeWidth={1.5}
              />
              <text
                x={position.x}
                y={position.y + 4}
                textAnchor="middle"
                fontSize={12}
                fontFamily="var(--font-geist-mono), monospace"
                fill={text}
              >
                {node.label ?? node.id}
              </text>
              {names.length > 0 ? (
                <text
                  x={position.x}
                  y={position.y - 25}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="rgb(251 191 36)"
                >
                  {names.join(",")}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function StackView({
  structure,
  state,
}: {
  structure: Extract<Structure, { kind: "stack" | "queue" }>;
  state: ResolvedState;
}) {
  const items = state.items ?? [];

  if (items.length === 0) {
    return (
      <div className="flex h-11 items-center rounded-md border border-dashed border-slate-700 px-3 text-xs text-slate-600">
        empty
      </div>
    );
  }

  if (structure.kind === "queue") {
    return (
      <div className="overflow-x-auto pb-1">
        <div className="flex items-center gap-1">
          <span className="text-[10px] uppercase tracking-wide text-slate-600">
            front
          </span>
          {items.map((item, index) => (
            <div
              key={index}
              className="flex h-10 min-w-10 items-center justify-center rounded-md border border-sky-400/50 bg-sky-500/10 px-2 font-mono text-sm text-sky-100"
            >
              {display(item)}
            </div>
          ))}
          <span className="text-[10px] uppercase tracking-wide text-slate-600">
            back
          </span>
        </div>
      </div>
    );
  }

  // Stacks grow upward, so the last item is drawn first.
  return (
    <div className="flex flex-col-reverse items-start gap-1">
      {items.map((item, index) => (
        <div key={index} className="flex items-center gap-2">
          <div className="flex h-9 min-w-16 items-center justify-center rounded-md border border-sky-400/50 bg-sky-500/10 px-2 font-mono text-sm text-sky-100">
            {display(item)}
          </div>
          {index === items.length - 1 ? (
            <span className="text-[10px] uppercase tracking-wide text-slate-600">
              top
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function VarsView({ state }: { state: ResolvedState }) {
  const entries = Object.entries(state.vars ?? {});
  if (entries.length === 0) {
    return <p className="text-xs text-slate-600">—</p>;
  }
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-2">
      {entries.map(([key, value]) => (
        <div key={key} className="min-w-0">
          <dt className="font-mono text-[10px] uppercase tracking-wide text-slate-500">
            {key}
          </dt>
          <dd className="truncate font-mono text-sm text-slate-100">
            {display(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function StructurePanel({
  structure,
  state,
}: {
  structure: Structure;
  state: ResolvedState;
}) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
      <h3 className="mb-3 font-mono text-xs uppercase tracking-wider text-slate-500">
        {structure.label}
      </h3>
      {structure.kind === "array" ? (
        <ArrayView structure={structure} state={state} />
      ) : null}
      {structure.kind === "list" ? (
        <ListView structure={structure} state={state} />
      ) : null}
      {structure.kind === "grid" ? (
        <GridView structure={structure} state={state} />
      ) : null}
      {structure.kind === "tree" ? (
        <TreeView structure={structure} state={state} />
      ) : null}
      {structure.kind === "graph" ? (
        <GraphView structure={structure} state={state} />
      ) : null}
      {structure.kind === "stack" || structure.kind === "queue" ? (
        <StackView structure={structure} state={state} />
      ) : null}
      {structure.kind === "vars" ? <VarsView state={state} /> : null}
    </section>
  );
}
