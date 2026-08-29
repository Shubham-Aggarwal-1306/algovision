import type { VizSpec } from "@/lib/spec";
import { lineFinder, Recorder, type Preset, type PresetContext } from "./util";

const climbStairs: Preset = {
  id: "dp-1d",
  name: "One-dimensional DP table",
  slugs: [
    "climbing-stairs",
    "house-robber",
    "min-cost-climbing-stairs",
    "fibonacci-number",
    "coin-change",
    "longest-increasing-subsequence",
    "word-break",
  ],
  tags: ["Dynamic Programming"],
  keywords: ["climb", "rob", "fibonacci", "coin change", "ways to"],
  build: (context: PresetContext): VizSpec => {
    const n = 8;

    const lines = [
      "def climb_stairs(n):",
      "    dp = [0] * (n + 1)",
      "    dp[0], dp[1] = 1, 1",
      "    for i in range(2, n + 1):",
      "        dp[i] = dp[i - 1] + dp[i - 2]",
      "    return dp[n]",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const dp: (number | null)[] = new Array(n + 1).fill(null);
    dp[0] = 1;
    dp[1] = 1;

    rec.step(
      at("dp[0], dp[1]"),
      "Base cases: one way to stand still, one way to take a single step.",
      {
        dp: {
          values: [...dp],
          marks: [
            { at: 0, style: "match" },
            { at: 1, style: "match" },
          ],
        },
        state: { vars: { n } },
      },
    );

    for (let i = 2; i <= n; i++) {
      rec.step(
        at("dp[i] = dp[i - 1]"),
        `The last move onto step ${i} was either a 1-step from ${i - 1} or a 2-step from ${i - 2}, so add those counts: ${dp[i - 1]} + ${dp[i - 2]}.`,
        {
          dp: {
            values: [...dp],
            pointers: [{ name: "i", at: i }],
            marks: [
              { at: i - 2, style: "compare" },
              { at: i - 1, style: "compare" },
              { at: i, style: "active" },
            ],
          },
          state: { vars: { i, "dp[i-1]": dp[i - 1], "dp[i-2]": dp[i - 2] } },
        },
      );

      dp[i] = (dp[i - 1] as number) + (dp[i - 2] as number);

      rec.step(at("dp[i] = dp[i - 1]"), `dp[${i}] = ${dp[i]}.`, {
        dp: {
          values: [...dp],
          pointers: [{ name: "i", at: i }],
          marks: [
            ...Array.from({ length: i + 1 }, (_, k) => ({
              at: k,
              style: "visited" as const,
            })),
            { at: i, style: "match" },
          ],
        },
        state: { vars: { i, "dp[i]": dp[i] } },
      });
    }

    rec.step(at("return dp[n]"), `There are ${dp[n]} distinct ways to climb ${n} steps.`, {
      dp: { values: [...dp], marks: [{ at: n, style: "result" }] },
      state: { vars: { answer: dp[n] } },
    });

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Bottom-up dynamic programming over a 1-D table",
      summary:
        "Every state depends only on smaller states, so filling the table left to right guarantees each dependency is already computed. Recursion would recompute the same subproblems exponentially often; the table computes each exactly once.",
      complexity: { time: "O(n)", space: "O(n), reducible to O(1) with two variables" },
      code: { language: "python", lines },
      structures: [
        {
          id: "dp",
          kind: "array",
          label: "dp",
          values: Array.from({ length: n + 1 }, (_, i) => `i=${i}`),
        },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

const lcs: Preset = {
  id: "dp-grid",
  name: "Two-dimensional DP table",
  slugs: [
    "longest-common-subsequence",
    "edit-distance",
    "unique-paths",
    "minimum-path-sum",
    "maximal-square",
    "longest-palindromic-substring",
  ],
  keywords: [
    "common subsequence",
    "edit distance",
    "unique paths",
    "path sum",
    "two strings",
  ],
  build: (context: PresetContext): VizSpec => {
    const a = "ABCBDAB";
    const b = "BDCABA";

    const lines = [
      "def lcs(a, b):",
      "    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]",
      "    for i in range(1, len(a) + 1):",
      "        for j in range(1, len(b) + 1):",
      "            if a[i - 1] == b[j - 1]:",
      "                dp[i][j] = dp[i - 1][j - 1] + 1",
      "            else:",
      "                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])",
      "    return dp[len(a)][len(b)]",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const rows = a.length + 1;
    const cols = b.length + 1;
    const dp: number[][] = Array.from({ length: rows }, () =>
      new Array(cols).fill(0),
    );

    const snapshot = () => dp.map((row) => [...row]);

    rec.step(
      at("dp = [[0]"),
      "dp[i][j] is the LCS length of the first i characters of A and first j of B. Row and column 0 are empty prefixes, so they are all zero.",
      {
        dp: { grid: snapshot() },
        state: { vars: { A: a, B: b } },
      },
    );

    for (let i = 1; i < rows; i++) {
      for (let j = 1; j < cols; j++) {
        const ca = a[i - 1];
        const cb = b[j - 1];

        if (ca === cb) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
          rec.step(
            at("dp[i][j] = dp[i - 1][j - 1] + 1"),
            `A[${i - 1}] and B[${j - 1}] are both '${ca}' — extend the diagonal subproblem: ${dp[i - 1][j - 1]} + 1 = ${dp[i][j]}.`,
            {
              dp: {
                grid: snapshot(),
                pointers: [{ name: "i,j", at: [i, j] }],
                marks: [
                  { at: [i - 1, j - 1], style: "compare" },
                  { at: [i, j], style: "match" },
                ],
              },
              state: {
                vars: { "A[i-1]": ca, "B[j-1]": cb, "dp[i][j]": dp[i][j] },
              },
            },
          );
        } else {
          const up = dp[i - 1][j];
          const leftValue = dp[i][j - 1];
          dp[i][j] = Math.max(up, leftValue);
          rec.step(
            at("dp[i][j] = max"),
            `'${ca}' ≠ '${cb}', so drop one character: the best of ${up} (skip A's) and ${leftValue} (skip B's) is ${dp[i][j]}.`,
            {
              dp: {
                grid: snapshot(),
                pointers: [{ name: "i,j", at: [i, j] }],
                marks: [
                  { at: [i - 1, j], style: "compare" },
                  { at: [i, j - 1], style: "compare" },
                  { at: [i, j], style: "active" },
                ],
              },
              state: {
                vars: {
                  "A[i-1]": ca,
                  "B[j-1]": cb,
                  "dp[i-1][j]": up,
                  "dp[i][j-1]": leftValue,
                },
              },
            },
          );
        }
      }
    }

    rec.step(
      at("return dp[len(a)]"),
      `The bottom-right cell answers the full problem: the longest common subsequence has length ${dp[rows - 1][cols - 1]}.`,
      {
        dp: {
          grid: snapshot(),
          marks: [{ at: [rows - 1, cols - 1], style: "result" }],
        },
        state: { vars: { answer: dp[rows - 1][cols - 1] } },
      },
    );

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Bottom-up DP over a 2-D table of prefix pairs",
      summary:
        "Each cell answers a smaller version of the problem: the best result for one prefix of each string. A cell depends only on its neighbours above, left, and diagonally up-left, so filling row by row always has those ready. The bottom-right cell is the full answer.",
      complexity: { time: "O(m × n)", space: "O(m × n)" },
      code: { language: "python", lines },
      structures: [
        {
          id: "dp",
          kind: "grid",
          label: `dp  (A = "${a}", B = "${b}")`,
          values: Array.from({ length: rows }, () => new Array(cols).fill(0)),
          rowLabels: ["ε", ...a.split("")],
          colLabels: ["ε", ...b.split("")],
        },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

export const dpPresets: Preset[] = [climbStairs, lcs];
