import { existsSync, readFileSync } from "node:fs";

import { expect, type APIRequestContext, type Page } from "@playwright/test";

function readEnvFile(path: string): Record<string, string> {
  if (!existsSync(path)) return {};
  const entries = readFileSync(path, "utf8")
    .split("\n")
    .map((line) => line.match(/^([A-Z0-9_]+)=(.*)$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map((m) => [m[1]!, m[2]!] as const);
  return Object.fromEntries(entries);
}

/**
 * The app's settings as Next.js sees them: .env, then .env.local on top (written by
 * `pnpm db:env`), then the process environment on top of both.
 */
export function localEnv(): Record<string, string> {
  const files = { ...readEnvFile(".env"), ...readEnvFile(".env.local") };
  const fromProcess = Object.fromEntries(
    Object.keys(files)
      .concat(["NEXT_PUBLIC_SUPABASE_URL", "MAILPIT_URL", "RESEND_API_KEY"])
      .filter((key) => process.env[key] !== undefined)
      .map((key) => [key, process.env[key]!]),
  );
  return { ...files, ...fromProcess };
}

const env = localEnv();
const supabaseIsLocal = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/.test(
  env.NEXT_PUBLIC_SUPABASE_URL ?? "",
);
const sendsRealEmail = Boolean(env.RESEND_API_KEY);

/**
 * Auth tests need the local Supabase stack (pnpm db:start, pnpm db:env). They create
 * users and applications and read mail from the local catcher, so they skip when the
 * app points at a hosted project (never test against the live database) or when
 * RESEND_API_KEY is set (the app would send real email, including to the team inbox).
 */
export const supabaseReady = supabaseIsLocal && !sendsRealEmail;
export const supabaseSkipReason = !supabaseIsLocal
  ? "needs the local Supabase stack: pnpm db:start && pnpm db:env"
  : "RESEND_API_KEY is set, so the app would send real email: unset it for e2e runs";
const mailpitUrl = env.MAILPIT_URL ?? "http://127.0.0.1:54324";

export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@rasta.test`;
}

type MailpitSearch = { messages: { ID: string }[] };
type MailpitMessage = { HTML: string; Subject: string };

/** Waits for the newest sign-in email to `email` in the local mail catcher and returns its HTML. */
async function latestSignInEmail(
  request: APIRequestContext,
  email: string,
  pick: (html: string) => string | undefined,
  what: string,
): Promise<string> {
  const query = encodeURIComponent(`to:"${email}"`);
  let found: string | undefined;
  await expect
    .poll(
      async () => {
        const search = (await (
          await request.get(`${mailpitUrl}/api/v1/search?query=${query}`)
        ).json()) as MailpitSearch;
        const id = search.messages[0]?.ID;
        if (!id) return undefined;
        const message = (await (
          await request.get(`${mailpitUrl}/api/v1/message/${id}`)
        ).json()) as MailpitMessage;
        found = pick(message.HTML);
        return found;
      },
      { message: `${what} for ${email}`, timeout: 15_000 },
    )
    .toBeTruthy();
  return found!;
}

/** The sign-in button's link from the newest sign-in email to `email`. */
export function signInLinkFor(request: APIRequestContext, email: string): Promise<string> {
  return latestSignInEmail(
    request,
    email,
    (html) => html.match(/href="([^"]*token_hash=[^"]*)"/)?.[1]?.replace(/&amp;/g, "&"),
    "sign-in link",
  );
}

/** The 6-digit code from the newest sign-in email to `email`. */
export function signInCodeFor(request: APIRequestContext, email: string): Promise<string> {
  return latestSignInEmail(
    request,
    email,
    (html) => html.match(/data-code[^>]*>\s*(\d{6})\s*</)?.[1],
    "sign-in code",
  );
}

/** Signs in with the emailed 6-digit code and lands on `next`. */
export async function signIn(page: Page, email: string, next = "/apply"): Promise<void> {
  await page.goto(`/sign-in?next=${encodeURIComponent(next)}`);
  await page.getByRole("textbox", { name: "Email address" }).fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  const code = await signInCodeFor(page.request, email);
  await page.getByRole("textbox", { name: "6-digit code" }).fill(code);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${next.replace(/[/?]/g, "\\$&")}$`));
}
