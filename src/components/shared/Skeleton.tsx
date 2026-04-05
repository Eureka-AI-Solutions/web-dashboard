import React from "react";

// Primitives

const Line: React.FC<{
  width?: string | number;
  height?: number;
  className?: string;
}> = ({ width = "100%", height = 12, className = "" }) => (
  <div
    className={`skeleton-shimmer ${className}`}
    style={{ width, height, borderRadius: 4, flexShrink: 0 }}
  />
);

const Circle: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <div
    className="skeleton-shimmer shrink-0"
    style={{ width: size, height: size, borderRadius: "50%" }}
  />
);

const Rect: React.FC<{
  width?: string | number;
  height?: number | string;
  radius?: number;
  className?: string;
}> = ({ width = "100%", height = 36, radius = 8, className = "" }) => (
  <div
    className={`skeleton-shimmer ${className}`}
    style={{ width, height, borderRadius: radius }}
  />
);

// Chat history item

const ChatItem: React.FC = () => (
  <div className="flex flex-col gap-[7px] px-3 py-[10px]">
    <Line width="72%" height={12} />
    <Line width="38%" height={10} />
  </div>
);

// Documents desktop table row

const DocumentRow: React.FC = () => (
  <div
    className="grid items-center border-b border-[var(--color-border)] px-5 py-[14px]"
    style={{ gridTemplateColumns: "1fr 180px 140px 140px 100px" }}
  >
    {/* Name */}
    <div className="flex items-center gap-3">
      <Rect width={36} height={36} radius={8} />
      <Line width="58%" height={13} />
    </div>
    {/* Type */}
    <Line width={48} height={13} />
    {/* Status */}
    <Rect width={64} height={22} radius={6} />
    {/* Date */}
    <Line width={72} height={13} />
    {/* Actions */}
    <div className="flex justify-end gap-1.5">
      {[0, 1, 2].map((i) => (
        <Rect key={i} width={30} height={24} radius={4} />
      ))}
    </div>
  </div>
);

// Documents mobile card

const DocumentCard: React.FC = () => (
  <div className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] p-4">
    <div className="flex items-start gap-3 mb-3">
      <Rect width={40} height={40} radius={10} />
      <div className="flex-1 flex flex-col gap-2 pt-0.5">
        <Line width="70%" height={13} />
        <Line width="40%" height={10} />
      </div>
    </div>
    <div className="flex items-center justify-between">
      <Rect width={60} height={22} radius={6} />
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <Rect key={i} width={28} height={28} radius={6} />
        ))}
      </div>
    </div>
  </div>
);

// Chat message bubble

const Message: React.FC<{ isUser?: boolean }> = ({ isUser = false }) => (
  <div
    className={`flex items-end gap-2.5 ${isUser ? "flex-row-reverse" : "flex-row"}`}
  >
    <Circle size={30} />
    <div
      className={`flex flex-col gap-2 ${isUser ? "items-end" : "items-start"}`}
      style={{ maxWidth: "60%" }}
    >
      <Rect width="100%" height={72} radius={14} className="min-w-[180px]" />
    </div>
  </div>
);

// Document preview panel

const Preview: React.FC = () => (
  <div className="flex flex-col h-full p-4 gap-4">
    {/* Simulated page content */}
    <Rect width="100%" height="40%" radius={8} />
    <div className="flex flex-col gap-2.5">
      <Line width="95%" />
      <Line width="88%" />
      <Line width="76%" />
      <Line width="60%" />
    </div>
    <div className="flex flex-col gap-2.5">
      <Line width="90%" />
      <Line width="82%" />
      <Line width="70%" />
    </div>
  </div>
);

// Document selector (popover list item)

const DocumentSelector: React.FC = () => (
  <div className="flex items-center gap-2 px-[10px] py-[9px]">
    <Rect width={16} height={16} radius={3} />
    <Rect width={16} height={16} radius={4} />
    <div className="flex-1 flex flex-col gap-1.5">
      <Line width="68%" height={11} />
      <Line width="28%" height={9} />
    </div>
  </div>
);

// Namespace export

const Skeleton = {
  Line,
  Circle,
  Rect,
  ChatItem,
  DocumentRow,
  DocumentCard,
  Message,
  Preview,
  DocumentSelector,
};

export default Skeleton;
