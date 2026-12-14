"use client";

import { ThumbsUp } from "lucide-react";
import { useState } from "react";

export function HelpfulButton({ count, author }: { count: number; author: string }) {
  const [voted, setVoted] = useState(false);

  return (
    <button
      type="button"
      aria-pressed={voted}
      aria-label={`Mark ${author}'s review as helpful, ${count + (voted ? 1 : 0)} found it helpful`}
      onClick={() => setVoted((v) => !v)}
      className="flex shrink-0 items-center gap-2 text-[15px] font-semibold transition-colors hover:text-rust"
    >
      <ThumbsUp
        size={18}
        strokeWidth={1.35}
        className={voted ? "fill-rust text-rust" : "text-rust"}
      />
      {count + (voted ? 1 : 0)}
    </button>
  );
}
