import {useEffect, useState, useCallback} from "react";
import {Button, Card, Empty, message, Modal, Popconfirm, Tooltip, Typography, Upload, Progress} from "antd";
import {DeleteOutlined, DownloadOutlined, EyeOutlined, FilePdfOutlined, PlusOutlined, CheckCircleOutlined, LoadingOutlined, ExclamationCircleOutlined, ClockCircleOutlined} from "@ant-design/icons";
import {motion} from "framer-motion";
import {api} from "../../api/api";
import type {Document, DocumentStatus} from "../../types/document";
import {BsFiletypeDocx} from "react-icons/bs";
import moment from "moment";
import {LoadingFallback} from "../shared/LoadingFallback.tsx";
import {EditModal} from "./EditModal.tsx";
import {useDocumentStatusStream} from "../../hooks/useDocumentStatusStream";

const {Title, Text} = Typography;

const getStatusInfo = (status: DocumentStatus) => {
    switch (status) {
        case 'ready':
            return {icon: <CheckCircleOutlined />, color: '#22c55e', label: 'Ready'};
        case 'processing':
            return {icon: <LoadingOutlined spin />, color: '#3b82f6', label: 'Processing'};
        case 'failed':
            return {icon: <ExclamationCircleOutlined />, color: '#ef4444', label: 'Failed'};
        case 'pending':
        default:
            return {icon: <ClockCircleOutlined />, color: '#f59e0b', label: 'Pending'};
    }
};

