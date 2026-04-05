import {motion, AnimatePresence} from "framer-motion";
import {LoadingOutlined} from "@ant-design/icons";

interface TypingIndicatorProps {
    step?: string;
}

export const TypingIndicator = ({step}: TypingIndicatorProps) => {
    return (
        <div className="flex justify-start pb-2">
            <div
                className="px-4 py-3 rounded-xl rounded-bl-none border border-[var(--color-border)]"
            >
                <div className="flex items-center gap-2 min-h-[20px]">
                    <LoadingOutlined
                        spin
                        style={{ fontSize: "14px", color: "var(--color-primary)" }}
                    />
                    <AnimatePresence mode="wait">
                        <motion.span
                            key={step || "default"}
                            initial={{opacity: 0, y: 4}}
                            animate={{opacity: 1, y: 0}}
                            exit={{opacity: 0, y: -4}}
                            transition={{duration: 0.15}}
                            className="text-[0.82rem] text-[var(--color-text)] opacity-60 font-medium"
                        >
                            {step || "Thinking..."}
                        </motion.span>
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};
