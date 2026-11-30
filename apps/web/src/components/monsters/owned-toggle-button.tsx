"use client";

import { Button } from "@/components/ui/button";
import { useOwnedMonsters } from "@/lib/local-store";
import { Bookmark, BookmarkCheck } from "lucide-react";

interface OwnedToggleButtonProps {
  monsterNumber: number;
  size?: "sm" | "default";
}

export function OwnedToggleButton({ monsterNumber, size = "sm" }: OwnedToggleButtonProps) {
  const { ownedSet, toggleOwned } = useOwnedMonsters();
  const isOwned = ownedSet.has(monsterNumber);

  return (
    <Button
      type="button"
      size={size}
      variant={isOwned ? "default" : "outline"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleOwned(monsterNumber);
      }}
    >
      {isOwned ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
      {isOwned ? "已加入 Box" : "加入 Box"}
    </Button>
  );
}