const Documents = () => {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [uploading, setUploading] = useState(false);
    const [previewModal, setPreviewModal] = useState(false);
    const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewContent, setPreviewContent] = useState<string>("");
    const [previewError, setPreviewError] = useState<string>("");
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editingDocumentId, setEditingDocumentId] = useState<string | null>(null);

    const loadDocuments = useCallback(async () => {
        const res = await api.get("/v1/documents");
        setDocuments(res.data);
    }, []);

    // Handle SSE status updates
    const handleStatusUpdate = useCallback((update: { documentId: string; status: string; progress: number }) => {
        setDocuments(prev => prev.map(doc =>
            doc.id === update.documentId
                ? { ...doc, status: update.status as DocumentStatus, progress: update.progress }
                : doc
        ));
    }, []);

    useDocumentStatusStream(handleStatusUpdate);

    useEffect(() => {
        loadDocuments();
    }, [loadDocuments]);

    const uploadProps = {
        accept: ".pdf,.txt,.docx",
        showUploadList: false,
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        customRequest: async (options) => {
            const form = new FormData();
            form.append("file", options.file);

            setUploading(true);

            try {
                await api.post("/v1/documents/upload", form, {
                    headers: {"Content-Type": "multipart/form-data"},
                });

                options.onSuccess?.("ok");
                message.success("Document uploaded");
                loadDocuments();
            } catch (err) {
                options.onError?.(err);
                message.error("Failed to upload document");
            } finally {
                setUploading(false);
            }
        }
    };

    const downloadDocument = async (id: string) => {
        try {
            const response = await api.get(`/v1/documents/${id}`);
            if (response.data?.url) {
                window.open(response.data.url, "_blank");
            } else {
                message.error("No download URL received from server");
            }
        } catch (e) {
            console.log(e);
            message.error("Failed to download document");
            return;
        }
    }

    const deleteDocument = async (id: string) => {
        try {
            await api.delete(`/v1/documents/${id}`);
        } catch (e) {
            console.log(e);
            message.error("Failed to delete document");
            return;
        }
        message.success("Document deleted");
        await loadDocuments();
    };

    const previewDocument = async (doc: Document) => {
        setPreviewDoc(doc);
        setPreviewModal(true);
        setPreviewLoading(true);
        setPreviewError("");
        setPreviewContent("");

        try {
            const response = await api.get(`/v1/documents/${doc.id}`);
            if (response.data?.url) {
                setPreviewContent(response.data.url);
            } else {
                setPreviewError("No preview URL received from server");
            }
        } catch (err) {
            console.log(err);
            setPreviewError("Failed to load document preview. The URL may have expired.");
        } finally {
            setPreviewLoading(false);
        }
    };

    const getFileIcon = (doc: Document) => {
        if (doc.ext.includes("pdf")) {
            return <FilePdfOutlined/>;
        } else if ((doc.ext === "docx") || (doc.ext.includes("wordprocessingml.document"))) {
            return <BsFiletypeDocx/>;
        } else {
            return <Text className="text-lg font-semibold !text-white">TXT</Text>;
        }
    };

    const renderPreviewContent = () => {
        if (previewError) {
            return (
                <div className="text-red-500 text-center py-10">
                    {previewError}
                </div>
            );
        }

        if (!previewContent) {
            return (
                <div className="text-gray-500 text-center py-10">
                    No preview available
                </div>
            );
        }

        const ext = previewDoc?.ext.toLowerCase();

        if (ext?.includes("pdf")) {
            return (
                <iframe
                    src={previewContent}
                    style={{width: "100%", height: "70vh", border: "none"}}
                    title="PDF Preview"
                />
            );
        }

        if (ext === "docx" || ext?.includes("wordprocessingml.document")) {
            const officeViewerUrl =
                `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewContent)}`;

            return (
                <iframe
                    src={officeViewerUrl}
                    style={{width: "100%", height: "70vh", border: "none"}}
                    title="DOCX Preview"
                />
            );
        }

        if (ext?.includes("txt") || ext?.includes("text/plain")) {
            return (
                <iframe
                    src={previewContent}
                    style={{width: "100%", height: "70vh", border: "none"}}
                    title="TXT Preview"
                />
            );
        }

        return (
            <div className="text-gray-500 text-center py-10">
                Preview not supported for this file type.
            </div>
        );
    };

    const handleEdit = (docId: string) => {
        setEditingDocumentId(docId);
        setEditModalOpen(true);
    }

    return (
        <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            className="p-10"
        >
            <div className="flex flex-col gap-6 mb-12">
                <div>
                    <Title level={2} className="m-0 mb-2">Documents</Title>
                    <Text style={{opacity: 0.65, fontSize: "14px"}}>
                        Upload and manage files for your RAG assistant and chat context.
                    </Text>
                </div>

                <Upload {...uploadProps}>
                    <Button
                        type="primary"
                        icon={<PlusOutlined/>}
                        loading={uploading}
                        disabled={uploading}
                        className="rounded-lg"
                        style={{
                            background: "var(--color-primary)",
                            border: "none",
                            height: "40px",
                            fontSize: "14px",
                            fontWeight: "500"
                        }}
                    >
                        Upload Document
                    </Button>
                </Upload>
            </div>

            {!documents || documents.length === 0 ? (
                <div className="flex justify-center mt-20">
                    <Empty
                        description="No documents yet"
                        style={{opacity: 0.6}}
                    />
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {documents.map((doc) => (
                        <motion.div
                            key={doc.id}
                            initial={{opacity: 0, y: 10}}
                            animate={{opacity: 1, y: 0}}
                            transition={{duration: 0.2}}
                        >
                            <Card
                                className="rounded-xl bg-[var(--color-surface)] shadow-md transition-shadow duration-200 h-full"
                                bodyStyle={{padding: "16px", display: "flex", flexDirection: "column", height: "100%"}}
                            >
                                <div
                                    className="w-14 h-14 rounded-lg flex items-center justify-center text-white text-2xl mb-4"
                                    style={{
                                        background: "linear-gradient(135deg, var(--color-primary), var(--color-accent))"
                                    }}
                                >
                                    {getFileIcon(doc)}
                                </div>

                                <div className="flex-1 min-w-0 mb-3 flex flex-col">
                                    <Tooltip title={doc.name}>
                                        <Text
                                            strong
                                            /* eslint-disable-next-line @typescript-eslint/ban-ts-comment */
                                            // @ts-expect-error
                                            ellipsis={{rows: 2}}
                                            className="text-sm mb-1"
                                        >
                                            {doc.name}
                                        </Text>
                                    </Tooltip>
                                    <Text
                                        type="secondary"
                                        style={{fontSize: "12px", opacity: 0.6}}
                                        ellipsis
                                    >
                                        {doc.ext.toUpperCase()}
                                    </Text>
                                </div>

                                {/* Status indicator */}
                                {doc.status === 'processing' ? (
                                    <div className="mb-4">
                                        <Progress
                                            percent={doc.progress}
                                            size="small"
                                            strokeColor={{
                                                '0%': '#3b82f6',
                                                '100%': '#22c55e',
                                            }}
                                        />
                                        <div className="text-xs mt-1" style={{color: '#3b82f6'}}>
                                            Processing...
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 mb-4">
                                        <span style={{color: getStatusInfo(doc.status).color, fontSize: '14px'}}>
                                            {getStatusInfo(doc.status).icon}
                                        </span>
                                        <span className="text-xs" style={{color: getStatusInfo(doc.status).color}}>
                                            {getStatusInfo(doc.status).label}
                                        </span>
                                    </div>
                                )}

                                <div
                                    className="text-xs opacity-50 mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
                                    Uploaded {moment.utc(doc.createdAt).local().fromNow(true)} ago
                                </div>

                                <div className="flex items-center justify-between">
                                    <Button
                                        type="primary"
                                        onClick={() => handleEdit(doc.id)}
                                    >
                                        Edit
                                    </Button>
                                    <div className="flex gap-2 justify-end">
                                        <Tooltip title="Preview">
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<EyeOutlined/>}
                                                className="text-green-500 hover:text-green-600"
                                                onClick={() => previewDocument(doc)}
                                            />
                                        </Tooltip>
                                        <Tooltip title="Download">
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<DownloadOutlined/>}
                                                className="text-blue-500 hover:text-blue-600"
                                                onClick={() => downloadDocument(doc.id)}
                                            />
                                        </Tooltip>
                                        <Popconfirm title="Delete document?"
                                                    onConfirm={() => deleteDocument(doc.id)}
                                                    okText="Yes"
                                                    okButtonProps={{danger: true}}
                                                    cancelText="No">
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<DeleteOutlined/>}
                                                danger
                                            />
                                        </Popconfirm>
                                    </div>
                                </div>
                            </Card>
                        </motion.div>
                    ))}
                </div>
            )}

            <Modal
                title={`Preview: ${previewDoc?.name}`}
                open={previewModal}
                onCancel={() => setPreviewModal(false)}
                width={900}
                footer={[
                    <Button key="close" onClick={() => setPreviewModal(false)}>
                        Close
                    </Button>
                ]}
            >
                {previewLoading ? (
                    <div className="flex justify-center items-center h-64">
                        <LoadingFallback/>
                    </div>
                ) : (
                    renderPreviewContent()
                )}
            </Modal>

            <EditModal
                id={editingDocumentId}
                open={editModalOpen}
                setOpen={setEditModalOpen}
                loadDocuments={loadDocuments}
            />
        </motion.div>
    );
};

export default Documents;