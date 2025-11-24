import {Modal, Space, Typography} from "antd";
import React from "react";
import {CircleAlert} from "lucide-react";

const {Text} = Typography;

interface ConfirmModalProps {
    open: boolean;
    title: string;
    onConfirm: () => void;
    onCancel: () => void;
    okText?: string;
    cancelText?: string;
}

export const ConfirmModal: React.FC<ConfirmModalProps> =
    ({
         open,
         title,
         onConfirm,
         onCancel,
         okText = "Delete",
         cancelText = "Cancel",
     }) => {
        return (
            <Modal
                open={open}
                onOk={onConfirm}
                onCancel={onCancel}
                okText={okText}
                cancelText={cancelText}
                okButtonProps={{danger: true}}
                cancelButtonProps={{type: "primary"}}
                keyboard={true}
            >
                <Space size="middle" style={{display: "flex", alignItems: "center"}}>
                    <CircleAlert color="#fa8c16" size={32}/>
                    <Text strong style={{fontSize: 16}}>
                        {title}
                    </Text>
                </Space>
            </Modal>
        );
    };
