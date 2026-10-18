import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Tooltip, message } from "antd";
import {
  CloseOutlined,
  DownloadOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileTextOutlined,
  FileOutlined,
  ExpandOutlined,
  CompressOutlined,
} from "@ant-design/icons";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "../../api/api.ts";
import Skeleton from "../shared/Skeleton.tsx";
import Sep from "../shared/Sep.tsx";
import {
  useChatSession,
  type PreviewHighlight,
} from "../../store/chatSession.ts";
import { locatePassage } from "./locatePassage.ts";

const getFileIcon = (ext: string | undefined) => {
  switch (ext?.toLowerCase()) {
    case "pdf":
      return <FilePdfOutlined />;
    case "doc":
    case "docx":
      return <FileWordOutlined />;
    case "txt":
      return <FileTextOutlined />;
    default:
      return <FileOutlined />;
  }
};

/**
 * Very long documents are windowed around the highlight; rendering a whole
 * book into one text node makes the panel janky for no benefit.
 */
const MAX_RENDERED_CHARS = 120_000;
const WINDOW_PADDING = 20_000;

type Mode = "text" | "original";

interface PreviewContentProps {
  documentId: string;
  ext: string | undefined;
  mode: Mode;
  highlight: PreviewHighlight | null;
}

/**
 * Body of the preview panel. Keyed by document id by the parent, so all
 * per-document state resets on switch without sync-in-effect gymnastics.
 */
