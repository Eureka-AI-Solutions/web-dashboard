import { describe, it, expect } from "vitest";
import { locatePassage } from "../locatePassage";

// locatePassage picks what gets highlighted, four strategies in priority order

const target = (over: Partial<Parameters<typeof locatePassage>[1]> = {}) => ({
  startChar: -1,
  endChar: -1,
  chunkContent: "",
  ...over,
});

describe("locatePassage", () => {
  describe("verified offsets", () => {
    it("uses offsets when they match the citation text", () => {
      const text = "Prelude here. The cited passage lives here. Epilogue.";
      const start = text.indexOf("The cited passage");
      const end = start + "The cited passage lives here.".length;

      const found = locatePassage(text, target({
        startChar: start,
        endChar: end,
        chunkContent: "The cited passage lives here.",
      }));

      expect(found).toEqual({ start, end, method: "offsets" });
    });

    it("trusts offsets when no citation text is supplied", () => {
      const text = "a".repeat(100);
      expect(locatePassage(text, target({ startChar: 10, endChar: 40 }))).toEqual({
        start: 10,
        end: 40,
        method: "offsets",
      });
    });

    it("tolerates whitespace differences between the chunk and the document", () => {
      const text = "Intro. The   cited\n\npassage  here. End.";
      const start = text.indexOf("The");
      const end = text.indexOf(" End.");

      const found = locatePassage(text, target({
        startChar: start,
        endChar: end,
        chunkContent: "The cited passage here.",
      }));

      expect(found?.method).toBe("offsets");
    });

    it("rejects offsets that run past the end of the document", () => {
      // A re-ingested document can be shorter than the one the offsets came from.
      const found = locatePassage("short text", target({
        startChar: 5,
        endChar: 9999,
        chunkContent: "short text",
      }));
      expect(found?.method).not.toBe("offsets");
    });

    it("rejects an inverted range", () => {
      const text = "some document text";
      expect(locatePassage(text, target({ startChar: 10, endChar: 2 }))).toBeNull();
    });
  });

  describe("falling back to text matching", () => {
    it("finds an exact match when offsets are absent", () => {
      const text = "Chapter one. The distinctive sentence. Chapter two.";
      const found = locatePassage(text, target({ chunkContent: "The distinctive sentence." }));

      expect(found?.method).toBe("exact");
      expect(text.slice(found!.start, found!.end)).toBe("The distinctive sentence.");
    });

    it("matches across differing whitespace", () => {
      const text = "Intro.  The   distinctive\n  sentence  here. Outro.";
      const found = locatePassage(text, target({ chunkContent: "The distinctive sentence here." }));

      expect(found?.method).toBe("fuzzy");
      expect(text.slice(found!.start, found!.end)).toContain("distinctive");
    });

    it("ignores case differences", () => {
      const text = "Intro. The Distinctive Sentence. Outro.";
      expect(locatePassage(text, target({ chunkContent: "the distinctive sentence" }))?.method)
        .toBe("fuzzy");
    });

    it("anchors on the head when the middle of a long chunk has drifted", () => {
      // the head anchor is the first 120 normalised chars, so the opening must be at least that long
      const head =
        "This opening clause is deliberately long enough to serve as a stable anchor " +
        "for the matcher even after later text has changed. ";
      const tail = " And this closing clause is equally distinctive in the text.";
      const text = `Prelude. ${head}THE MIDDLE CHANGED COMPLETELY.${tail} Epilogue.`;

      expect(head.length).toBeGreaterThan(120);

      const found = locatePassage(text, target({
        chunkContent: `${head}the middle used to say something else.${tail}`,
      }));

      expect(found?.method).toBe("fuzzy");
      expect(text.slice(found!.start, found!.end)).toContain("stable anchor");
    });

    it("returns null when the passage genuinely is not present", () => {
      const text = "Nothing in this document resembles the citation.";
      expect(locatePassage(text, target({ chunkContent: "quantum chromodynamics lecture notes" })))
        .toBeNull();
    });

    it("returns null for an empty document", () => {
      expect(locatePassage("", target({ chunkContent: "anything" }))).toBeNull();
    });
  });

  describe("summary citations (region mode)", () => {
    const paragraph = (word: string, n: number) =>
      Array.from({ length: n }, (_, i) => `${word} sentence number ${i} of filler.`).join(" ");

    const buildRegionDoc = () => {
      const before = paragraph("opening", 60);
      const relevant =
        "Тимофій Русецький performed the stereotactic radiosurgery on the locus coeruleus " +
        "while Рута remained conscious throughout the procedure.";
      const after = paragraph("closing", 60);
      const text = `${before}\n\n${relevant}\n\n${after}`;
      return { text, relevant };
    };

    it("falls back to the offset range when the text cannot be matched", () => {
      const text = "a".repeat(500);
      const found = locatePassage(text, target({
        startChar: 100,
        endChar: 400,
        chunkContent: "A generated summary that appears nowhere in the document.",
      }));

      expect(found?.method).toBe("region");
    });

    it("keeps a short region whole", () => {
      const text = "x".repeat(2000);
      const found = locatePassage(text, target({
        startChar: 100,
        endChar: 900,
        chunkContent: "summary text not present in the document",
      }));

      expect(found).toMatchObject({ start: 100, end: 900, method: "region" });
    });

    it("narrows a long region to the part the summary describes", () => {
      const { text, relevant } = buildRegionDoc();
      const found = locatePassage(text, target({
        startChar: 0,
        endChar: text.length,
        chunkContent:
          "Тимофій performed stereotactic radiosurgery on the locus coeruleus while Рута remained conscious.",
      }));

      expect(found?.method).toBe("region");
      const highlighted = text.slice(found!.start, found!.end);
      expect(highlighted.length).toBeLessThan(text.length / 4);
      expect(highlighted).toContain(relevant.slice(0, 40));
    });

    it("never highlights more than the cap for a long region", () => {
      const { text } = buildRegionDoc();
      const found = locatePassage(text, target({
        startChar: 0,
        endChar: text.length,
        chunkContent: "radiosurgery locus coeruleus conscious procedure",
      }));

      expect(found!.end - found!.start).toBeLessThanOrEqual(1800);
    });

    it("never leaves a sliver too small to read", () => {
      const { text } = buildRegionDoc();
      const found = locatePassage(text, target({
        startChar: 0,
        endChar: text.length,
        chunkContent: "radiosurgery locus coeruleus",
      }));

      expect(found!.end - found!.start).toBeGreaterThanOrEqual(300);
    });

    it("stays inside the region it was given", () => {
      const { text } = buildRegionDoc();
      const regionStart = 200;
      const regionEnd = text.length - 200;

      const found = locatePassage(text, target({
        startChar: regionStart,
        endChar: regionEnd,
        chunkContent: "radiosurgery locus coeruleus conscious",
      }));

      expect(found!.start).toBeGreaterThanOrEqual(regionStart);
      expect(found!.end).toBeLessThanOrEqual(regionEnd);
    });
  });

  describe("returned ranges are always usable", () => {
    it.each([
      ["exact match", { chunkContent: "distinctive sentence" }],
      ["offset match", { startChar: 5, endChar: 25 }],
    ])("%s produces an in-bounds, non-empty range", (_label, over) => {
      const text = "Intro text distinctive sentence and then some trailing content.";
      const found = locatePassage(text, target(over));

      expect(found).not.toBeNull();
      expect(found!.start).toBeGreaterThanOrEqual(0);
      expect(found!.end).toBeLessThanOrEqual(text.length);
      expect(found!.end).toBeGreaterThan(found!.start);
    });
  });
});
