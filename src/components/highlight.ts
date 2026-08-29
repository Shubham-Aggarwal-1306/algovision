import type { Highlight, Location } from "@/lib/spec";

/** Cell chrome per highlight style. Later marks in a frame win. */
export const HIGHLIGHT_CLASS: Record<Highlight, string> = {
  active:
    "bg-amber-400/20 border-amber-400 text-amber-100 ring-2 ring-amber-400/60 shadow-[0_0_18px_-4px] shadow-amber-400/50",
  compare: "bg-violet-500/20 border-violet-400/80 text-violet-100",
  window: "bg-sky-500/10 border-sky-400/50 text-sky-100",
  visited: "bg-slate-700/40 border-slate-600 text-slate-400",
  match: "bg-emerald-500/20 border-emerald-400/80 text-emerald-100",
  result:
    "bg-emerald-400/25 border-emerald-300 text-emerald-50 ring-2 ring-emerald-300/50",
  muted: "bg-transparent border-slate-800 text-slate-600 opacity-50",
};

export const HIGHLIGHT_LABEL: Record<Highlight, string> = {
  active: "Current",
  compare: "Comparing",
  window: "In window",
  visited: "Visited",
  match: "Match",
  result: "Answer",
  muted: "Ruled out",
};

export const DEFAULT_CELL =
  "bg-slate-900/60 border-slate-700 text-slate-200";

export function sameLocation(a: Location, b: Location): boolean {
  if (Array.isArray(a) && Array.isArray(b)) return a[0] === b[0] && a[1] === b[1];
  return a === b;
}

export function styleAt(
  marks: { at: Location; style: Highlight }[] | undefined,
  location: Location,
): Highlight | undefined {
  if (!marks) return undefined;
  let found: Highlight | undefined;
  for (const mark of marks) {
    if (sameLocation(mark.at, location)) found = mark.style;
  }
  return found;
}

export function cellClass(style: Highlight | undefined): string {
  return style ? HIGHLIGHT_CLASS[style] : DEFAULT_CELL;
}

export function pointersAt(
  pointers: { name: string; at: Location }[] | undefined,
  location: Location,
): string[] {
  if (!pointers) return [];
  return pointers
    .filter((pointer) => sameLocation(pointer.at, location))
    .map((pointer) => pointer.name);
}
