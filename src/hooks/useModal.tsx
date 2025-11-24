import {createContext, useContext} from "react";
import type {ModalContextProps} from "../providers/ConfirmModalProvider.tsx";

export const ModalContext = createContext<ModalContextProps | undefined>(undefined);

export const useModal = () => {
    const context = useContext(ModalContext);
    if (!context) throw new Error("useModal must be used within ModalProvider");
    return context;
};