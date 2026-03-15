import React, {useEffect, useState} from "react";
import {Button, Tooltip} from "antd";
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
import {AnimatePresence, motion} from "framer-motion";
import {api} from "../../api/api.ts";
import type {Document} from "../../types/document.ts";
import {LoadingFallback} from "../shared/LoadingFallback.tsx";

interface DocumentPreviewPanelProps {
    document: Document | null;
    onClose: () => void;
}

const getFileIcon = (ext: string) => {
    switch (ext?.toLowerCase()) {
        case 'pdf':
            return <FilePdfOutlined/>;
        case 'doc':
        case 'docx':
            return <FileWordOutlined/>;
        case 'txt':
            return <FileTextOutlined/>;
        default:
            return <FileOutlined/>;
    }
};

export const DocumentPreviewPanel: React.FC<DocumentPreviewPanelProps> = ({document, onClose}) => {
    const [previewUrl, setPreviewUrl] = useState<string>("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        if (!document) {
            setPreviewUrl("");
            setError("");
            return;
        }

        const loadPreview = async () => {
            setLoading(true);
            setError("");
            setPreviewUrl("");
            try {
                const response = await api.get(`/v1/documents/${document.id}`);
                if (response.data?.url) {
                    setPreviewUrl(response.data.url);
                } else {
                    setError("No preview URL available");
                }
            } catch {
                setError("Failed to load preview");
            } finally {
                setLoading(false);
            }
        };

        loadPreview();
    }, [document?.id]);

    const handleDownload = () => {
        if (previewUrl) {
            window.open(previewUrl, "_blank");
        }
    };

    const renderPreview = () => {
        if (loading) return <LoadingFallback/>;
        if (error) return (
            <div style={{
                display: "flex", alignItems: "center", justifyContent: "center",
                height: "100%", color: "var(--color-text)", opacity: 0.5, fontSize: "0.9rem",
            }}>
                {error}
            </div>
        );
        if (!previewUrl) return null;

        const ext = document?.ext?.toLowerCase();

        if (ext?.includes("pdf")) {
            return <iframe src={previewUrl} style={{width: "100%", height: "100%", border: "none"}} title="PDF Preview"/>;
        }

        if (ext === "docx" || ext?.includes("wordprocessingml")) {
            const officeUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewUrl)}`;
            return <iframe src={officeUrl} style={{width: "100%", height: "100%", border: "none"}} title="DOCX Preview"/>;
        }

        if (ext?.includes("txt") || ext?.includes("text")) {
            return <iframe src={previewUrl} style={{width: "100%", height: "100%", border: "none"}} title="TXT Preview"/>;
        }

        return (
            <div style={{
                display: "flex", alignItems: "center", justifyContent: "center",
                height: "100%", color: "var(--color-text)", opacity: 0.5,
            }}>
                Preview not supported for this file type
            </div>
        );
    };

    return (
        <AnimatePresence>
            {document && (
                <motion.div
                    initial={{width: 0, opacity: 0}}
                    animate={{width: expanded ? 600 : 400, opacity: 1}}
                    exit={{width: 0, opacity: 0}}
                    transition={{duration: 0.25, ease: [0.4, 0, 0.2, 1]}}
                    style={{
                        height: "100%",
                        flexShrink: 0,
                        display: "flex",
                        flexDirection: "column",
                        borderLeft: "1px solid var(--color-border)",
                        background: "var(--color-surface)",
                        overflow: "hidden",
                        zIndex: 60,
                    }}
                >
                    {/* Header */}
                    <div style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "12px 16px",
                        borderBottom: "1px solid var(--color-border)",
                        flexShrink: 0,
                    }}>
                        <span style={{color: "var(--color-primary)", fontSize: "16px", flexShrink: 0}}>
                            {getFileIcon(document.ext)}
                        </span>
                        <div style={{flex: 1, minWidth: 0}}>
                            <div style={{
                                fontWeight: 600,
                                color: "var(--color-text)",
                                fontSize: "0.85rem",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                            }}>
                                {document.name}
                            </div>
                            <div style={{
                                fontSize: "0.7rem",
                                color: "var(--color-text)",
                                opacity: 0.5,
                                textTransform: "uppercase",
                            }}>
                                {document.ext}
                            </div>
                        </div>
                        <div style={{display: "flex", gap: "4px", flexShrink: 0}}>
                            <Tooltip title={expanded ? "Collapse" : "Expand"}>
                                <Button
                                    type="text"
                                    size="small"
                                    icon={expanded ? <CompressOutlined/> : <ExpandOutlined/>}
                                    onClick={() => setExpanded(!expanded)}
                                    style={{color: "var(--color-text)", opacity: 0.6}}
                                />
                            </Tooltip>
                            <Tooltip title="Download">
                                <Button
                                    type="text"
                                    size="small"
                                    icon={<DownloadOutlined/>}
                                    onClick={handleDownload}
                                    disabled={!previewUrl}
                                    style={{color: "var(--color-text)", opacity: 0.6}}
                                />
                            </Tooltip>
                            <Tooltip title="Close">
                                <Button
                                    type="text"
                                    size="small"
                                    icon={<CloseOutlined/>}
                                    onClick={onClose}
                                    style={{color: "var(--color-text)", opacity: 0.6}}
                                />
                            </Tooltip>
                        </div>
                    </div>

                    {/* Preview content */}
                    <div style={{flex: 1, overflow: "hidden"}}>
                        {renderPreview()}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
