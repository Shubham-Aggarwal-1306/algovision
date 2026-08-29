import type { VizSpec } from "@/lib/spec";
import { lineFinder, Recorder, type Preset, type PresetContext } from "./util";

const gridFlood: Preset = {
  id: "grid-flood-fill",
  name: "Grid DFS / flood fill",
  slugs: [
    "number-of-islands",
    "max-area-of-island",
    "flood-fill",
    "surrounded-regions",
    "rotting-oranges",
    "pacific-atlantic-water-flow",
  ],
  tags: ["Matrix", "Union Find"],
  keywords: ["island", "grid", "flood fill", "matrix", "region"],
  build: (context: PresetContext): VizSpec => {
    const grid = [
      ["1", "1", "0", "0", "0"],
      ["1", "1", "0", "0", "1"],
      ["0", "0", "1", "0", "1"],
      ["0", "0", "0", "1", "1"],
    ];

    const lines = [
      "def num_islands(grid):",
      "    rows, cols = len(grid), len(grid[0])",
      "    count = 0",
      "",
      "    def sink(r, c):",
      "        if r < 0 or r >= rows or c < 0 or c >= cols:",
      "            return",
      "        if grid[r][c] != '1':",
      "            return",
      "        grid[r][c] = '#'",
      "        sink(r + 1, c); sink(r - 1, c)",
      "        sink(r, c + 1); sink(r, c - 1)",
      "",
      "    for r in range(rows):",
      "        for c in range(cols):",
      "            if grid[r][c] == '1':",
      "                count += 1",
      "                sink(r, c)",
      "    return count",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const working = grid.map((row) => [...row]);
    const rows = grid.length;
    const cols = grid[0].length;
    let count = 0;

    const snapshot = () => working.map((row) => [...row]);

    rec.step(at("count = 0"), "Scan the grid for land that has not been claimed yet.", {
      grid: { grid: snapshot() },
      state: { vars: { count: 0 } },
    });

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (working[r][c] !== "1") continue;

        count += 1;
        rec.step(
          at("count += 1"),
          `Unclaimed land at (${r}, ${c}) — that is island #${count}.`,
          {
            grid: {
              grid: snapshot(),
              marks: [{ at: [r, c], style: "active" }],
              pointers: [{ name: "start", at: [r, c] }],
            },
            state: { vars: { count } },
          },
        );

        // Iterative DFS so the frame order matches the recursion the code shows.
        const stack: [number, number][] = [[r, c]];
        while (stack.length > 0) {
          const [cr, cc] = stack.pop()!;
          if (cr < 0 || cr >= rows || cc < 0 || cc >= cols) continue;
          if (working[cr][cc] !== "1") continue;

          working[cr][cc] = "#";
          const neighbours: [number, number][] = [
            [cr + 1, cc],
            [cr - 1, cc],
            [cr, cc + 1],
            [cr, cc - 1],
          ];
          const live = neighbours.filter(
            ([nr, nc]) =>
              nr >= 0 && nr < rows && nc >= 0 && nc < cols && working[nr][nc] === "1",
          );
          stack.push(...neighbours);

          rec.step(
            at("grid[r][c] = '#'"),
            live.length === 0
              ? `Sink (${cr}, ${cc}). No unvisited land adjoins it — this branch is finished.`
              : `Sink (${cr}, ${cc}) and queue its ${live.length} adjoining land cell(s).`,
            {
              grid: {
                grid: snapshot(),
                marks: [
                  { at: [cr, cc], style: "visited" },
                  ...live.map(([nr, nc]) => ({
                    at: [nr, nc] as [number, number],
                    style: "compare" as const,
                  })),
                ],
                pointers: [{ name: "cur", at: [cr, cc] }],
              },
              state: { vars: { count, frontier: stack.length } },
            },
          );
        }

        rec.step(
          at("sink(r, c)"),
          `Island #${count} is fully sunk — every one of its cells is now '#', so the outer scan can never count it twice.`,
          {
            grid: { grid: snapshot() },
            state: { vars: { count } },
          },
        );
      }
    }

    rec.step(at("return count"), `The grid contains ${count} islands.`, {
      grid: { grid: snapshot() },
      state: { vars: { answer: count } },
    });

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Depth-first flood fill, sinking each island as it is found",
      summary:
        "Scan for a land cell that hasn't been claimed. Each one starts a new island, and a depth-first flood fill immediately overwrites every connected cell so the scan can't count the same island again. Every cell is visited a constant number of times.",
      complexity: { time: "O(rows × cols)", space: "O(rows × cols) worst-case stack" },
      code: { language: "python", lines },
      structures: [
        { id: "grid", kind: "grid", label: "grid", values: grid },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

const graphBfs: Preset = {
  id: "graph-bfs",
  name: "Breadth-first search on a graph",
  slugs: [
    "number-of-provinces",
    "course-schedule",
    "clone-graph",
    "word-ladder",
    "find-if-path-exists-in-graph",
    "keys-and-rooms",
  ],
  tags: ["Graph", "Topological Sort"],
  keywords: ["graph", "shortest path", "connected", "adjacency", "provinces"],
  build: (context: PresetContext): VizSpec => {
    const adjacency: Record<string, string[]> = {
      A: ["B", "C"],
      B: ["A", "D"],
      C: ["A", "D", "E"],
      D: ["B", "C", "F"],
      E: ["C", "F"],
      F: ["D", "E", "G"],
      G: ["F"],
    };
    const start = "A";

    const lines = [
      "from collections import deque",
      "",
      "def bfs(graph, start):",
      "    dist = {start: 0}",
      "    queue = deque([start])",
      "    while queue:",
      "        node = queue.popleft()",
      "        for neighbor in graph[node]:",
      "            if neighbor not in dist:",
      "                dist[neighbor] = dist[node] + 1",
      "                queue.append(neighbor)",
      "    return dist",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const dist: Record<string, number> = { [start]: 0 };
    const queue: string[] = [start];
    const done: string[] = [];

    const distText = () =>
      `{${Object.entries(dist)
        .map(([k, v]) => `${k}:${v}`)
        .join(", ")}}`;

    const marks = (active?: string) => [
      ...done.map((id) => ({ at: id, style: "visited" as const })),
      ...queue.map((id) => ({ at: id, style: "window" as const })),
      ...(active ? [{ at: active, style: "active" as const }] : []),
    ];

    rec.step(at("queue = deque"), `Start at ${start} with distance 0.`, {
      graph: { marks: marks() },
      queue: { items: [...queue] },
      state: { vars: { dist: distText() } },
    });

    while (queue.length > 0) {
      const node = queue.shift()!;
      done.push(node);

      rec.step(at("node = queue.popleft()"), `Dequeue ${node} (distance ${dist[node]}).`, {
        graph: { marks: marks(node) },
        queue: { items: [...queue] },
        state: { vars: { node, dist: distText() } },
      });

      for (const neighbor of adjacency[node]) {
        if (neighbor in dist) {
          rec.step(
            at("if neighbor not in dist"),
            `${neighbor} already has a distance — a later path can never be shorter, so skip it.`,
            {
              graph: {
                marks: [...marks(node), { at: neighbor, style: "muted" }],
              },
              queue: { items: [...queue] },
              state: { vars: { node, neighbor, dist: distText() } },
            },
          );
          continue;
        }

        dist[neighbor] = dist[node] + 1;
        queue.push(neighbor);
        rec.step(
          at("queue.append(neighbor)"),
          `First time reaching ${neighbor}: distance ${dist[neighbor]}. Enqueue it.`,
          {
            graph: {
              marks: [...marks(node), { at: neighbor, style: "match" }],
            },
            queue: { items: [...queue] },
            state: { vars: { node, neighbor, dist: distText() } },
          },
        );
      }
    }

    rec.step(at("return dist"), `Every reachable node has its shortest hop count.`, {
      graph: { marks: done.map((id) => ({ at: id, style: "result" as const })) },
      queue: { items: [] },
      state: { vars: { answer: distText() } },
    });

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Breadth-first search with a visited/distance map",
      summary:
        "BFS explores in rings of increasing distance, so the first time it reaches a node is along a shortest path — which is why a node's distance is never revised once set. The visited map is what keeps the traversal from looping forever on a cyclic graph.",
      complexity: { time: "O(V + E)", space: "O(V)" },
      code: { language: "python", lines },
      structures: [
        {
          id: "graph",
          kind: "graph",
          label: "graph",
          nodes: Object.keys(adjacency).map((id) => ({ id })),
          edges: Object.entries(adjacency).flatMap(([from, tos]) =>
            tos.filter((to) => from < to).map((to) => ({ from, to })),
          ),
        },
        { id: "queue", kind: "queue", label: "queue" },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

export const graphPresets: Preset[] = [gridFlood, graphBfs];
