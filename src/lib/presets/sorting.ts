import type { VizSpec } from "@/lib/spec";
import { lineFinder, Recorder, type Preset, type PresetContext } from "./util";

const mergeSort: Preset = {
  id: "merge-sort",
  name: "Bottom-up merge sort",
  slugs: ["sort-an-array", "merge-sorted-array", "sort-colors", "merge-k-sorted-lists"],
  tags: ["Sorting", "Merge Sort", "Divide and Conquer"],
  keywords: ["sort", "merge"],
  build: (context: PresetContext): VizSpec => {
    const original = [38, 27, 43, 3, 9, 82, 10];

    const lines = [
      "def sort_array(nums):",
      "    width = 1",
      "    while width < len(nums):",
      "        for lo in range(0, len(nums), 2 * width):",
      "            mid = min(lo + width, len(nums))",
      "            hi = min(lo + 2 * width, len(nums))",
      "            nums[lo:hi] = merge(nums[lo:mid], nums[mid:hi])",
      "        width *= 2",
      "    return nums",
      "",
      "def merge(left, right):",
      "    out, i, j = [], 0, 0",
      "    while i < len(left) and j < len(right):",
      "        if left[i] <= right[j]:",
      "            out.append(left[i]); i += 1",
      "        else:",
      "            out.append(right[j]); j += 1",
      "    return out + left[i:] + right[j:]",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const nums = [...original];
    const n = nums.length;

    const range = (lo: number, hi: number, style: "window" | "match" | "result") =>
      Array.from({ length: hi - lo }, (_, k) => ({ at: lo + k, style }));

    rec.step(at("width = 1"), "Treat every single element as an already-sorted run of length 1.", {
      nums: { values: [...nums] },
      state: { vars: { width: 1 } },
    });

    for (let width = 1; width < n; width *= 2) {
      rec.step(
        at("while width < len(nums)"),
        `Merge neighbouring sorted runs of length ${width} into runs of length ${width * 2}.`,
        {
          nums: { values: [...nums] },
          state: { vars: { width } },
        },
      );

      for (let lo = 0; lo < n; lo += 2 * width) {
        const mid = Math.min(lo + width, n);
        const hi = Math.min(lo + 2 * width, n);
        if (mid >= hi) {
          rec.step(
            at("hi = min(lo + 2 * width"),
            `The run at ${lo}..${mid - 1} has no partner this pass — carry it forward untouched.`,
            {
              nums: { values: [...nums], marks: range(lo, mid, "window") },
              state: { vars: { width, lo } },
            },
          );
          continue;
        }

        const left = nums.slice(lo, mid);
        const right = nums.slice(mid, hi);

        rec.step(
          at("nums[lo:hi] = merge"),
          `Merge [${left.join(", ")}] with [${right.join(", ")}].`,
          {
            nums: {
              values: [...nums],
              marks: [...range(lo, mid, "window"), ...range(mid, hi, "match")],
              pointers: [
                { name: "lo", at: lo },
                { name: "mid", at: mid },
              ],
            },
            state: { vars: { width, left: `[${left.join(",")}]`, right: `[${right.join(",")}]` } },
          },
        );

        // Merge the two runs, emitting a frame per comparison.
        const out: number[] = [];
        let i = 0;
        let j = 0;
        while (i < left.length && j < right.length) {
          const takeLeft = left[i] <= right[j];
          const chosen = takeLeft ? left[i] : right[j];
          rec.step(
            at("if left[i] <= right[j]"),
            `${left[i]} vs ${right[j]} → take ${chosen} from the ${takeLeft ? "left" : "right"} run.`,
            {
              nums: {
                values: [
                  ...nums.slice(0, lo),
                  ...out,
                  ...left.slice(i),
                  ...right.slice(j),
                  ...nums.slice(hi),
                ],
                marks: [
                  ...range(lo, lo + out.length, "result"),
                  { at: lo + out.length + (takeLeft ? 0 : left.length - i), style: "active" },
                ],
              },
              state: { vars: { width, out: `[${out.join(",")}]` } },
            },
          );
          if (takeLeft) {
            out.push(left[i]);
            i += 1;
          } else {
            out.push(right[j]);
            j += 1;
          }
        }
        out.push(...left.slice(i), ...right.slice(j));

        for (let k = 0; k < out.length; k++) nums[lo + k] = out[k];

        rec.step(
          at("return out + left[i:]"),
          `One run exhausted — append the remainder. The block ${lo}..${hi - 1} is now sorted.`,
          {
            nums: { values: [...nums], marks: range(lo, hi, "result") },
            state: { vars: { width, merged: `[${out.join(",")}]` } },
          },
        );
      }
    }

    rec.step(at("return nums"), `The whole array is sorted: [${nums.join(", ")}].`, {
      nums: { values: [...nums], marks: range(0, n, "result") },
      state: { vars: { answer: `[${nums.join(", ")}]` } },
    });

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Bottom-up merge sort",
      summary:
        "Merging two sorted runs is cheap: compare the fronts and take the smaller one. Start with runs of length 1 and double the run length each pass, so after log n passes the whole array is one sorted run. Each pass touches every element once.",
      complexity: { time: "O(n log n)", space: "O(n) for the merge buffer" },
      code: { language: "python", lines },
      structures: [
        { id: "nums", kind: "array", label: "nums", values: original },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

export const sortingPresets: Preset[] = [mergeSort];
