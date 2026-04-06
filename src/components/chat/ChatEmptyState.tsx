import { motion } from "framer-motion";
import {
  FileSearchOutlined,
  DiffOutlined,
  QuestionCircleOutlined,
  FileTextOutlined,
} from "@ant-design/icons";

interface Card {
  icon: React.ReactNode;
  title: string;
  prompt: string;
}

const CARDS: Card[] = [
  {
    icon: <FileTextOutlined />,
    title: "Summarize a document",
    prompt: "Summarize the key points of the attached document",
  },
  {
    icon: <FileSearchOutlined />,
    title: "Find specific info",
    prompt: "Find all mentions of",
  },
  {
    icon: <DiffOutlined />,
    title: "Compare documents",
    prompt: "Compare the main ideas between these documents",
  },
  {
    icon: <QuestionCircleOutlined />,
    title: "Ask a question",
    prompt: "What does the document say about",
  },
];

interface Props {
  onSelectPrompt: (prompt: string) => void;
}

export const ChatEmptyState = ({ onSelectPrompt }: Props) => {
  return (
    <div className="flex-1 flex flex-col items-center justify-center max-w-3xl mx-auto w-full px-4">
      {/* Heading */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="text-center mb-10"
      >
        <h2
          className="text-4xl sm:text-5xl font-bold mb-3 tracking-tight"
          style={{
            background:
              "linear-gradient(135deg, var(--color-primary), var(--color-accent))",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          What can I help you with?
        </h2>
        <p className="text-base sm:text-lg text-[var(--color-text)] opacity-50">
          Upload documents and ask anything about them.
        </p>
      </motion.div>

      {/* Suggestion cards */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.2 }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl"
      >
        {CARDS.map((card, i) => (
          <motion.button
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.28 + i * 0.07 }}
            whileHover={{ y: -3, transition: { duration: 0.15 } }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onSelectPrompt(card.prompt)}
            className="group bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[14px] px-[18px] py-4 cursor-pointer text-left flex items-center gap-3 transition-[border-color,box-shadow,background] duration-200 hover:border-[var(--color-primary)] hover:shadow-[0_4px_24px_rgba(var(--gradient-primary-rgb),0.14)] hover:bg-[rgba(var(--gradient-primary-rgb),0.04)]"
          >
            <span
              className="text-[20px] shrink-0 transition-transform duration-200 group-hover:scale-110"
              style={{ color: "var(--color-primary)" }}
            >
              {card.icon}
            </span>
            <div>
              <div className="font-semibold text-sm text-[var(--color-text)] mb-0.5">
                {card.title}
              </div>
              <div className="text-xs text-[var(--color-text)] opacity-[0.45]">
                {card.prompt}
              </div>
            </div>
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
};
