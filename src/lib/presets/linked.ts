import type { VizSpec } from "@/lib/spec";
import { lineFinder, Recorder, type Preset, type PresetContext } from "./util";

const reverseList: Preset = {
  id: "reverse-linked-list",
  name: "Iterative pointer reversal",
  slugs: [
    "reverse-linked-list",
    "reverse-linked-list-ii",
    "reorder-list",
    "palindrome-linked-list",
  ],
  tags: ["Linked List"],
  keywords: ["reverse", "linked list"],
  build: (context: PresetContext): VizSpec => {
    const values = [1, 2, 3, 4, 5];

    const lines = [
      "def reverse_list(head):",
      "    prev = None",
      "    curr = head",
      "    while curr:",
      "        nxt = curr.next",
      "        curr.next = prev",
      "        prev = curr",
      "        curr = nxt",
      "    return prev",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    const reversed: number[] = [];
    const chain = (items: number[]) =>
      items.length === 0 ? "None" : `${items.join(" → ")} → None`;

    rec.step(at("curr = head"), "prev starts as null; curr walks the original list.", {
      list: { pointers: [{ name: "curr", at: 0 }] },
      state: { vars: { prev: "None", reversed: "None" } },
    });

    for (let i = 0; i < values.length; i++) {
      const nextIndex = i + 1 < values.length ? i + 1 : null;

      rec.step(
        at("nxt = curr.next"),
        nextIndex === null
          ? `Save the next node first — here there is none, so nxt is null.`
          : `Save a handle on ${values[nextIndex]} before overwriting curr.next.`,
        {
          list: {
            pointers: [
              { name: "curr", at: i },
              ...(nextIndex === null ? [] : [{ name: "nxt", at: nextIndex }]),
            ],
            marks: [
              ...reversed.map((_, k) => ({ at: k, style: "visited" as const })),
              { at: i, style: "active" as const },
            ],
          },
          state: {
            vars: {
              prev: reversed.length === 0 ? "None" : String(reversed[0]),
              nxt: nextIndex === null ? "None" : values[nextIndex],
              reversed: chain(reversed),
            },
          },
        },
      );

      reversed.unshift(values[i]);

      rec.step(
        at("curr.next = prev"),
        `Point ${values[i]} backwards at ${reversed[1] ?? "null"} — the link is now flipped.`,
        {
          list: {
            pointers: [
              { name: "prev", at: i },
              ...(nextIndex === null ? [] : [{ name: "curr", at: nextIndex }]),
            ],
            marks: [
              ...reversed.map((_, k) => ({ at: k, style: "result" as const })),
              ...(nextIndex === null
                ? []
                : [{ at: nextIndex, style: "active" as const }]),
            ],
          },
          state: {
            vars: { prev: values[i], reversed: chain(reversed) },
          },
        },
      );
    }

    rec.step(at("return prev"), `curr fell off the end; prev is the new head.`, {
      list: {
        marks: values.map((_, k) => ({ at: k, style: "result" as const })),
      },
      state: { vars: { answer: chain(reversed) } },
    });

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Three-pointer iterative reversal",
      summary:
        "Walk the list once, flipping each node's next pointer to the node behind it. The only subtlety is ordering: you must stash the next node before overwriting the pointer, or the rest of the list becomes unreachable.",
      complexity: { time: "O(n)", space: "O(1)" },
      code: { language: "python", lines },
      structures: [
        { id: "list", kind: "list", label: "head", values },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

const fastSlow: Preset = {
  id: "fast-slow-pointers",
  name: "Fast and slow pointers",
  slugs: [
    "middle-of-the-linked-list",
    "linked-list-cycle",
    "linked-list-cycle-ii",
    "remove-nth-node-from-end-of-list",
    "find-the-duplicate-number",
  ],
  keywords: ["cycle", "middle of the linked list", "nth node from the end"],
  build: (context: PresetContext): VizSpec => {
    const values = [1, 2, 3, 4, 5, 6, 7];

    const lines = [
      "def middle_node(head):",
      "    slow = fast = head",
      "    while fast and fast.next:",
      "        slow = slow.next",
      "        fast = fast.next.next",
      "    return slow",
    ];
    const at = lineFinder(lines);
    const rec = new Recorder();

    let slow = 0;
    let fast = 0;

    rec.step(at("slow = fast = head"), "Both pointers start at the head.", {
      list: {
        pointers: [
          { name: "slow", at: slow },
          { name: "fast", at: fast },
        ],
        marks: [{ at: 0, style: "active" }],
      },
      state: { vars: { slow, fast } },
    });

    while (fast < values.length && fast + 1 < values.length) {
      slow += 1;
      fast += 2;
      const fastOff = fast >= values.length;

      rec.step(
        at("fast = fast.next.next"),
        fastOff
          ? `fast walks off the end; slow has covered exactly half the list.`
          : `slow advances one node to ${values[slow]}, fast advances two to ${values[fast]}.`,
        {
          list: {
            pointers: [
              { name: "slow", at: slow },
              ...(fastOff ? [] : [{ name: "fast", at: fast }]),
            ],
            marks: [
              ...Array.from({ length: slow }, (_, k) => ({
                at: k,
                style: "visited" as const,
              })),
              { at: slow, style: "active" as const },
            ],
          },
          state: { vars: { slow, fast: fastOff ? "None" : fast } },
        },
      );
    }

    rec.step(at("return slow"), `slow stopped at the middle node, ${values[slow]}.`, {
      list: {
        pointers: [{ name: "slow", at: slow }],
        marks: [{ at: slow, style: "result" }],
      },
      state: { vars: { answer: values[slow] } },
    });

    return {
      title: context.title,
      slug: context.slug,
      source: "preset",
      approach: "Two pointers at different speeds",
      summary:
        "Move one pointer one step and the other two steps per iteration. When the fast pointer reaches the end, the slow one has covered exactly half the distance — which locates the middle. The same trick detects a cycle, because in a loop the fast pointer eventually laps the slow one.",
      complexity: { time: "O(n)", space: "O(1)" },
      code: { language: "python", lines },
      structures: [
        { id: "list", kind: "list", label: "head", values },
        { id: "state", kind: "vars", label: "State" },
      ],
      frames: rec.frames,
    };
  },
};

export const linkedListPresets: Preset[] = [reverseList, fastSlow];
