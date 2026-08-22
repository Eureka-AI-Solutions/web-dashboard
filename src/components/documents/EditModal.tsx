import {Form, Input, message, Modal} from "antd";
import React, {useEffect, useState} from "react";
import {api} from "../../api/api.ts";
import {motion} from "framer-motion";

interface ModalProps {
    open: boolean;
    id: string | null;
    setOpen: (open: boolean) => void;
    loadDocuments: () => Promise<void>;
}

interface EditDocumentPayload {
    name: string;
}

export const EditModal: React.FC<ModalProps> = ({open, id, setOpen, loadDocuments}) => {
    const [form] = Form.useForm();
    const [shakeError, setShakeError] = useState(false);
    const [isEditBtnLoading, setIsEditBtnLoading] = useState(false);

    useEffect(() => {
        if (!open || !id) return;

        // Clear first, otherwise the previously edited document's name is shown
        // (and can be saved onto this one) until the request comes back.
        form.resetFields();

        const fetchDocument = async () => {
            try {
                const response = await api.get(`/v1/documents/${id}/details`);
                if (response.status === 200) {
                    const document = response.data;
                    form.setFieldsValue({name: document.name});
                }
            } catch (e) {
                console.log(e);
                message.error("Failed to fetch document details.");
            }
        }
        fetchDocument();
    }, [open, id, form]);

    const onFinish = async (payload: EditDocumentPayload) => {
        setIsEditBtnLoading(true);
        try {
            const response = await api.patch(`/v1/documents/${id}`, payload);
            if (response.status === 200) {
                await loadDocuments();
                setOpen(false);
                message.success("Document updated successfully!");
            }
        } catch (e) {
            setShakeError(true);
            console.log(e);
        } finally {
            setIsEditBtnLoading(false);
        }
    }

    const onFinishFailed = () => {
        setShakeError(false);
        requestAnimationFrame(() => setShakeError(true));
    }

    return (
        <Modal
            okButtonProps={{loading: isEditBtnLoading}}
            okText="Save"
            title="Edit Document"
            open={open}
            onCancel={() => setOpen(false)}
            onOk={() => form.submit()}
        >
            <motion.div
                animate={{x: shakeError ? [-8, 8, -8, 8, 0] : 0}}
                transition={{
                    x: {duration: 0.4},
                    default: {type: "spring", stiffness: 120, damping: 20},
                }}
            >
                <Form form={form} layout="vertical" onFinish={onFinish} onFinishFailed={onFinishFailed}>
                    <Form.Item
                        name="name"
                        label="Name"
                        rules={[{required: true, message: 'Please input the document name!'}]}
                    >
                        <Input/>
                    </Form.Item>
                </Form>
            </motion.div>
        </Modal>
    )
}