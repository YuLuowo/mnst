"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

interface MonsterAvatarProps {
  src: string | null;
  alt: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-12 w-12",
  md: "h-16 w-16",
  lg: "h-24 w-24",
};

export function MonsterAvatar({ src, alt, size = "md", className }: MonsterAvatarProps) {
  const [failed, setFailed] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset error state when src changes
  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100",
        SIZE_CLASSES[size],
        className,
      )}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-mono text-xs text-zinc-400">
          N/A
        </div>
      )}
    </div>
  );
}
