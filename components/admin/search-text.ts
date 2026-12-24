"use client";

import { useSyncExternalStore } from "react";

/*
 * The applications search text, shared by the box in the top bar and the one above the
 * list. It lives after the # in the URL, so it never reaches the server or its logs.
 */

/** What was typed since the list opened; until then the text comes from the URL. */
let typed: string | null = null;
/** A search sent from another admin page, which the list should start fresh for. */
let fresh = false;
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("hashchange", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("hashchange", onChange);
  };
}

const read = () => typed ?? new URLSearchParams(window.location.hash.slice(1)).get("q") ?? "";

export const searchHash = (q: string) => (q ? `#q=${encodeURIComponent(q)}` : "");

export function useSearchText(): string {
  return useSyncExternalStore(subscribe, read, () => "");
}

export function setSearchText(q: string) {
  typed = q;
  const { pathname, search } = window.location;
  window.history.replaceState(null, "", `${pathname}${search}${searchHash(q)}`);
  listeners.forEach((notify) => notify());
}

export function startFreshSearch() {
  typed = null;
  fresh = true;
}

/**
 * For the list, while it is on screen: calls back when it was opened by a search from
 * another page. When it goes away, the next visit starts from its own URL.
 */
export function openSearchList(onFreshSearch: () => void) {
  if (fresh) onFreshSearch();
  fresh = false;
  return () => {
    typed = null;
  };
}
