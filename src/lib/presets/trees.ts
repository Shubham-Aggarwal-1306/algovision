import type { Structure, VizSpec } from "@/lib/spec";
import { lineFinder, Recorder, type Preset, type PresetContext } from "./util";

type TreeNode = {
  id: string;
  value: number;
  left: string | null;
  right: string | null;
};

/**
 *         1
 *       /   \
 *      2     3
 *     / \   /
 *    4   5 6
 */
const NODES: Record<string, TreeNode> = {
  n1: { id: "n1", value: 1, left: "n2", right: "n3" },
  n2: { id: "n2", value: 2, left: "n4", right: "n5" },
  n3: { id: "n3", value: 3, left: "n6", right: null },
  n4: { id: "n4", value: 4, left: null, right: null },
  n5: { id: "n5", value: 5, left: null, right: null },
  n6: { id: "n6", value: 6, left: null, right: null },
};

const treeStructure = (label: string): Structure => ({
  id: "tree",
  kind: "tree",
  label,
  root: "n1",
  nodes: Object.values(NODES),
});

const inorder: Preset = {
  id: "tree-inorder",
  name: "Iterative in-order traversal",
  slugs: [
    "binary-tree-inorder-traversal",
    "binary-tree-preorder-traversal",
    "validate-binary-search-tree",
    "kth-smallest-element-in-a-bst",
    "search-in-a-binary-search-tree",
  ],
  tags: ["Binary Search Tree", "Depth-First Search"],
  keywords: ["inorder", "preorder", "postorder", "binary search tree", "dfs"],
  build: (context: PresetContext): VizSpec => {
    const lines = [
      "def inorder(root):",
      "    result, stack = [], []",
      "    node = root",
      "    while node or stack:",
      "        while node:",
      "            stack.append(node)",
      "            node = node.left",
      "        node = stack.pop()",
      "        result.append(node.val)",
      "        node = node.right",
      "    return result",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const result: number[] = [];
    const stack: string[] = [];
    const visited: string[] = [];
    let node: string | null = "n1";

    const marks = (active?: string | null) => [
      ...visited.map((id) => ({ at: id, style: "visited" as const })),
      ...stack.map((id) => ({ at: id, style: "window" as const })),
      ...(active ? [{ at: active, style: "active" as const }] : []),
    ];

    rec.step(at("result, stack"), "Empty output list and an empty stack.", {
      tree: { marks: [] },
      stack: { items: [] },
      result: { values: [] },
    });

    while (node !== null || stack.length > 0) {
      while (node !== null) {
        stack.push(node);
        const current: TreeNode = NODES[node];
        rec.step(
          at("stack.append(node)"),
          `Push ${current.value} and keep going left — in-order visits the whole left subtree first.`,
          {
            tree: { marks: marks(node) },
            stack: { items: stack.map((id) => NODES[id].value) },
            result: { values: [...result] },
          },
        );
        node = current.left;
      }

      const popped = stack.pop()!;
      visited.push(popped);
      result.push(NODES[popped].value);

      rec.step(
        at("result.append(node.val)"),
        `${NODES[popped].value} has no unvisited left child, so record it.`,
        {
          tree: { marks: marks(popped) },
          stack: { items: stack.map((id) => NODES[id].value) },
          result: {
            values: [...result],
            marks: [{ at: result.length - 1, style: "result" }],
          },
        },
      );

      node = NODES[popped].right;
      if (node) {
        rec.step(
          at("node = node.right"),
          `Now descend into ${NODES[popped].value}'s right subtree.`,
          {
            tree: { marks: marks(node) },
            stack: { items: stack.map((id) => NODES[id].value) },
            result: { values: [...result] },
          },
        );
      }
    }

    rec.step(at("return result"), `In-order sequence: ${result.join(", ")}.`, {
      tree: { marks: visited.map((id) => ({ at: id, style: "result" as const })) },
      stack: { items: [] },
      result: {
        values: [...result],
        marks: result.map((_, k) => ({ at: k, style: "result" as const })),
      },
    });

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Iterative in-order traversal with an explicit stack",
      summary:
        "In-order means left subtree, node, right subtree. The stack replaces recursion: descend left pushing every node, then pop to record a node whose left side is finished, then pivot into its right subtree. On a BST this emits values in sorted order.",
      complexity: { time: "O(n)", space: "O(h) for the stack, h = tree height" },
      code: { language: "python", lines },
      structures: [
        treeStructure("root"),
        { id: "stack", kind: "stack", label: "stack" },
        { id: "result", kind: "array", label: "result", values: [] },
      ],
      frames: rec.frames,
    };
  },
};

