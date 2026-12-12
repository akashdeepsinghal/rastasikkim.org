import { expect, type APIRequestContext } from "@playwright/test";

import { localEnv } from "./auth";

const mailpitUrl = localEnv().MAILPIT_URL ?? process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

type Message = {
  ID: string;
  Subject: string;
  Text: string;
  HTML: string;
  ReplyTo: { Address: string }[] | null;
};

/**
 * The newest email to `to` with this subject, from the local mail catcher. Pass
 * `containing` (any text in the message) to tell apart tests running in parallel.
 */
export async function latestEmailTo(
  request: APIRequestContext,
  to: string,
  subject: string,
  containing?: string,
): Promise<Message> {
  const query = encodeURIComponent(
    `to:"${to}" subject:"${subject}"${containing ? ` "${containing}"` : ""}`,
  );
  let found: Message | undefined;
  await expect
    .poll(
      async () => {
        const search = (await (
          await request.get(`${mailpitUrl}/api/v1/search?query=${query}`)
        ).json()) as {
          messages: { ID: string }[];
        };
        const id = search.messages[0]?.ID;
        if (!id) return false;
        found = (await (await request.get(`${mailpitUrl}/api/v1/message/${id}`)).json()) as Message;
        return true;
      },
      { message: `email "${subject}" to ${to}`, timeout: 15_000 },
    )
    .toBe(true);
  return found!;
}
