"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import {
  searchHash,
  setSearchText,
  startFreshSearch,
  useSearchText,
} from "@/components/admin/search-text";

/**
 * Search in the top bar. On the applications list it filters as you type, together with
 * the box above the list. On other admin pages, Enter opens the list with the results.
 */
export function TopSearch({ programme }: { programme: "local" | "residency" }) {
  const router = useRouter();
  const onList = usePathname() === "/admin";
  const listText = useSearchText();
  const [text, setText] = useState("");

  return (
    <form
      role="search"
      className="min-w-0 flex-1 max-[760px]:order-last max-[760px]:basis-full min-[761px]:max-w-[440px]"
      onSubmit={(e) => {
        e.preventDefault();
        const q = text.trim();
        if (onList || !q) return;
        startFreshSearch();
        setText("");
        const query = programme === "residency" ? "programme=residency&tab=all" : "tab=all";
        router.push(`/admin?${query}${searchHash(q)}`);
      }}
    >
      <input
        type="search"
        enterKeyHint="search"
        aria-label="Search all applications"
        // The residency form does not ask for a phone number.
        placeholder={
          programme === "local"
            ? "Search business, founder, place or phone"
            : "Search business, founder or place"
        }
        value={onList ? listText : text}
        onChange={(e) => (onList ? setSearchText : setText)(e.target.value)}
        className="h-11 w-full rounded-button border border-ink-soft bg-surface px-3 text-app text-ink focus-visible:border-teal"
      />
    </form>
  );
}