const levelOrder: Preset = {
  id: "tree-level-order",
  name: "Level-order traversal (BFS)",
  slugs: [
    "binary-tree-level-order-traversal",
    "maximum-depth-of-binary-tree",
    "binary-tree-right-side-view",
    "average-of-levels-in-binary-tree",
    "minimum-depth-of-binary-tree",
  ],
  tags: ["Breadth-First Search"],
  keywords: ["level order", "depth of binary tree", "bfs", "right side view"],
  build: (context: PresetContext): VizSpec => {
    const lines = [
      "from collections import deque",
      "",
      "def level_order(root):",
      "    if not root:",
      "        return []",
      "    levels, queue = [], deque([root])",
      "    while queue:",
      "        level = []",
      "        for _ in range(len(queue)):",
      "            node = queue.popleft()",
      "            level.append(node.val)",
      "            if node.left:  queue.append(node.left)",
      "            if node.right: queue.append(node.right)",
      "        levels.append(level)",
      "    return levels",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const queue: string[] = ["n1"];
    const visited: string[] = [];
    const levels: number[][] = [];

    const marks = (active?: string) => [
      ...visited.map((id) => ({ at: id, style: "visited" as const })),
      ...queue.map((id) => ({ at: id, style: "window" as const })),
      ...(active ? [{ at: active, style: "active" as const }] : []),
    ];

    rec.step(at("levels, queue"), "Seed the queue with the root.", {
      tree: { marks: marks() },
      queue: { items: queue.map((id) => NODES[id].value) },
      state: { vars: { depth: 0, levels: "[]" } },
    });

    while (queue.length > 0) {
      const width = queue.length;
      const level: number[] = [];

      rec.step(
        at("for _ in range(len(queue))"),
        `The queue holds exactly the ${width} node(s) at depth ${levels.length} — snapshot that count to separate levels.`,
        {
          tree: { marks: marks() },
          queue: { items: queue.map((id) => NODES[id].value) },
          state: { vars: { depth: levels.length, width } },
        },
      );

      for (let k = 0; k < width; k++) {
        const id = queue.shift()!;
        const current = NODES[id];
        visited.push(id);
        level.push(current.value);

        const children = [current.left, current.right].filter(
          (child): child is string => child !== null,
        );
        queue.push(...children);

        rec.step(
          at("level.append(node.val)"),
          children.length === 0
            ? `Visit ${current.value}; it is a leaf, so nothing is enqueued.`
            : `Visit ${current.value} and enqueue its ${children.length === 1 ? "child" : "children"} ${children.map((c) => NODES[c].value).join(" and ")}.`,
          {
            tree: { marks: marks(id) },
            queue: { items: queue.map((q) => NODES[q].value) },
            state: {
              vars: {
                depth: levels.length,
                level: `[${level.join(", ")}]`,
              },
            },
          },
        );
      }

      levels.push(level);
      rec.step(at("levels.append(level)"), `Depth ${levels.length - 1} complete: [${level.join(", ")}].`, {
        tree: { marks: marks() },
        queue: { items: queue.map((q) => NODES[q].value) },
        state: {
          vars: {
            depth: levels.length,
            levels: `[${levels.map((l) => `[${l.join(",")}]`).join(", ")}]`,
          },
        },
      });
    }

    rec.step(
      at("return levels"),
      `The queue is empty. The tree has ${levels.length} levels, so its maximum depth is ${levels.length}.`,
      {
        tree: { marks: visited.map((id) => ({ at: id, style: "result" as const })) },
        queue: { items: [] },
        state: {
          vars: {
            answer: `[${levels.map((l) => `[${l.join(",")}]`).join(", ")}]`,
            depth: levels.length,
          },
        },
      },
    );

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Breadth-first traversal with a queue",
      summary:
        "A queue visits nodes in the order they were discovered, which is level by level. Recording the queue's length before draining a level is what keeps the levels separate — everything currently queued is at the same depth.",
      complexity: { time: "O(n)", space: "O(w) for the widest level" },
      code: { language: "python", lines },
      structures: [
        treeStructure("root"),
        { id: "queue", kind: "queue", label: "queue" },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

export const treePresets: Preset[] = [inorder, levelOrder];
