import { arrayPresets } from "./arrays";
import { dpPresets } from "./dp";
import { graphPresets } from "./graphs";
import { linkedListPresets } from "./linked";
import { sortingPresets } from "./sorting";
import { stackPresets } from "./stacks";
import { treePresets } from "./trees";
import type { Preset } from "./util";

export type { Preset, PresetContext } from "./util";

export const PRESETS: Preset[] = [
  ...arrayPresets,
  ...stackPresets,
  ...linkedListPresets,
  ...treePresets,
  ...graphPresets,
  ...dpPresets,
  ...sortingPresets,
];

export type PresetMatch = {
  preset: Preset;
  /** "exact" when the slug is explicitly supported, otherwise a heuristic hit. */
  confidence: "exact" | "approximate";
  reason: string;
};

export function getPresetById(id: string): Preset | undefined {
  return PRESETS.find((preset) => preset.id === id);
}

/**
 * Picks the preset that best fits a problem. Exact slug matches always win;
 * otherwise topic tags and title/description keywords are scored.
 */
export function matchPreset(problem: {
  slug: string;
  title: string;
  description?: string;
  topicTags?: string[];
}): PresetMatch | null {
  const exact = PRESETS.find((preset) => preset.slugs.includes(problem.slug));
  if (exact) {
    return {
      preset: exact,
      confidence: "exact",
      reason: "Hand-written walkthrough for this problem.",
    };
  }

  const haystack = `${problem.title} ${problem.description ?? ""}`.toLowerCase();
  const tags = (problem.topicTags ?? []).map((tag) => tag.toLowerCase());

  let best: { preset: Preset; score: number; reason: string } | null = null;

  for (const preset of PRESETS) {
    let score = 0;
    const reasons: string[] = [];

    for (const tag of preset.tags ?? []) {
      if (tags.includes(tag.toLowerCase())) {
        score += 3;
        reasons.push(`topic “${tag}”`);
      }
    }
    for (const keyword of preset.keywords ?? []) {
      if (haystack.includes(keyword.toLowerCase())) {
        score += 2;
        reasons.push(`mentions “${keyword}”`);
      }
    }

    if (score > 0 && (best === null || score > best.score)) {
      best = {
        preset,
        score,
        reason: `Closest pattern match — ${reasons.slice(0, 2).join(" and ")}.`,
      };
    }
  }

  if (!best) return null;
  return { preset: best.preset, confidence: "approximate", reason: best.reason };
}

/** Presets grouped for the browse UI. */
export const PRESET_CATALOG = PRESETS.map((preset) => ({
  id: preset.id,
  name: preset.name,
  examples: preset.slugs.slice(0, 4),
}));
