export interface PassageRange {
  start: number;
  end: number;
  /** How the range was found; the panel tells the user when it had to guess. */
  method: "offsets" | "exact" | "fuzzy" | "region";
}

interface Target {
  startChar: number;
  endChar: number;
  chunkContent: string;
}

/**
 * Collapse whitespace runs and lower-case, keeping a map back to the original
 * indices so a match in the normalised string can be reported in real offsets.
 */
const normalize = (text: string) => {
  let norm = "";
  const map: number[] = [];
  let prevWasSpace = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === " " || ch === "\n" || ch === "\t" || ch === "\r") {
      if (prevWasSpace) continue;
      norm += " ";
      map.push(i);
      prevWasSpace = true;
    } else {
      norm += ch.toLowerCase();
      map.push(i);
      prevWasSpace = false;
    }
  }
  return { norm, map };
};

const normalizeNeedle = (text: string) =>
  text.replace(/\s+/g, " ").trim().toLowerCase();

/** Longest passage we are willing to paint for a summarised section. */
const MAX_REGION_CHARS = 1800;
/** Below this a highlight reads as a stray fragment rather than a passage. */
const MIN_REGION_CHARS = 400;

/** Content words used to score how well a paragraph matches a summary. */
const contentWords = (text: string): Set<string> =>
  new Set(
    text
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length >= 5),
  );

// Pick the run of paragraphs inside `region` that best matches `summary`.
// Scoring by shared long words is enough to choose within one section and stays instant.
const focusWithinRegion = (
  region: string,
  summary: string,
): { start: number; end: number } | null => {
  if (region.length <= MAX_REGION_CHARS) return null;

  const keywords = contentWords(summary);
  if (keywords.size === 0) return null;

  // Paragraph offsets within the region.
  const paras: { start: number; end: number; score: number }[] = [];
  const re = /\n\s*\n/g;
  let cursor = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(region)) !== null) {
    paras.push({ start: cursor, end: m.index, score: 0 });
    cursor = m.index + m[0].length;
  }
  paras.push({ start: cursor, end: region.length, score: 0 });

  for (const p of paras) {
    const words = contentWords(region.slice(p.start, p.end));
    let hits = 0;
    for (const w of words) if (keywords.has(w)) hits++;
    // Favour density so one long paragraph doesn't win on length alone.
    p.score = hits / Math.sqrt(Math.max(words.size, 1));
  }

  let best = 0;
  for (let i = 1; i < paras.length; i++) {
    if (paras[i].score > paras[best].score) best = i;
  }
  if (paras[best].score === 0) return null;

  // Grow outward from the best paragraph while the budget allows.
  let lo = best;
  let hi = best;
  while (paras[hi].end - paras[lo].start < MAX_REGION_CHARS) {
    const prev = lo > 0 ? paras[lo - 1].score : -1;
    const next = hi < paras.length - 1 ? paras[hi + 1].score : -1;
    if (prev < 0 && next < 0) break;
    const grown =
      next >= prev
        ? paras[hi + 1].end - paras[lo].start
        : paras[hi].end - paras[lo - 1].start;
    if (grown > MAX_REGION_CHARS) break;
    if (next >= prev) hi++;
    else lo--;
  }

  let start = paras[lo].start;
  let end = paras[hi].end;

  // A short winning paragraph hemmed in by long neighbours can leave a sliver.
  // Pad it out by raw characters rather than showing a one-line highlight.
  if (end - start < MIN_REGION_CHARS) {
    const pad = Math.ceil((MIN_REGION_CHARS - (end - start)) / 2);
    start = Math.max(0, start - pad);
    end = Math.min(region.length, end + pad);
  }

  return { start, end };
};

/** Do the stored offsets still point at the passage we expect? */
const offsetsLookRight = (text: string, target: Target) => {
  const { startChar, endChar, chunkContent } = target;
  if (startChar < 0 || endChar <= startChar || endChar > text.length)
    return false;
  if (!chunkContent) return true;

  const expected = normalizeNeedle(chunkContent).slice(0, 40);
  if (!expected) return true;
  return normalizeNeedle(text.slice(startChar, endChar)).startsWith(expected);
};

// Find the cited passage in the document text: the ingestion offsets when they verify,
// else the chunk text itself, so a re-indexed document never highlights the wrong paragraph.
export const locatePassage = (
  text: string,
  target: Target,
): PassageRange | null => {
  if (!text) return null;

  const { startChar, endChar } = target;
  const offsetsUsable =
    startChar >= 0 && endChar > startChar && endChar <= text.length;

  if (offsetsLookRight(text, target)) {
    return { start: startChar, end: endChar, method: "offsets" };
  }

  const asRegion = (): PassageRange | null => {
    if (!offsetsUsable) return null;
    const focused = focusWithinRegion(
      text.slice(startChar, endChar),
      target.chunkContent,
    );
    return focused
      ? {
          start: startChar + focused.start,
          end: startChar + focused.end,
          method: "region",
        }
      : { start: startChar, end: endChar, method: "region" };
  };

  const chunk = target.chunkContent?.trim();
  if (!chunk) return asRegion();

  const exact = text.indexOf(chunk);
  if (exact >= 0) {
    return { start: exact, end: exact + chunk.length, method: "exact" };
  }

  // Whitespace in the stored chunk rarely survives markdown conversion
  // byte-for-byte, so match on a normalised copy and map back.
  const { norm, map } = normalize(text);
  const needle = normalizeNeedle(chunk);
  if (!needle) return asRegion();

  const toRange = (at: number, length: number): PassageRange => ({
    start: map[at],
    end: map[Math.min(at + length - 1, map.length - 1)] + 1,
    method: "fuzzy",
  });

  const whole = norm.indexOf(needle);
  if (whole >= 0) return toRange(whole, needle.length);

  // Long chunks may differ in the middle (tables, page furniture). Anchor on the
  // head, then extend to the tail if we can find it.
  const head = needle.slice(0, 120);
  if (head.length < 24) return asRegion();

  const headAt = norm.indexOf(head);
  if (headAt < 0) return asRegion();

  const tail = needle.slice(-120);
  const tailAt = tail.length >= 24 ? norm.indexOf(tail, headAt) : -1;
  const length = tailAt >= 0 ? tailAt + tail.length - headAt : needle.length;

  return toRange(headAt, length);
};
