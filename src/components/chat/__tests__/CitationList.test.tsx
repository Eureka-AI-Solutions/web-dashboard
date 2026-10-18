import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CitationList } from "../Citation";
import type { SourceCitation } from "../../../types/message";

const source = (i: number): SourceCitation =>
  ({
    id: `c${i}`,
    documentId: "d",
    documentName: "Book.txt",
    chunkContent: `passage ${i} ${"x".repeat(70)}`,
    chunkIndex: i,
    totalChunks: 30,
    relevanceScore: 1,
    position: i,
    page: 1,
    startChar: i * 100,
    endChar: i * 100 + 50,
  }) as unknown as SourceCitation;

describe("CitationList", () => {
  it("collapses long source lists and expands on demand", () => {
    const sources = Array.from({ length: 30 }, (_, i) => source(i));
    render(<CitationList sources={sources} />);
    expect(screen.getAllByRole("button").length).toBe(13);
    fireEvent.click(screen.getByText("Show all 30 sources"));
    expect(screen.getAllByRole("button").length).toBe(31);
    fireEvent.click(screen.getByText("Show fewer"));
    expect(screen.getAllByRole("button").length).toBe(13);
  });

  it("shows no toggle for short lists", () => {
    render(<CitationList sources={[source(0), source(1)]} />);
    expect(screen.queryByText(/Show all/)).toBeNull();
  });
});
