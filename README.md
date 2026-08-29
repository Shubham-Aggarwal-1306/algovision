# AlgoVision

Paste a LeetCode link, get an animated step-by-step walkthrough of the solution:
the data structures animate on the left, the code highlights the executing line
on the right, and every step is explained in a sentence.

Two engines produce those walkthroughs, and they emit the same data:

- **Presets** — 16 hand-written tracers that are real implementations of classic
  patterns. They run the algorithm and record a frame per step, so the values
  shown are always correct. Instant, free, no API key.
- **AI** — Claude reads the problem statement and traces a solution for that
  specific problem. Covers everything the preset library doesn't.

## Setup

```bash
npm install
cp .env.example .env.local   # optional; needed only for AI mode
npm run dev
```

The app is fully usable without an API key — the mode toggle just disables AI
and every problem resolves to the closest preset.

## Modes

| Mode | Behavior |
| --- | --- |
| **Auto** (default) | Uses a preset when one is hand-written for that exact problem; otherwise asks Claude. Falls back to the closest preset if the AI call fails. |
| **Preset** | Only uses the built-in library. Always available, always instant. |
| **AI** | Always asks Claude, even when an exact preset exists. |

## How it works

Everything hinges on one data structure, `VizSpec` (`src/lib/spec.ts`):

```
VizSpec
├── code       one entry per source line; frames point at a line number
├── structures the panels to draw (array | list | grid | tree | graph | stack | queue | vars)
└── frames     one per step: which line is running, a sentence, and per-structure state
```

Frames are **sparse**. A frame only describes what it touches. Content
(`values` / `grid` / `items`) persists until a later frame replaces it, so a
mutation stays visible; emphasis (`pointers` / `marks` / `vars`) is replaced by
the most recent frame that mentioned the structure. `src/components/resolve.ts`
folds a frame index down to concrete per-structure state, and the renderers in
`src/components/renderers.tsx` draw it. Renderers never know whether a spec came
from a preset or from Claude.

```
LeetCode GraphQL ──► problem ──┬─► matchPreset() ──► tracer ──┐
                               │                              ├─► VizSpec ──► <Visualizer/>
                               └─► Claude (structured output) ─┘
```

### The AI path

`src/lib/ai-schema.ts` holds a JSON Schema that Claude fills via
`output_config.format`, plus the converter back to a `VizSpec`. That schema is
deliberately *not* the internal shape: structured outputs reject open-ended maps
(`additionalProperties` as a schema), `type: [...]` unions, and array length
constraints. So the structure-id→state map and the vars map are arrays of pairs,
locations are tagged objects rather than bare index/tuple/string unions, and
every union is spelled with `anyOf`. The converter maps it all back and drops
anything referencing a structure or code line that doesn't exist.

The model is `claude-opus-5` with adaptive thinking — the trace has to be
mechanically correct, which is what the reasoning pass buys. Requests opt into
server-side refusal fallbacks (`fallbacks: "default"`), so if the safety
classifiers decline a problem the request is re-served by Anthropic's fallback
model in the same call instead of returning nothing; if that beta isn't enabled
on the key, the code retries on the standard endpoint.

## Adding a preset

A preset is a real implementation that records frames as it runs. Add it to a
file under `src/lib/presets/`, then export it from that file's array:

```ts
const myPreset: Preset = {
  id: "kebab-id",
  name: "Human-readable pattern name",
  slugs: ["exact-leetcode-slug", "another-one"],  // exact matches win
  tags: ["Sliding Window"],                        // LeetCode topic tags, for fuzzy matching
  keywords: ["substring"],                         // title/description words, for fuzzy matching
  build: (context) => {
    const lines = ["def solve(nums):", "    ..."];
    const at = lineFinder(lines);   // resolve line numbers by substring, not by counting
    const rec = new Recorder();

    // ...run the real algorithm, calling rec.step(line, explanation, states)
    // at each meaningful point...

    return { /* VizSpec */ };
  },
};
```

Two conventions matter. Use `lineFinder` rather than hard-coded line numbers, so
editing the snippet can't silently desync the highlighting. And pick an input
that's small enough to animate but large enough to reach the interesting case —
several presets use inputs chosen specifically so the answer isn't found on the
second element.

New presets are picked up automatically by the matcher and appear in the
browse list and the "try another angle" switcher.

## Notes

- Problem statements are fetched from LeetCode's public GraphQL endpoint and
  cached for a day. HTML is stripped to text rather than rendered.
- `/api/visualize` declares `maxDuration = 300`; on hosts that cap serverless
  duration lower than that, AI generation may time out on hard problems.
- `npm run build` runs the type-check; `npx eslint src` runs the linter.
