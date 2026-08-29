import type { VizSpec } from "@/lib/spec";
import { lineFinder, Recorder, type Preset, type PresetContext } from "./util";

const twoSumHash: Preset = {
  id: "two-sum-hash",
  name: "Hash map complement lookup",
  slugs: ["two-sum"],
  tags: ["Hash Table"],
  keywords: ["two sum", "pair", "complement"],
  build: (context: PresetContext): VizSpec => {
    // Ordered so the complement is found late — a match on the second element
    // would end the trace before the map does anything interesting.
    const nums = [11, 15, 3, 7, 2, 6];
    const target = 9;

    const lines = [
      "def two_sum(nums, target):",
      "    seen = {}",
      "    for i, num in enumerate(nums):",
      "        complement = target - num",
      "        if complement in seen:",
      "            return [seen[complement], i]",
      "        seen[num] = i",
      "    return []",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const seen = new Map<number, number>();
    const seenText = () =>
      seen.size === 0
        ? "{}"
        : `{${[...seen].map(([k, v]) => `${k}: ${v}`).join(", ")}}`;

    rec.step(at("seen = {}"), "Start with an empty map of value → index.", {
      nums: {},
      state: { vars: { target, seen: "{}" } },
    });

    for (let i = 0; i < nums.length; i++) {
      const num = nums[i];
      const complement = target - num;

      rec.step(at("for i, num"), `Examine index ${i}, value ${num}.`, {
        nums: { pointers: [{ name: "i", at: i }], marks: [{ at: i, style: "active" }] },
        state: { vars: { target, num, seen: seenText() } },
      });

      rec.step(
        at("complement ="),
        `The number that would complete the pair is ${target} − ${num} = ${complement}.`,
        {
          nums: { pointers: [{ name: "i", at: i }], marks: [{ at: i, style: "active" }] },
          state: { vars: { target, num, complement, seen: seenText() } },
        },
      );

      if (seen.has(complement)) {
        const j = seen.get(complement)!;
        rec.step(
          at("return [seen[complement]"),
          `${complement} is already in the map at index ${j} — that's the answer.`,
          {
            nums: {
              pointers: [
                { name: "j", at: j },
                { name: "i", at: i },
              ],
              marks: [
                { at: j, style: "result" },
                { at: i, style: "result" },
              ],
            },
            state: { vars: { answer: `[${j}, ${i}]`, seen: seenText() } },
          },
        );
        break;
      }

      seen.set(num, i);
      rec.step(
        at("seen[num] = i"),
        `${complement} is not in the map, so record ${num} → ${i} and move on.`,
        {
          nums: {
            pointers: [{ name: "i", at: i }],
            marks: [
              ...Array.from({ length: i + 1 }, (_, k) => ({
                at: k,
                style: "visited" as const,
              })),
            ],
          },
          state: { vars: { target, seen: seenText() } },
        },
      );
    }

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Hash map complement lookup",
      summary:
        "Walk the array once. At each element ask: have I already seen the number that would complete the pair? A hash map answers that in O(1), so the whole scan is linear instead of the O(n²) every-pair comparison.",
      complexity: { time: "O(n)", space: "O(n)" },
      code: { language: "python", lines },
      structures: [
        { id: "nums", kind: "array", label: "nums", values: nums },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

const twoPointersSorted: Preset = {
  id: "two-pointers-sorted",
  name: "Two pointers on a sorted array",
  slugs: [
    "two-sum-ii-input-array-is-sorted",
    "3sum",
    "valid-palindrome",
    "reverse-string",
    "squares-of-a-sorted-array",
  ],
  tags: ["Two Pointers"],
  keywords: ["sorted", "two pointers", "palindrome"],
  build: (context: PresetContext): VizSpec => {
    // Target chosen so both pointers move before they meet.
    const numbers = [2, 3, 5, 8, 11, 15, 19];
    const target = 16;

    const lines = [
      "def two_sum_sorted(numbers, target):",
      "    left, right = 0, len(numbers) - 1",
      "    while left < right:",
      "        total = numbers[left] + numbers[right]",
      "        if total == target:",
      "            return [left + 1, right + 1]",
      "        elif total < target:",
      "            left += 1",
      "        else:",
      "            right -= 1",
      "    return []",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    let left = 0;
    let right = numbers.length - 1;

    const window = (l: number, r: number) =>
      Array.from({ length: r - l + 1 }, (_, k) => ({
        at: l + k,
        style: "window" as const,
      }));

    rec.step(
      at("left, right ="),
      "Anchor one pointer at each end of the sorted array.",
      {
        numbers: {
          pointers: [
            { name: "L", at: left },
            { name: "R", at: right },
          ],
          marks: window(left, right),
        },
        state: { vars: { target } },
      },
    );

    while (left < right) {
      const total = numbers[left] + numbers[right];
      rec.step(
        at("total = numbers[left]"),
        `${numbers[left]} + ${numbers[right]} = ${total}.`,
        {
          numbers: {
            pointers: [
              { name: "L", at: left },
              { name: "R", at: right },
            ],
            marks: [
              ...window(left, right),
              { at: left, style: "compare" },
              { at: right, style: "compare" },
            ],
          },
          state: { vars: { target, total } },
        },
      );

      if (total === target) {
        rec.step(at("return [left + 1"), `That matches the target — done.`, {
          numbers: {
            pointers: [
              { name: "L", at: left },
              { name: "R", at: right },
            ],
            marks: [
              { at: left, style: "result" },
              { at: right, style: "result" },
            ],
          },
          state: { vars: { target, total, answer: `[${left + 1}, ${right + 1}]` } },
        });
        break;
      }

      if (total < target) {
        left += 1;
        rec.step(
          at("left += 1"),
          `${total} is below ${target}. Only a larger left value can help, so move L right.`,
          {
            numbers: {
              pointers: [
                { name: "L", at: left },
                { name: "R", at: right },
              ],
              marks: [
                ...window(left, right),
                ...Array.from({ length: left }, (_, k) => ({
                  at: k,
                  style: "muted" as const,
                })),
              ],
            },
            state: { vars: { target, total } },
          },
        );
      } else {
        right -= 1;
        rec.step(
          at("right -= 1"),
          `${total} overshoots ${target}. Shrink from the right to reduce the sum.`,
          {
            numbers: {
              pointers: [
                { name: "L", at: left },
                { name: "R", at: right },
              ],
              marks: [
                ...window(left, right),
                ...Array.from({ length: numbers.length - 1 - right }, (_, k) => ({
                  at: right + 1 + k,
                  style: "muted" as const,
                })),
              ],
            },
            state: { vars: { target, total } },
          },
        );
      }
    }

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Two pointers converging from both ends",
      summary:
        "Because the array is sorted, the sum at the two ends tells you which pointer to move: too small means the left value must grow, too large means the right value must shrink. Each step eliminates a whole column of candidate pairs, so one pass suffices.",
      complexity: { time: "O(n)", space: "O(1)" },
      code: { language: "python", lines },
      structures: [
        { id: "numbers", kind: "array", label: "numbers (sorted)", values: numbers },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

const slidingWindow: Preset = {
  id: "sliding-window-unique",
  name: "Sliding window with a seen set",
  slugs: [
    "longest-substring-without-repeating-characters",
    "minimum-window-substring",
    "longest-repeating-character-replacement",
    "permutation-in-string",
    "maximum-average-subarray-i",
    "fruit-into-baskets",
  ],
  tags: ["Sliding Window"],
  keywords: ["substring", "subarray", "window", "consecutive"],
  build: (context: PresetContext): VizSpec => {
    const s = "abcabcbb".split("");

    const lines = [
      "def length_of_longest_substring(s):",
      "    window = set()",
      "    left = 0",
      "    best = 0",
      "    for right, ch in enumerate(s):",
      "        while ch in window:",
      "            window.remove(s[left])",
      "            left += 1",
      "        window.add(ch)",
      "        best = max(best, right - left + 1)",
      "    return best",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const windowSet = new Set<string>();
    let left = 0;
    let best = 0;
    let bestRange: [number, number] = [0, 0];

    const windowMarks = (l: number, r: number) =>
      Array.from({ length: r - l + 1 }, (_, k) => ({
        at: l + k,
        style: "window" as const,
      }));

    rec.step(at("window = set()"), "Empty window, both pointers at the start.", {
      s: { pointers: [{ name: "L", at: 0 }] },
      state: { vars: { window: "{}", best: 0 } },
    });

    for (let right = 0; right < s.length; right++) {
      const ch = s[right];

      rec.step(at("for right, ch"), `Extend the window to include '${ch}'.`, {
        s: {
          pointers: [
            { name: "L", at: left },
            { name: "R", at: right },
          ],
          marks: [...windowMarks(left, right - 1), { at: right, style: "active" }],
        },
        state: {
          vars: { window: `{${[...windowSet].join(", ")}}`, best },
        },
      });

      while (windowSet.has(ch)) {
        rec.step(
          at("window.remove"),
          `'${ch}' is already inside the window — drop '${s[left]}' from the left to restore uniqueness.`,
          {
            s: {
              pointers: [
                { name: "L", at: left },
                { name: "R", at: right },
              ],
              marks: [
                ...windowMarks(left, right - 1),
                { at: left, style: "muted" },
                { at: right, style: "compare" },
              ],
            },
            state: { vars: { window: `{${[...windowSet].join(", ")}}`, best } },
          },
        );
        windowSet.delete(s[left]);
        left += 1;
      }

      windowSet.add(ch);
      const length = right - left + 1;
      if (length > best) {
        best = length;
        bestRange = [left, right];
      }

      rec.step(
        at("best = max"),
        `Window "${s.slice(left, right + 1).join("")}" has length ${length}; best so far is ${best}.`,
        {
          s: {
            pointers: [
              { name: "L", at: left },
              { name: "R", at: right },
            ],
            marks: windowMarks(left, right),
          },
          state: {
            vars: { window: `{${[...windowSet].join(", ")}}`, length, best },
          },
        },
      );
    }

    rec.step(at("return best"), `The longest unique window has length ${best}.`, {
      s: {
        marks: Array.from({ length: bestRange[1] - bestRange[0] + 1 }, (_, k) => ({
          at: bestRange[0] + k,
          style: "result" as const,
        })),
      },
      state: { vars: { answer: best } },
    });

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Sliding window with a set of characters in the window",
      summary:
        "Grow the window on the right one character at a time. When the incoming character breaks the constraint, shrink from the left until it holds again. Each index enters and leaves the window at most once, so the two pointers together do linear work.",
      complexity: { time: "O(n)", space: "O(k) for the alphabet in the window" },
      code: { language: "python", lines },
      structures: [
        { id: "s", kind: "array", label: "s", values: s },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

const binarySearch: Preset = {
  id: "binary-search",
  name: "Binary search",
  slugs: [
    "binary-search",
    "search-insert-position",
    "find-first-and-last-position-of-element-in-sorted-array",
    "search-in-rotated-sorted-array",
    "find-minimum-in-rotated-sorted-array",
    "koko-eating-bananas",
    "sqrtx",
  ],
  tags: ["Binary Search"],
  keywords: ["binary search", "sorted array", "rotated"],
  build: (context: PresetContext): VizSpec => {
    // Twelve elements and a target that forces the interval to close from both
    // sides, so the halving is actually visible.
    const nums = [-9, -4, -1, 0, 3, 5, 9, 12, 17, 21, 26, 31];
    const target = 21;

    const lines = [
      "def search(nums, target):",
      "    lo, hi = 0, len(nums) - 1",
      "    while lo <= hi:",
      "        mid = (lo + hi) // 2",
      "        if nums[mid] == target:",
      "            return mid",
      "        elif nums[mid] < target:",
      "            lo = mid + 1",
      "        else:",
      "            hi = mid - 1",
      "    return -1",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    let lo = 0;
    let hi = nums.length - 1;

    const alive = (l: number, h: number) => [
      ...Array.from({ length: l }, (_, k) => ({ at: k, style: "muted" as const })),
      ...Array.from({ length: h - l + 1 }, (_, k) => ({
        at: l + k,
        style: "window" as const,
      })),
      ...Array.from({ length: nums.length - 1 - h }, (_, k) => ({
        at: h + 1 + k,
        style: "muted" as const,
      })),
    ];

    rec.step(at("lo, hi ="), "The answer, if it exists, lies in the whole array.", {
      nums: {
        pointers: [
          { name: "lo", at: lo },
          { name: "hi", at: hi },
        ],
        marks: alive(lo, hi),
      },
      state: { vars: { target, candidates: hi - lo + 1 } },
    });

    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      rec.step(
        at("mid = (lo + hi)"),
        `Probe the midpoint: index ${mid} holds ${nums[mid]}.`,
        {
          nums: {
            pointers: [
              { name: "lo", at: lo },
              { name: "mid", at: mid },
              { name: "hi", at: hi },
            ],
            marks: [...alive(lo, hi), { at: mid, style: "active" }],
          },
          state: { vars: { target, mid, "nums[mid]": nums[mid] } },
        },
      );

      if (nums[mid] === target) {
        rec.step(at("return mid"), `Found ${target} at index ${mid}.`, {
          nums: {
            pointers: [{ name: "mid", at: mid }],
            marks: [{ at: mid, style: "result" }],
          },
          state: { vars: { answer: mid } },
        });
        break;
      }

      if (nums[mid] < target) {
        lo = mid + 1;
        rec.step(
          at("lo = mid + 1"),
          `${nums[mid]} < ${target}, so everything up to ${mid} is out. Half the candidates disappear.`,
          {
            nums: {
              pointers: [
                { name: "lo", at: lo },
                { name: "hi", at: hi },
              ],
              marks: alive(lo, hi),
            },
            state: { vars: { target, candidates: hi - lo + 1 } },
          },
        );
      } else {
        hi = mid - 1;
        rec.step(
          at("hi = mid - 1"),
          `${nums[mid]} > ${target}, so everything from ${mid} up is out.`,
          {
            nums: {
              pointers: [
                { name: "lo", at: lo },
                { name: "hi", at: hi },
              ],
              marks: alive(lo, hi),
            },
            state: { vars: { target, candidates: Math.max(0, hi - lo + 1) } },
          },
        );
      }
    }

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Binary search on a sorted array",
      summary:
        "Keep an interval that must contain the answer. Comparing the target to the midpoint always rules out one half, so the interval halves every step and the search finishes in logarithmic time.",
      complexity: { time: "O(log n)", space: "O(1)" },
      code: { language: "python", lines },
      structures: [
        { id: "nums", kind: "array", label: "nums (sorted)", values: nums },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

const kadane: Preset = {
  id: "kadane",
  name: "Kadane's algorithm",
  slugs: ["maximum-subarray", "best-time-to-buy-and-sell-stock", "maximum-product-subarray"],
  keywords: ["maximum subarray", "contiguous", "largest sum"],
  build: (context: PresetContext): VizSpec => {
    const nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4];

    const lines = [
      "def max_subarray(nums):",
      "    best = current = nums[0]",
      "    for i in range(1, len(nums)):",
      "        current = max(nums[i], current + nums[i])",
      "        best = max(best, current)",
      "    return best",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    let current = nums[0];
    let best = nums[0];
    let start = 0;
    let bestRange: [number, number] = [0, 0];

    rec.step(at("best = current"), "Seed both running values with the first element.", {
      nums: { pointers: [{ name: "i", at: 0 }], marks: [{ at: 0, style: "active" }] },
      state: { vars: { current, best } },
    });

    for (let i = 1; i < nums.length; i++) {
      const extend = current + nums[i];
      const restart = nums[i];

      if (restart > extend) {
        current = restart;
        start = i;
        rec.step(
          at("current = max"),
          `Extending gives ${extend}, but starting fresh at ${nums[i]} is better — abandon the prefix.`,
          {
            nums: {
              pointers: [{ name: "i", at: i }],
              marks: [{ at: i, style: "active" }],
            },
            state: { vars: { extend, restart, current, best } },
          },
        );
      } else {
        current = extend;
        rec.step(
          at("current = max"),
          `Extending the run gives ${extend}, better than restarting at ${nums[i]}.`,
          {
            nums: {
              pointers: [{ name: "i", at: i }],
              marks: [
                ...Array.from({ length: i - start + 1 }, (_, k) => ({
                  at: start + k,
                  style: "window" as const,
                })),
                { at: i, style: "active" },
              ],
            },
            state: { vars: { extend, restart, current, best } },
          },
        );
      }

      if (current > best) {
        best = current;
        bestRange = [start, i];
        rec.step(at("best = max"), `New best sum: ${best}.`, {
          nums: {
            pointers: [{ name: "i", at: i }],
            marks: Array.from({ length: i - start + 1 }, (_, k) => ({
              at: start + k,
              style: "match" as const,
            })),
          },
          state: { vars: { current, best } },
        });
      }
    }

    rec.step(at("return best"), `The maximum subarray sum is ${best}.`, {
      nums: {
        marks: Array.from({ length: bestRange[1] - bestRange[0] + 1 }, (_, k) => ({
          at: bestRange[0] + k,
          style: "result" as const,
        })),
      },
      state: { vars: { answer: best } },
    });

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Kadane's algorithm (running maximum)",
      summary:
        "At every index there is only one decision: extend the run ending at the previous index, or throw it away and start here. A prefix with a negative sum can never help, so it is dropped. Tracking the best value seen along the way gives the answer in one pass.",
      complexity: { time: "O(n)", space: "O(1)" },
      code: { language: "python", lines },
      structures: [
        { id: "nums", kind: "array", label: "nums", values: nums },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

export const arrayPresets: Preset[] = [
  twoSumHash,
  twoPointersSorted,
  slidingWindow,
  binarySearch,
  kadane,
];
