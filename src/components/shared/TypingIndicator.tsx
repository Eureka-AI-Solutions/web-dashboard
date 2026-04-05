import {motion, AnimatePresence} from "framer-motion";
import {LoadingOutlined} from "@ant-design/icons";

interface TypingIndicatorProps {
    step?: string;
}

export const TypingIndicator = ({step}: TypingIndicatorProps) => {
    return (
        <div className="flex justify-start" style={{paddingBottom: "8px"}}>
            <div
                className="px-4 py-3 rounded-xl rounded-bl-none"
                style={{
                    // background: "var(--color-surface)",
                    border: "1px solid var(--color-border, rgba(255,255,255,0.06))",
                }}
            >
                <div style={{display: "flex", alignItems: "center", gap: "8px", minHeight: "20px"}}>
                    <LoadingOutlined
                        spin
                        style={{
                            fontSize: "14px",
                            color: "var(--color-primary)",
                        }}
                    />
                    <AnimatePresence mode="wait">
                        <motion.span
                            key={step || "default"}
                            initial={{opacity: 0, y: 4}}
                            animate={{opacity: 1, y: 0}}
                            exit={{opacity: 0, y: -4}}
                            transition={{duration: 0.15}}
                            style={{
                                fontSize: "0.82rem",
                                color: "var(--color-text)",
                                opacity: 0.6,
                                fontWeight: 500,
                            }}
                        >
                            {step || "Thinking..."}
                        </motion.span>
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};
