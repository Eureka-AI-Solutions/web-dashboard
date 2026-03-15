import React, {useEffect, useState, useCallback, useMemo} from "react";
import {Badge, Checkbox, Empty, message as antdMessage, Popover, Progress, Tooltip} from "antd";
import {
    FilePdfOutlined,
    FileWordOutlined,
    FileTextOutlined,
    FileOutlined,
    CloseOutlined,
    PlusOutlined,
    FolderOpenOutlined,
    LoadingOutlined,
    CheckCircleOutlined,
    ExclamationCircleOutlined,
    ClockCircleOutlined,
} from "@ant-design/icons";
import {AnimatePresence, motion} from "framer-motion";
import {api} from "../../api/api.ts";
import type {Document, DocumentStatus} from "../../types/document.ts";
import {useDocumentStatusStream} from "../../hooks/useDocumentStatusStream.ts";

interface SessionDocumentBarProps {
    documentIds: string[];
    onRemoveDocument: (id: string) => void;
    onDocumentsChanged: (ids: string[]) => void;
    onDocumentClick?: (doc: Document) => void;
    activePreviewId?: string | null;
    disabled?: boolean;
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

const getStatusInfo = (status: DocumentStatus) => {
    switch (status) {
        case 'ready':
            return {icon: <CheckCircleOutlined/>, color: '#22c55e', label: 'Ready', selectable: true};
        case 'processing':
            return {icon: <LoadingOutlined spin/>, color: '#3b82f6', label: 'Processing', selectable: false};
        case 'failed':
            return {icon: <ExclamationCircleOutlined/>, color: '#ef4444', label: 'Failed', selectable: false};
        default:
            return {icon: <ClockCircleOutlined/>, color: '#f59e0b', label: 'Pending', selectable: false};
    }
};

export const SessionDocumentBar: React.FC<SessionDocumentBarProps> = ({
    documentIds,
    onRemoveDocument,
    onDocumentsChanged,
    onDocumentClick,
    activePreviewId,
    disabled = false,
}) => {
    const [allDocuments, setAllDocuments] = useState<Document[]>([]);
    const [loading, setLoading] = useState(false);
    const [popoverOpen, setPopoverOpen] = useState(false);

    const loadDocuments = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get("/v1/documents");
            setAllDocuments(res.data);
        } catch (error) {
            console.error("Failed to load documents:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    const handleStatusUpdate = useCallback((update: { documentId: string; status: string; progress: number }) => {
        setAllDocuments(prev => prev.map(doc =>
            doc.id === update.documentId
                ? {...doc, status: update.status as DocumentStatus, progress: update.progress}
                : doc
        ));
    }, []);

    useDocumentStatusStream(handleStatusUpdate);

    useEffect(() => {
        if (popoverOpen) {
            loadDocuments();
        }
    }, [popoverOpen, loadDocuments]);

    // Also load on mount if there are selected docs (to show pills)
    useEffect(() => {
        if (documentIds.length > 0 && allDocuments.length === 0) {
            loadDocuments();
        }
    }, [documentIds.length]);

    const selectedDocs = useMemo(() => {
        return documentIds
            .map(id => allDocuments.find(d => d.id === id))
            .filter(Boolean) as Document[];
    }, [documentIds, allDocuments]);

    const handleToggle = (doc: Document) => {
        const statusInfo = getStatusInfo(doc.status);
        if (!statusInfo.selectable) {
            antdMessage.warning(`Cannot select: ${statusInfo.label}`);
            return;
        }
        const newIds = documentIds.includes(doc.id)
            ? documentIds.filter(id => id !== doc.id)
            : [...documentIds, doc.id];
        onDocumentsChanged(newIds);
    };

