const CODE_SEGMENTS = /(```[\s\S]*?```|`[^`\n]*`)/g;

/**
 * [3], [1][2], [1, 2], but never a markdown link's [label](url)
 * Also accepts the CJK brackets 【3】 some models emit instead
 */
const CITATION_REF =
  /\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\](?!\()|【(\d{1,2}(?:\s*,\s*\d{1,2})*)[^】]*】/g;

const mapCitationGroups = (
  content: string,
  sourceCount: number,
  render: (indices: number[]) => string,
): string =>
  content
    .split(CODE_SEGMENTS)
    .map((segment, i) => {
      // Odd indices are the captured code segments; leave them alone
      if (i % 2 === 1) return segment;

      return segment.replace(
        CITATION_REF,
        (match, square?: string, cjk?: string) => {
          const group = square ?? cjk;
          if (!group) return match;
          const indices = group.split(",").map((n) => Number(n.trim()));
          if (indices.some((n) => !n || n < 1 || n > sourceCount)) return match;

          return render(indices);
        },
      );
    })
    .join("");

export const withCitationMarkers = (
  content: string,
  sourceCount: number,
): string => {
  if (!content || sourceCount <= 0) return content;

  return mapCitationGroups(content, sourceCount, (indices) =>
    indices
      .map(
        (n) =>
          `<span class="citation-marker" data-citation="${n}" role="button" tabindex="0">${n}</span>`,
      )
      .join(""),
  );
};

export const citedIndices = (
  content: string,
  sourceCount: number,
): Set<number> => {
  const cited = new Set<number>();
  if (!content || sourceCount <= 0) return cited;

  mapCitationGroups(content, sourceCount, (indices) => {
    indices.forEach((n) => cited.add(n));
    return "";
  });
  return cited;
};
