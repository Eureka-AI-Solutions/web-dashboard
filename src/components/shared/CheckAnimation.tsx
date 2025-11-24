import {motion} from "framer-motion";
import React from "react";

interface CheckAnimationProps {
    width?: string;
    height?: string;
    strokeWidth?: string;
}

export const CheckAnimation: React.FC<CheckAnimationProps> = ({ width, height, strokeWidth }) => {
    return (
        <motion.div
            className="flex justify-center"
            initial={{scale: 0.6, opacity: 0}}
            animate={{scale: 1, opacity: 1}}
            transition={{type: "spring", stiffness: 180, damping: 15, duration: 0.4}}
        >
            <svg
                width={width || "24"}
                height={height || "24"}
                viewBox="0 0 72 72"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >
                <motion.circle
                    cx="36"
                    cy="36"
                    r="30"
                    stroke="#22c55e"
                    strokeWidth={strokeWidth || "3"}
                    strokeLinecap="round"
                    strokeDasharray="190"
                    strokeDashoffset="190"
                    animate={{strokeDashoffset: 0}}
                    transition={{duration: 0.55, ease: "easeOut"}}
                />

                <motion.path
                    d="M24 36L33 45L48 30"
                    stroke="#22c55e"
                    strokeWidth={strokeWidth || "3"}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="50"
                    strokeDashoffset="50"
                    animate={{strokeDashoffset: 0}}
                    transition={{duration: 0.45, ease: "easeOut", delay: 0.25}}
                />
            </svg>
        </motion.div>
    );
};