    const popoverContent = (
        <div style={{width: "320px", maxHeight: "400px", display: "flex", flexDirection: "column"}}>
            <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                paddingBottom: "12px", marginBottom: "12px",
                borderBottom: "1px solid var(--color-border)",
            }}>
                <div style={{display: "flex", alignItems: "center", gap: "8px"}}>
                    <FolderOpenOutlined style={{color: "var(--color-primary)", fontSize: "16px"}}/>
                    <span style={{fontWeight: 600, color: "var(--color-text)", fontSize: "0.9rem"}}>
                        Attach Documents
                    </span>
                </div>
                {documentIds.length > 0 && (
                    <button
                        onClick={() => {
                            onDocumentsChanged([]);
                            setPopoverOpen(false);
                        }}
                        style={{
                            background: "none", border: "none", cursor: "pointer",
                            color: "var(--color-primary)", fontSize: "0.8rem", padding: "4px 8px",
                        }}
                    >
                        Clear all
                    </button>
                )}
            </div>

            {loading && allDocuments.length === 0 ? (
                <div style={{display: "flex", justifyContent: "center", padding: "40px 0"}}>
                    <motion.div
                        animate={{rotate: 360}}
                        transition={{duration: 1, repeat: Infinity, ease: "linear"}}
                        style={{
                            width: "24px", height: "24px",
                            border: "3px solid var(--color-border)",
                            borderTopColor: "var(--color-primary)",
                            borderRadius: "50%",
                        }}
                    />
                </div>
            ) : !allDocuments || allDocuments.length === 0 ? (
                <Empty
                    image={Empty.PRESENTED_IMAGE_DEFAULT}
                    description={<span style={{color: "var(--color-text)", opacity: 0.6}}>No documents uploaded yet</span>}
                    style={{margin: "30px 0"}}
                />
            ) : (
                <div style={{overflowY: "auto", maxHeight: "280px", display: "flex", flexDirection: "column", gap: "4px"}}>
                    {allDocuments.map(doc => {
                        const isSelected = documentIds.includes(doc.id);
                        const statusInfo = getStatusInfo(doc.status);
                        const isDisabled = !statusInfo.selectable;

                        return (
                            <motion.div
                                key={doc.id}
                                whileTap={isDisabled ? {} : {scale: 0.99}}
                                onClick={() => !isDisabled && handleToggle(doc)}
                                style={{
                                    display: "flex", flexDirection: "column",
                                    padding: "10px 12px", borderRadius: "10px",
                                    cursor: isDisabled ? "not-allowed" : "pointer",
                                    opacity: isDisabled ? 0.6 : 1,
                                    background: isSelected ? "rgba(var(--color-primary-rgb), 0.1)" : "transparent",
                                    border: isSelected ? "1px solid var(--color-primary)" : "1px solid transparent",
                                    transition: "all 0.15s ease",
                                }}
                                onMouseEnter={(e) => {
                                    if (!isSelected && !isDisabled) e.currentTarget.style.background = "var(--color-surface-elevated)";
                                }}
                                onMouseLeave={(e) => {
                                    if (!isSelected && !isDisabled) e.currentTarget.style.background = "transparent";
                                }}
                            >
                                <div style={{display: "flex", alignItems: "center"}}>
                                    <Checkbox
                                        checked={isSelected}
                                        disabled={isDisabled}
                                        onClick={(e) => e.stopPropagation()}
                                        onChange={() => handleToggle(doc)}
                                        style={{marginRight: "10px"}}
                                    />
                                    <span style={{
                                        color: isSelected ? "var(--color-primary)" : "var(--color-text)",
                                        fontSize: "16px", marginRight: "10px",
                                    }}>
                                        {getFileIcon(doc.ext)}
                                    </span>
                                    <div style={{flex: 1, minWidth: 0}}>
                                        <div style={{
                                            fontWeight: isSelected ? 600 : 500,
                                            color: "var(--color-text)", fontSize: "0.85rem",
                                            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                                        }}>
                                            {doc.name}
                                        </div>
                                        <div style={{
                                            fontSize: "0.7rem", color: "var(--color-text)",
                                            opacity: 0.5, textTransform: "uppercase",
                                        }}>
                                            {doc.ext}
                                        </div>
                                    </div>
                                    <Tooltip title={statusInfo.label}>
                                        <span style={{color: statusInfo.color, fontSize: "14px", marginLeft: "8px"}}>
                                            {statusInfo.icon}
                                        </span>
                                    </Tooltip>
                                </div>
                                {doc.status === 'processing' && (
                                    <div style={{marginTop: "8px", paddingLeft: "32px"}}>
                                        <Progress
                                            percent={doc.progress}
                                            size="small"
                                            strokeColor={{'0%': '#3b82f6', '100%': '#22c55e'}}
                                            showInfo={false}
                                        />
                                    </div>
                                )}
                            </motion.div>
                        );
                    })}
                </div>
            )}
        </div>
    );

    return (
        <div
            style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                borderBottom: "1px solid var(--color-border)",
                flexShrink: 0,
                minHeight: "48px",
            }}
        >
            <Popover
                content={popoverContent}
                trigger="click"
                open={popoverOpen}
                onOpenChange={setPopoverOpen}
                placement="bottomLeft"
                overlayInnerStyle={{
                    background: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "16px",
                    padding: "16px",
                    boxShadow: "0 20px 50px rgba(0, 0, 0, 0.3)",
                }}
            >
                <Badge
                    count={documentIds.length}
                    offset={[-2, 2]}
                    style={{
                        background: "linear-gradient(135deg, var(--color-primary), var(--color-accent))",
                        boxShadow: "0 2px 8px rgba(var(--color-primary-rgb), 0.3)",
                        display: documentIds.length > 0 ? undefined : "none",
                    }}
                >
                    <button
                        disabled={disabled}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "4px 12px",
                            borderRadius: "8px",
                            border: documentIds.length > 0
                                ? "1px solid var(--color-primary)"
                                : "1px dashed var(--color-border)",
                            background: documentIds.length > 0
                                ? "rgba(var(--color-primary-rgb), 0.08)"
                                : "transparent",
                            cursor: disabled ? "not-allowed" : "pointer",
                            color: documentIds.length > 0 ? "var(--color-primary)" : "var(--color-text)",
                            opacity: disabled ? 0.5 : 1,
                            fontSize: "0.8rem",
                            fontWeight: 500,
                            transition: "all 0.15s ease",
                            whiteSpace: "nowrap",
                            flexShrink: 0,
                        }}
                    >
                        {documentIds.length > 0
                            ? <FolderOpenOutlined style={{fontSize: "14px"}}/>
                            : <PlusOutlined style={{fontSize: "12px"}}/>
                        }
                        {documentIds.length > 0 ? "Documents" : "Attach docs"}
                    </button>
                </Badge>
            </Popover>

            {/* Selected document pills */}
            <AnimatePresence>
                {selectedDocs.length > 0 && (
                    <motion.div
                        initial={{opacity: 0}}
                        animate={{opacity: 1}}
                        exit={{opacity: 0}}
                        style={{
                            display: "flex",
                            gap: "6px",
                            overflowX: "auto",
                            flex: 1,
                            scrollbarWidth: "none",
                        }}
                    >
                        {selectedDocs.map((doc) => {
                            const isActive = activePreviewId === doc.id;
                            return (
                                <motion.div
                                    key={doc.id}
                                    initial={{opacity: 0, scale: 0.8}}
                                    animate={{opacity: 1, scale: 1}}
                                    exit={{opacity: 0, scale: 0.8}}
                                    layout
                                    onClick={() => onDocumentClick?.(doc)}
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "5px",
                                        padding: "3px 8px 3px 10px",
                                        borderRadius: "8px",
                                        background: isActive
                                            ? "rgba(var(--color-primary-rgb), 0.15)"
                                            : "rgba(var(--color-primary-rgb), 0.06)",
                                        border: isActive
                                            ? "1px solid var(--color-primary)"
                                            : "1px solid rgba(var(--color-primary-rgb), 0.15)",
                                        fontSize: "0.78rem",
                                        color: "var(--color-text)",
                                        whiteSpace: "nowrap",
                                        flexShrink: 0,
                                        cursor: "pointer",
                                        transition: "all 0.15s ease",
                                    }}
                                >
                                    <span style={{color: "var(--color-primary)", fontSize: "11px", flexShrink: 0}}>
                                        {getFileIcon(doc.ext)}
                                    </span>
                                    <Tooltip title={`Click to ${isActive ? 'close' : 'preview'} ${doc.name}`}>
                                        <span style={{
                                            maxWidth: "100px", overflow: "hidden", textOverflow: "ellipsis",
                                        }}>
                                            {doc.name}
                                        </span>
                                    </Tooltip>
                                    {!disabled && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onRemoveDocument(doc.id);
                                            }}
                                            style={{
                                                background: "none", border: "none", padding: "1px",
                                                cursor: "pointer", color: "var(--color-text)",
                                                opacity: 0.35, display: "flex", alignItems: "center",
                                                borderRadius: "4px", transition: "all 0.15s ease", flexShrink: 0,
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.opacity = "1";
                                                e.currentTarget.style.color = "#ef4444";
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.opacity = "0.35";
                                                e.currentTarget.style.color = "var(--color-text)";
                                            }}
                                        >
                                            <CloseOutlined style={{fontSize: "9px"}}/>
                                        </button>
                                    )}
                                </motion.div>
                            );
                        })}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
