export type LeetCodeProblem = {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  /** Plain text — the API returns HTML, which we strip rather than render. */
  description: string;
  topicTags: string[];
  exampleTestcases: string;
  hints: string[];
  url: string;
};

const GRAPHQL_ENDPOINT = "https://leetcode.com/graphql";

const QUESTION_QUERY = `
query questionData($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    questionFrontendId
    title
    titleSlug
    content
    difficulty
    exampleTestcases
    hints
    topicTags { name }
  }
}`;

/**
 * Accepts a full LeetCode URL (with or without locale prefix, trailing
 * `/description/`, or a query string) or a bare slug.
 */
export function parseSlug(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  if (slugPattern.test(trimmed)) return trimmed;

  let url: URL;
  try {
    url = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  if (!/(^|\.)leetcode\.(com|cn)$/.test(url.hostname)) return null;

  const segments = url.pathname.split("/").filter(Boolean);
  const problemsIndex = segments.indexOf("problems");
  if (problemsIndex === -1) return null;

  const slug = segments[problemsIndex + 1];
  return slug && slugPattern.test(slug) ? slug : null;
}

const HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  "#39": "'",
  apos: "'",
  nbsp: " ",
  le: "≤",
  ge: "≥",
  ne: "≠",
  minus: "−",
  times: "×",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  larr: "←",
  rarr: "→",
  infin: "∞",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      return String.fromCodePoint(parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith("#") && /^#\d+$/.test(entity)) {
      return String.fromCodePoint(parseInt(entity.slice(1), 10));
    }
    return HTML_ENTITIES[entity] ?? match;
  });
}

export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<\s*(br|\/p|\/div|\/li|\/pre)\s*\/?>/gi, "\n")
      .replace(/<\s*li[^>]*>/gi, "• ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function fetchProblem(slug: string): Promise<LeetCodeProblem> {
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Referer: `https://leetcode.com/problems/${slug}/`,
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36",
    },
    body: JSON.stringify({
      query: QUESTION_QUERY,
      variables: { titleSlug: slug },
    }),
    // Problem statements are effectively immutable; cache them for a day.
    next: { revalidate: 86400 },
  });

  if (!response.ok) {
    throw new Error(
      `LeetCode returned ${response.status} while fetching "${slug}".`,
    );
  }

  const payload = (await response.json()) as {
    data?: {
      question: {
        questionFrontendId: string;
        title: string;
        titleSlug: string;
        content: string | null;
        difficulty: string;
        exampleTestcases: string | null;
        hints: string[] | null;
        topicTags: { name: string }[];
      } | null;
    };
    errors?: { message: string }[];
  };

  if (payload.errors?.length) {
    throw new Error(payload.errors[0].message);
  }

  const question = payload.data?.question;
  if (!question) {
    throw new Error(`No LeetCode problem found with the slug "${slug}".`);
  }

  return {
    id: question.questionFrontendId,
    slug: question.titleSlug,
    title: question.title,
    difficulty: question.difficulty,
    description: htmlToText(question.content ?? ""),
    topicTags: question.topicTags.map((tag) => tag.name),
    exampleTestcases: question.exampleTestcases ?? "",
    hints: (question.hints ?? []).map(htmlToText),
    url: `https://leetcode.com/problems/${question.titleSlug}/`,
  };
}
