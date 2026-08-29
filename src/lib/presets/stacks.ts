import type { VizSpec } from "@/lib/spec";
import { lineFinder, Recorder, type Preset, type PresetContext } from "./util";

const validParentheses: Preset = {
  id: "valid-parentheses",
  name: "Stack matching",
  slugs: [
    "valid-parentheses",
    "min-stack",
    "simplify-path",
    "remove-all-adjacent-duplicates-in-string",
    "basic-calculator",
  ],
  tags: ["Stack"],
  keywords: ["parenthes", "bracket", "balanced", "stack"],
  build: (context: PresetContext): VizSpec => {
    const s = "([]{})[)".split("");
    const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

    const lines = [
      "def is_valid(s):",
      "    pairs = {')': '(', ']': '[', '}': '{'}",
      "    stack = []",
      "    for ch in s:",
      "        if ch not in pairs:",
      "            stack.append(ch)",
      "        elif not stack or stack.pop() != pairs[ch]:",
      "            return False",
      "    return not stack",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const stack: string[] = [];
    let valid = true;
    let i = 0;

    rec.step(at("stack = []"), "Start with an empty stack.", {
      s: {},
      stack: { items: [] },
    });

    for (; i < s.length; i++) {
      const ch = s[i];

      if (!(ch in pairs)) {
        stack.push(ch);
        rec.step(
          at("stack.append(ch)"),
          `'${ch}' opens a group — push it and wait for its partner.`,
          {
            s: { pointers: [{ name: "i", at: i }], marks: [{ at: i, style: "active" }] },
            stack: { items: [...stack] },
          },
        );
        continue;
      }

      if (stack.length === 0) {
        valid = false;
        rec.step(at("return False"), `'${ch}' closes a group that was never opened.`, {
          s: { pointers: [{ name: "i", at: i }], marks: [{ at: i, style: "muted" }] },
          stack: { items: [] },
        });
        break;
      }

      const top = stack[stack.length - 1];
      rec.step(
        at("elif not stack"),
        `'${ch}' must close a '${pairs[ch]}'. The top of the stack is '${top}'.`,
        {
          s: { pointers: [{ name: "i", at: i }], marks: [{ at: i, style: "compare" }] },
          stack: { items: [...stack] },
        },
      );

      stack.pop();
      if (top !== pairs[ch]) {
        valid = false;
        rec.step(
          at("return False"),
          `Mismatch — '${top}' cannot be closed by '${ch}'. The string is invalid.`,
          {
            s: { pointers: [{ name: "i", at: i }], marks: [{ at: i, style: "muted" }] },
            stack: { items: [...stack] },
          },
        );
        break;
      }

      rec.step(
        at("elif not stack"),
        `Matched pair — pop '${top}' off the stack.`,
        {
          s: { pointers: [{ name: "i", at: i }], marks: [{ at: i, style: "match" }] },
          stack: { items: [...stack] },
        },
      );
    }

    if (valid && i === s.length) {
      rec.step(
        at("return not stack"),
        stack.length === 0
          ? "Every group was closed and the stack is empty — valid."
          : `${stack.length} group(s) were never closed — invalid.`,
        { s: {}, stack: { items: [...stack] } },
      );
    }

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Stack of unmatched opening brackets",
      summary:
        "Brackets nest, so the most recently opened group must close first — exactly the last-in-first-out discipline of a stack. Push openers, and on each closer check that it matches the top. Anything else is invalid.",
      complexity: { time: "O(n)", space: "O(n)" },
      code: { language: "python", lines },
      structures: [
        { id: "s", kind: "array", label: "s", values: s },
        { id: "stack", kind: "stack", label: "stack" },
      ],
      frames: rec.frames,
    };
  },
};

