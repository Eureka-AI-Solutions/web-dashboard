import { describe, it, expect } from "vitest";
import { withCitationMarkers } from "../citationMarkers";

// the risk is over-matching: links, code and missing sources must stay plain text

const marker = (n: number) => `data-citation="${n}"`;

describe("withCitationMarkers", () => {
  describe("what it converts", () => {
    it("converts a single reference", () => {
      const out = withCitationMarkers("The answer is X [1].", 3);
      expect(out).toContain(marker(1));
      expect(out).toContain("citation-marker");
    });

    it("converts consecutive references separately", () => {
      const out = withCitationMarkers("Both sources agree [1][2].", 3);
      expect(out).toContain(marker(1));
      expect(out).toContain(marker(2));
    });

    it("splits a comma-separated group into individual markers", () => {
      const out = withCitationMarkers("Several sources [1, 2, 3] agree.", 5);
      [1, 2, 3].forEach((n) => expect(out).toContain(marker(n)));
    });

    it("accepts the CJK brackets some models emit", () => {
      const out = withCitationMarkers("Stated in the text 【2】.", 3);
      expect(out).toContain(marker(2));
    });

    it("converts every reference in a long answer", () => {
      const answer = "A [1]. B [2]. C [3]. D [1].";
      const out = withCitationMarkers(answer, 3);
      expect(out.match(/data-citation=/g)).toHaveLength(4);
    });
  });

  describe("what it must leave alone", () => {
    it("leaves markdown links untouched", () => {
      const input = "See [1](https://example.com) for details.";
      expect(withCitationMarkers(input, 3)).toBe(input);
    });

    it("leaves references inside fenced code blocks", () => {
      const input = "Example:\n\n```python\nitems[1]\n```\n\nDone.";
      expect(withCitationMarkers(input, 3)).toBe(input);
    });

    it("leaves references inside inline code", () => {
      const input = "Access it with `arr[1]` in Python.";
      expect(withCitationMarkers(input, 3)).toBe(input);
    });

    it("still converts prose around a code block", () => {
      const out = withCitationMarkers("Before [1].\n\n```js\nx[2]\n```\n\nAfter [3].", 3);
      expect(out).toContain(marker(1));
      expect(out).toContain(marker(3));
      expect(out).toContain("x[2]"); // untouched inside the fence
      expect(out).not.toContain(marker(2));
    });

    it("leaves a reference beyond the number of sources as plain text", () => {
      // Models occasionally invent a citation number; a dead chip is worse than text.
      const input = "As shown [7].";
      expect(withCitationMarkers(input, 3)).toBe(input);
    });

    it("leaves a zero reference alone", () => {
      expect(withCitationMarkers("Item [0] here.", 3)).toBe("Item [0] here.");
    });

    it("does nothing when the message has no sources", () => {
      const input = "The answer is X [1].";
      expect(withCitationMarkers(input, 0)).toBe(input);
    });

    it("leaves a partly out-of-range group untouched", () => {
      const input = "Sources [1, 9] agree.";
      expect(withCitationMarkers(input, 3)).toBe(input);
    });
  });

  describe("edge cases", () => {
    it("handles empty content", () => {
      expect(withCitationMarkers("", 3)).toBe("");
    });

    it("preserves the surrounding text exactly", () => {
      const out = withCitationMarkers("Before [1] after.", 1);
      expect(out.startsWith("Before ")).toBe(true);
      expect(out.endsWith(" after.")).toBe(true);
    });

    it("emits markers that are keyboard reachable", () => {
      const out = withCitationMarkers("X [1].", 1);
      expect(out).toContain('role="button"');
      expect(out).toContain('tabindex="0"');
    });

    it("is stable when applied twice", () => {
      // The message list re-renders on every streamed chunk.
      const once = withCitationMarkers("X [1].", 1);
      expect(withCitationMarkers(once, 1)).toBe(once);
    });
  });
});
