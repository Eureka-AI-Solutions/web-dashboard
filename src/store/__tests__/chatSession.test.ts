import { describe, it, expect, beforeEach, vi } from "vitest";
import { useChatSession } from "../chatSession";
import { getDocCacheKey, NEW_SESSION_KEY } from "../../utils/contants";
import type { SourceCitation } from "../../types/message";

// a wrong cache key attaches the wrong sources

const citation = (over: Partial<SourceCitation> = {}): SourceCitation => ({
  id: "cit-1",
  messageId: "msg-1",
  documentId: "doc-1",
  documentName: "Book.pdf",
  chunkContent: "the cited passage",
  relevanceScore: 0.9,
  confidenceScore: 0.9,
  position: 0,
  startChar: 100,
  endChar: 500,
  page: 42,
  sectionPath: "Ch 1",
  ...over,
});

const reset = () =>
  useChatSession.setState({
    activeChatSession: null,
    activeDocumentInPreview: null,
    previewHighlight: null,
    chatSessionHistory: [],
    sessionDocumentIds: [],
    documentsVersion: 0,
  });

beforeEach(() => {
  localStorage.clear();
  reset();
});

describe("openCitationInPreview", () => {
  it("opens the citation's document", () => {
    useChatSession.getState().openCitationInPreview(citation());
    const doc = useChatSession.getState().activeDocumentInPreview;

    expect(doc?.id).toBe("doc-1");
    expect(doc?.name).toBe("Book.pdf");
  });

  it("derives the extension from the file name", () => {
    useChatSession.getState().openCitationInPreview(citation({ documentName: "report.docx" }));
    expect(useChatSession.getState().activeDocumentInPreview?.ext).toBe("docx");
  });

  it("carries the highlight target across", () => {
    useChatSession.getState().openCitationInPreview(citation());
    const highlight = useChatSession.getState().previewHighlight;

    expect(highlight).toMatchObject({
      startChar: 100,
      endChar: 500,
      chunkContent: "the cited passage",
      page: 42,
      sectionPath: "Ch 1",
    });
  });

  it("represents missing offsets as -1 rather than 0", () => {
    // 0 is a valid offset; the viewer must be able to tell them apart.
    useChatSession.getState().openCitationInPreview(
      citation({ startChar: undefined, endChar: undefined }),
    );
    expect(useChatSession.getState().previewHighlight).toMatchObject({
      startChar: -1,
      endChar: -1,
    });
  });

  it("issues a fresh nonce so re-clicking the same source re-scrolls", () => {
    const { openCitationInPreview } = useChatSession.getState();

    openCitationInPreview(citation());
    const first = useChatSession.getState().previewHighlight!.nonce;

    vi.setSystemTime(new Date(Date.now() + 1000));
    openCitationInPreview(citation());
    const second = useChatSession.getState().previewHighlight!.nonce;

    expect(second).not.toBe(first);
    vi.useRealTimers();
  });
});

describe("setActiveDocumentInPreview", () => {
  it("clears any previous highlight", () => {
    // opening a document from the sources list clears an unrelated highlight
    useChatSession.getState().openCitationInPreview(citation());
    expect(useChatSession.getState().previewHighlight).not.toBeNull();

    useChatSession.getState().setActiveDocumentInPreview({ id: "doc-2", name: "Other.pdf" });
    expect(useChatSession.getState().previewHighlight).toBeNull();
  });

  it("closes the panel when given null", () => {
    useChatSession.getState().setActiveDocumentInPreview({ id: "doc-1" });
    useChatSession.getState().setActiveDocumentInPreview(null);
    expect(useChatSession.getState().activeDocumentInPreview).toBeNull();
  });
});

describe("toggleDocument", () => {
  it("adds a document to the selection", () => {
    useChatSession.getState().toggleDocument("doc-1");
    expect(useChatSession.getState().sessionDocumentIds).toEqual(["doc-1"]);
  });

  it("removes a document that is already selected", () => {
    const { toggleDocument } = useChatSession.getState();
    toggleDocument("doc-1");
    toggleDocument("doc-1");
    expect(useChatSession.getState().sessionDocumentIds).toEqual([]);
  });

  it("persists the selection under the new-session key before a chat exists", () => {
    useChatSession.getState().toggleDocument("doc-1");
    const stored = localStorage.getItem(getDocCacheKey(NEW_SESSION_KEY));
    expect(JSON.parse(stored!)).toEqual(["doc-1"]);
  });

  it("persists under the active chat's key once there is one", () => {
    useChatSession.setState({
      activeChatSession: { id: "chat-9", userId: "u", title: "T", createdAt: "", updatedAt: "" } as never,
    });

    useChatSession.getState().toggleDocument("doc-1");

    expect(JSON.parse(localStorage.getItem(getDocCacheKey("chat-9"))!)).toEqual(["doc-1"]);
    expect(localStorage.getItem(getDocCacheKey(NEW_SESSION_KEY))).toBeNull();
  });

  it("clears the cache entry when the last document is removed", () => {
    const { toggleDocument } = useChatSession.getState();
    toggleDocument("doc-1");
    toggleDocument("doc-1");
    expect(localStorage.getItem(getDocCacheKey(undefined))).toBeNull();
  });

  it("keeps multiple selections in order", () => {
    const { toggleDocument } = useChatSession.getState();
    toggleDocument("doc-1");
    toggleDocument("doc-2");
    toggleDocument("doc-3");
    expect(useChatSession.getState().sessionDocumentIds).toEqual(["doc-1", "doc-2", "doc-3"]);
  });
});

describe("refreshDocuments", () => {
  it("bumps the version so cached document lists refetch", () => {
    const before = useChatSession.getState().documentsVersion;
    useChatSession.getState().refreshDocuments();
    expect(useChatSession.getState().documentsVersion).toBe(before + 1);
  });

});

describe("getDocCacheKey", () => {
  it("scopes the key to a chat", () => {
    expect(getDocCacheKey("chat-1")).not.toBe(getDocCacheKey("chat-2"));
  });

  it("falls back to the new-session key when there is no chat yet", () => {
    expect(getDocCacheKey(undefined)).toBe(getDocCacheKey(NEW_SESSION_KEY));
  });
});
