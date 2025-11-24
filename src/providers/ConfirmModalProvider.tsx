import React, {useState} from "react";
import {ConfirmModal} from "../components/shared/ConfirmModal.tsx";
import {ModalContext} from "../hooks/useModal.tsx";

export interface ModalContextProps {
    showConfirm: (title: string, onConfirm: () => void) => void;
}

export const ModalProvider: React.FC<{ children: React.ReactNode }> = ({children}) => {
    const [open, setOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [onConfirm, setOnConfirm] = useState<() => void>(() => () => {
    });

    const showConfirm = (modalTitle: string, confirmCallback: () => void) => {
        setTitle(modalTitle);
        setOnConfirm(() => () => {
            confirmCallback();
            setOpen(false);
        });
        setOpen(true);
    };

    return (
        <ModalContext.Provider value={{showConfirm}}>
            {children}
            <ConfirmModal
                open={open}
                title={title}
                onConfirm={onConfirm}
                onCancel={() => setOpen(false)}
            />
        </ModalContext.Provider>
    );
};
