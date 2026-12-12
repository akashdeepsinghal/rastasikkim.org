/**
 * Where to send someone after they sign in. Only same-site paths are allowed,
 * so a crafted ?next= cannot redirect to another site (open redirect).
 */
export function safeNextPath(value: unknown, fallback = "/apply/local"): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  try {
    const base = "https://rastasikkim.invalid";
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    if (url.pathname.startsWith("/auth/") || url.pathname === "/sign-in") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function signInPath(next: string): string {
  return `/sign-in?next=${encodeURIComponent(safeNextPath(next))}`;
}
