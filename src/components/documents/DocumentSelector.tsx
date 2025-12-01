import {useEffect, useState} from "react";
import {Badge, Button, Checkbox, Empty, message, Popover} from "antd";
import {FileOutlined, PaperClipOutlined} from "@ant-design/icons";
import {api} from "../../api/api";
import type {Document} from "../../types/document";

interface DocumentSelectorProps {
    selectedDocumentIds: string[];
    onDocumentsSelected: (documentIds: string[]) => void;
    disabled?: boolean;
}

export const DocumentSelector =
    ({
         selectedDocumentIds = [],
         onDocumentsSelected,
         disabled = false
     }: DocumentSelectorProps) => {
        const [documents, setDocuments] = useState<Document[]>([]);
        const [loading, setLoading] = useState(false);
        const [selectedIds, setSelectedIds] = useState<string[]>(selectedDocumentIds);
        const [open, setOpen] = useState(false);

        useEffect(() => {
            setSelectedIds(selectedDocumentIds);
        }, [selectedDocumentIds]);

        useEffect(() => {
            if (open && documents?.length === 0) {
                loadDocuments();
            }
        }, [open]);

        const loadDocuments = async () => {
            setLoading(true);
            try {
                const res = await api.get("/v1/documents");
                setDocuments(res.data);
            } catch (error) {
                console.error("Failed to load documents:", error);
                message.error("Failed to load documents");
            } finally {
                setLoading(false);
            }
        };

        const handleToggle = (docId: string) => {
            const newSelectedIds = selectedIds.includes(docId)
                ? selectedIds.filter(id => id !== docId)
                : [...selectedIds, docId];

            setSelectedIds(newSelectedIds);
            onDocumentsSelected(newSelectedIds);
        };

        const handleClear = () => {
            setSelectedIds([]);
            onDocumentsSelected([]);
            setOpen(false);
        };


        const content = (
            <div
                className="w-80"
                style={{
                    maxHeight: "400px",
                    display: "flex",
                    flexDirection: "column"
                }}
            >
                <div
                    className="flex items-center justify-between mb-3 pb-3"
                    style={{
                        borderBottom: "1px solid var(--color-hover)"
                    }}
                >
                <span
                    className="font-semibold text-sm"
                    style={{color: "var(--color-text)"}}
                >
                    Select Documents
                </span>
                    {selectedIds.length > 0 && (
                        <Button
                            type="link"
                            size="small"
                            onClick={handleClear}
                            style={{
                                height: "auto",
                                color: "var(--color-primary)"
                            }}
                        >
                            Clear all
                        </Button>
                    )}
                </div>

                {loading ? (
                    <div className="flex justify-center py-10">
                    <span style={{color: "var(--color-text)", opacity: 0.6}}>
                        Loading documents...
                    </span>
                    </div>
                ) : !documents || documents?.length === 0 ? (
                    <Empty
                        description={
                            <span style={{color: "var(--color-text)", opacity: 0.6}}>
                            No documents available
                        </span>
                        }
                        style={{margin: "40px 0"}}
                    />
                ) : (
                    <div
                        className="space-y-1 overflow-y-auto"
                        style={{
                            maxHeight: "320px",
                            paddingRight: "4px"
                        }}
                    >
                        {documents?.map(doc => (
                            <div
                                key={doc.id}
                                className="flex items-center p-2 rounded-lg cursor-pointer transition-all"
                                onClick={() => handleToggle(doc.id)}
                                style={{
                                    background: selectedIds.includes(doc.id)
                                        ? "var(--color-hover)"
                                        : "transparent",
                                }}
                                onMouseEnter={(e) => {
                                    if (!selectedIds.includes(doc.id)) {
                                        e.currentTarget.style.background = "var(--color-surface-elevated)";
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (!selectedIds.includes(doc.id)) {
                                        e.currentTarget.style.background = "transparent";
                                    }
                                }}
                            >
                                <Checkbox
                                    checked={selectedIds.includes(doc.id)}
                                    onChange={() => handleToggle(doc.id)}
                                    onClick={(e) => e.stopPropagation()}
                                    className="custom-checkbox"
                                />
                                <FileOutlined
                                    className="mx-3 text-base"
                                    style={{color: "var(--color-primary)"}}
                                />
                                <div className="flex-1 min-w-0">
                                    <div
                                        className="font-medium text-sm truncate"
                                        style={{color: "var(--color-text)"}}
                                    >
                                        {doc.name}
                                    </div>
                                    <div
                                        className="text-xs"
                                        style={{
                                            color: "var(--color-text)",
                                            opacity: 0.5
                                        }}
                                    >
                                        {doc.ext.toUpperCase()}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );

        return (
            <Popover
                content={content}
                trigger="click"
                open={open}
                onOpenChange={setOpen}
                placement="topLeft"
                overlayInnerStyle={{
                    background: "var(--color-surface)",
                    border: "1px solid var(--color-hover)",
                    borderRadius: "12px",
                    padding: "16px",
                    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)"
                }}
            >
                <Badge
                    count={selectedIds.length}
                    offset={[-4, 4]}
                    style={{
                        background: "var(--color-primary)",
                        color: "var(--color-bg)"
                    }}
                >
                    <Button
                        type="default"
                        size="large"
                        icon={<PaperClipOutlined/>}
                        disabled={disabled}
                        className="rounded-xl"
                        style={{
                            width: "40px",
                            padding: "0",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            background: "var(--color-surface)",
                            border: "1px solid var(--color-hover)",
                            color: selectedIds.length > 0 ? "var(--color-primary)" : "var(--color-text)",
                        }}
                    />
                </Badge>
            </Popover>
        );
    };