const monotonicStack: Preset = {
  id: "monotonic-stack",
  name: "Monotonic stack",
  slugs: [
    "daily-temperatures",
    "next-greater-element-i",
    "next-greater-element-ii",
    "largest-rectangle-in-histogram",
    "trapping-rain-water",
  ],
  tags: ["Monotonic Stack"],
  keywords: ["next greater", "warmer", "histogram", "monotonic"],
  build: (context: PresetContext): VizSpec => {
    const temperatures = [73, 74, 75, 71, 69, 72, 76, 73];

    const lines = [
      "def daily_temperatures(temperatures):",
      "    answer = [0] * len(temperatures)",
      "    stack = []  # indices, temperatures decreasing",
      "    for i, temp in enumerate(temperatures):",
      "        while stack and temperatures[stack[-1]] < temp:",
      "            j = stack.pop()",
      "            answer[j] = i - j",
      "        stack.append(i)",
      "    return answer",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const answer: number[] = new Array(temperatures.length).fill(0);
    const stack: number[] = [];

    rec.step(
      at("stack = []"),
      "The stack holds indices still waiting for a warmer day, hottest at the bottom.",
      {
        temperatures: {},
        answer: { values: [...answer] },
        stack: { items: [] },
      },
    );

    for (let i = 0; i < temperatures.length; i++) {
      const temp = temperatures[i];

      rec.step(at("for i, temp"), `Today is day ${i} at ${temp}°.`, {
        temperatures: {
          pointers: [{ name: "i", at: i }],
          marks: [
            { at: i, style: "active" },
            ...stack.map((j) => ({ at: j, style: "window" as const })),
          ],
        },
        answer: { values: [...answer] },
        stack: { items: stack.map((j) => `${j}:${temperatures[j]}°`) },
      });

      while (stack.length > 0 && temperatures[stack[stack.length - 1]] < temp) {
        const j = stack.pop()!;
        answer[j] = i - j;
        rec.step(
          at("answer[j] = i - j"),
          `Day ${j} (${temperatures[j]}°) finally has a warmer day — ${i - j} day(s) later.`,
          {
            temperatures: {
              pointers: [
                { name: "j", at: j },
                { name: "i", at: i },
              ],
              marks: [
                { at: j, style: "match" },
                { at: i, style: "active" },
                ...stack.map((k) => ({ at: k, style: "window" as const })),
              ],
            },
            answer: {
              values: [...answer],
              marks: [{ at: j, style: "result" }],
            },
            stack: { items: stack.map((k) => `${k}:${temperatures[k]}°`) },
          },
        );
      }

      stack.push(i);
      rec.step(
        at("stack.append(i)"),
        `Nothing left on the stack is cooler than ${temp}°. Day ${i} now waits its turn.`,
        {
          temperatures: {
            pointers: [{ name: "i", at: i }],
            marks: stack.map((k) => ({ at: k, style: "window" as const })),
          },
          answer: { values: [...answer] },
          stack: { items: stack.map((k) => `${k}:${temperatures[k]}°`) },
        },
      );
    }

    rec.step(
      at("return answer"),
      `Indices still on the stack never see a warmer day, so they keep their 0.`,
      {
        temperatures: { marks: stack.map((k) => ({ at: k, style: "muted" as const })) },
        answer: {
          values: [...answer],
          marks: answer.map((_, k) => ({ at: k, style: "result" as const })),
        },
        stack: { items: stack.map((k) => `${k}:${temperatures[k]}°`) },
      },
    );

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Monotonic decreasing stack of pending indices",
      summary:
        "Keep indices whose answer is still unknown, in decreasing order of value. A new element resolves every pending index it beats — and since each index is pushed and popped at most once, the nested loop is still linear overall.",
      complexity: { time: "O(n)", space: "O(n)" },
      code: { language: "python", lines },
      structures: [
        {
          id: "temperatures",
          kind: "array",
          label: "temperatures",
          values: temperatures,
        },
        {
          id: "answer",
          kind: "array",
          label: "answer",
          values: new Array(temperatures.length).fill(0),
        },
        { id: "stack", kind: "stack", label: "stack (index:temp)" },
      ],
      frames: rec.frames,
    };
  },
};

export const stackPresets: Preset[] = [validParentheses, monotonicStack];