const PreviewContent = ({
  documentId,
  ext,
  mode,
  highlight,
}: PreviewContentProps) => {
  const [docText, setDocText] = useState<string | null>(null);
  const [textError, setTextError] = useState("");
  const [originalUrl, setOriginalUrl] = useState("");
  const [urlError, setUrlError] = useState("");
  const urlRequested = useRef(false);
  const markRef = useRef<HTMLElement | null>(null);

  // Extracted text; this is what citation offsets index into.
  useEffect(() => {
    let cancelled = false;

    api
      .get(`/v1/documents/${documentId}/content`)
      .then((res) => {
        if (!cancelled) setDocText(res.data?.content ?? "");
      })
      .catch((err) => {
        if (cancelled) return;
        setTextError(
          err?.response?.status === 404
            ? "No extracted text for this document. It was uploaded before text extraction was added, or is still processing."
            : "Failed to load document text.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [documentId]);

  // Signed URL for the original file, fetched only if the user asks for it.
  useEffect(() => {
    if (mode !== "original" || urlRequested.current) return;
    urlRequested.current = true;

    let cancelled = false;
    api
      .get(`/v1/documents/${documentId}`)
      .then((res) => {
        if (cancelled) return;
        if (res.data?.url) setOriginalUrl(res.data.url);
        else setUrlError("No preview URL available");
      })
      .catch(() => {
        if (!cancelled) setUrlError("Failed to load preview");
      });

    return () => {
      cancelled = true;
    };
  }, [documentId, mode]);

  const passage = useMemo(() => {
    if (docText === null || !highlight) return null;
    return locatePassage(docText, {
      startChar: highlight.startChar,
      endChar: highlight.endChar,
      chunkContent: highlight.chunkContent,
    });
  }, [docText, highlight]);

  // Window huge documents around the passage so the panel stays responsive.
  const rendered = useMemo(() => {
    if (docText === null) return null;
    if (docText.length <= MAX_RENDERED_CHARS) {
      return { text: docText, offset: 0 };
    }
    const start = Math.max(0, (passage?.start ?? 0) - WINDOW_PADDING);
    return {
      text: docText.slice(start, start + MAX_RENDERED_CHARS),
      offset: start,
    };
  }, [docText, passage]);

  useEffect(() => {
    if (!passage || !markRef.current) return;
    // Wait for the text to commit before measuring.
    const id = requestAnimationFrame(() => {
      // Scroll to the start of the passage, not its middle: a tall summarised
      // section would otherwise open mid-sentence.
      markRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
    return () => cancelAnimationFrame(id);
  }, [passage, rendered, highlight?.nonce]);

  const notice = (text: string) => (
    <div className="flex items-center justify-center h-full px-6 text-center text-[var(--color-text)] opacity-50 text-[0.85rem]">
      {text}
    </div>
  );

  if (mode === "original") {
    if (urlError) return notice(urlError);
    if (!originalUrl) return <Skeleton.Preview />;

    const lower = ext?.toLowerCase();
    const src =
      lower === "docx" || lower?.includes("wordprocessingml")
        ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(originalUrl)}`
        : originalUrl;

    return (
      <iframe
        src={src}
        className="w-full h-full border-0"
        title="Document preview"
      />
    );
  }

  if (textError) return notice(textError);
  if (!rendered) return <Skeleton.Preview />;

  const banner = !highlight
    ? ""
    : !passage
      ? "Couldn't locate the cited passage in this document."
      : passage.method === "region"
        ? "Showing the section this source summarises."
        : passage.method !== "offsets"
          ? "Passage located by text match - the highlight may be approximate."
          : "";

  const localStart = passage ? passage.start - rendered.offset : 0;
  const localEnd = passage ? passage.end - rendered.offset : 0;

  return (
    <div className="h-full overflow-y-auto">
      {banner && (
        <div className="px-4 py-2 text-[0.75rem] text-[var(--color-text-secondary)] bg-[var(--color-surface-elevated)] border-b border-[var(--color-border)]">
          {banner}
        </div>
      )}
      <pre className="px-4 py-3 m-0 whitespace-pre-wrap break-words font-sans text-[0.82rem] leading-[1.7] text-[var(--color-text)]">
        {passage ? (
          <>
            {rendered.text.slice(0, localStart)}
            <mark
              key={highlight?.nonce}
              ref={markRef}
              className={
                passage.method === "region"
                  ? "citation-region"
                  : "citation-highlight"
              }
            >
              {rendered.text.slice(localStart, localEnd)}
            </mark>
            {rendered.text.slice(localEnd)}
          </>
        ) : (
          rendered.text
        )}
      </pre>
    </div>
  );
};

export const DocumentPreviewPanel = () => {
  const {
    activeDocumentInPreview,
    previewHighlight,
    setActiveDocumentInPreview,
  } = useChatSession();
  const [expanded, setExpanded] = useState(false);
  const [modeOverride, setModeOverride] = useState<{
    mode: Mode;
    nonce: number | null;
  } | null>(null);

  // Text is the default because it is the only view that can show a highlight.
  // A new citation click (new nonce) invalidates a manual switch to "original".
  const highlightNonce = previewHighlight?.nonce ?? null;
  const mode: Mode =
    modeOverride?.nonce === highlightNonce ? modeOverride.mode : "text";

  const handleDownload = async () => {
    if (!activeDocumentInPreview?.id) return;
    try {
      const res = await api.get(`/v1/documents/${activeDocumentInPreview.id}`);
      if (res.data?.url) window.open(res.data.url, "_blank");
      else message.error("No download URL received");
    } catch {
      message.error("Failed to download document");
    }
  };

  return (
    <AnimatePresence>
      {activeDocumentInPreview && (
        <motion.div
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: expanded ? 600 : 400, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
          className="h-full shrink-0 flex flex-col border-l border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden z-[60]"
          data-testid="preview-panel"
        >
          {/* Header */}
          <div className="flex items-center gap-[10px] px-4 py-3 border-b border-[var(--color-border)] shrink-0">
            <span className="text-[var(--color-primary)] text-base shrink-0">
              {getFileIcon(activeDocumentInPreview.ext)}
            </span>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-[var(--color-text)] text-[0.85rem] whitespace-nowrap overflow-hidden text-ellipsis">
                {activeDocumentInPreview.name}
              </div>
              <div className="text-[0.7rem] text-[var(--color-text)] opacity-50 whitespace-nowrap overflow-hidden text-ellipsis">
                <span className="uppercase">{activeDocumentInPreview.ext}</span>
                {previewHighlight?.page ? (
                  <>
                    <Sep />p. {previewHighlight.page}
                  </>
                ) : null}
                {previewHighlight?.sectionPath ? (
                  <>
                    <Sep />
                    {previewHighlight.sectionPath}
                  </>
                ) : null}
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <Tooltip title={expanded ? "Collapse" : "Expand"}>
                <Button
                  type="text"
                  size="small"
                  icon={expanded ? <CompressOutlined /> : <ExpandOutlined />}
                  onClick={() => setExpanded(!expanded)}
                  style={{ color: "var(--color-text)", opacity: 0.6 }}
                />
              </Tooltip>
              <Tooltip title="Download">
                <Button
                  type="text"
                  size="small"
                  icon={<DownloadOutlined />}
                  onClick={handleDownload}
                  style={{ color: "var(--color-text)", opacity: 0.6 }}
                />
              </Tooltip>
              <Tooltip title="Close">
                <Button
                  type="text"
                  size="small"
                  icon={<CloseOutlined />}
                  onClick={() => setActiveDocumentInPreview(null)}
                  style={{ color: "var(--color-text)", opacity: 0.6 }}
                />
              </Tooltip>
            </div>
          </div>

          {/* Text / original toggle */}
          <div className="flex items-center gap-1 px-3 py-1.5 border-b border-[var(--color-border)] shrink-0">
            {(["text", "original"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setModeOverride({ mode: m, nonce: highlightNonce })}
                className={`px-2.5 py-1 rounded-md border-0 cursor-pointer text-[0.75rem] transition-colors ${
                  mode === m
                    ? "bg-[var(--color-surface-elevated)] text-[var(--color-text)] font-semibold"
                    : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
                }`}
              >
                {m === "text" ? "Text" : "Original"}
              </button>
            ))}
          </div>

          {/* keyed so per-document state resets on switch */}
          <div className="flex-1 overflow-hidden">
            <PreviewContent
              key={activeDocumentInPreview.id}
              documentId={activeDocumentInPreview.id!}
              ext={activeDocumentInPreview.ext}
              mode={mode}
              highlight={previewHighlight}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
