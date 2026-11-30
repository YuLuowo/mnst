"use client";

import { ShimmerButton } from "@/components/magicui/shimmer-button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function QuickSearchForm() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/monsters?searched=1&q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/monsters");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-xl flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="輸入怪物名稱或圖鑑編號（例如：9592、多佛歐茲）..."
          aria-label="快速搜尋怪物"
          className="h-11 bg-white pl-10 text-sm shadow-xs"
        />
      </div>
      <ShimmerButton type="submit" className="h-11 px-6">
        <Search className="h-4 w-4" />
        搜尋圖鑑
      </ShimmerButton>
    </form>
  );
}
