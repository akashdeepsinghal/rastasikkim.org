---
name: rasta-business-case
description: Turns a RASTA founder call (transcript, recording or meeting notes) plus the founder's application form into the standard RASTA business case summary, a dated PDF of about three pages, with a separate team-only notes file. Use this whenever someone on the RASTA team shares a screening call, business understanding call, mentor call or follow-up with a founder or startup and wants it written up, summarised, or turned into next steps, a business case, a founder brief or a PDF to send, even if they only paste a transcript with an application and do not name this skill. Also use it to update an earlier business case after another call.
---

# RASTA business case summary

Every founder gets the same document, so the team can compare businesses and a mentor can pick one up cold. The layout and checks live in a script. Your work is the judgement: what is true, what matters, and what must not be shared.

Each call produces three files:

- `<Business>-Business-Case-Summary-<call date>.pdf`: shared with the founder, mentor and team
- `<Business>-TEAM-ONLY-Notes-<call date>.md`: contradictions, confidences and doubts
- `case-<call date>.json`: the source for both, kept so the next call can build on it

## 1. Gather the inputs

**The call (required).** A pasted transcript or a file is fine. If the user only names the meeting, look for it in a connected recorder such as Wispr Flow or Fathom. You cannot listen to an audio file directly: use a transcription tool if the session has one, and otherwise ask for a transcript.

**The application form (required for a first call).** Pasted text, a file or an export. If it is missing, ask once. If the user wants to go ahead anyway, use the call alone and list what is missing under "Still to confirm".

**Startup context (when it exists).** An earlier `case-*.json` for the same business, or a startup profile from the RASTA web app. Use it as the starting point and fill in `changes` with what moved since last time.

**The call date.** It goes in the filename, so get it right. Take it from the user or the recorder. If you can only infer it, say so in your reply. Never use today's date just because it is handy.

Also read the business's own website if it has one. It settles the spelling of names, and often shows prices or claims that nobody mentioned on the call.

## 2. Work out what is true

Transcripts of calls in Hindi, Nepali and English are rough. Before writing anything:

- **Drop the noise.** Food, wifi, deliveries, phone calls, jokes, gossip and side conversations with other people go. Keep a casual remark only if it changes a business fact.
- **Fix who said what.** Speaker labels swap, especially in long stretches. Judge by content: advice about selling comes from RASTA even when it is labelled as the founder.
- **Repair names from evidence.** Prefer the application, then the website, then the transcript. If nothing settles a garbled name, put it in the team notes, not the PDF.
- **Compare the sources.** Check the number of clients, projects, partners, dates, prices and product status across the call, application and website. When they disagree, do not quietly pick one. Use the most cautious wording in the PDF and add a neutral question under "Still to confirm".
- **Keep plans apart from facts.** "We are building" is not "we have". Built, launched, used and paid for are four different things.
- **Never fill a gap with a guess.** Write "To confirm" or "Not discussed". A mentor will act on these numbers.

## 3. Decide what is shared and what is not

Assume the founder will read the PDF and may forward it. These go only in `team_notes`:

- anything the founder asked to keep private, and terms or details about their clients
- anything about other founders, other RASTA startups, former employers or named officials
- doubts about the founder's claims, such as website results that do not match the call
- advice from the call that should not appear under RASTA's name, for example a pitch that relies on an invented customer. Leave it out of the PDF, say why, and offer an honest version
- unclear passages in the recording that matter

Add every private name and telling detail to `withhold`. The script refuses to build if one appears in the shared part. It only matches exact words, so also reread the PDF for descriptions that would identify someone.

The founder's phone number and email never go in either file. The team has them in the application.

If the call mixes in another founder's meeting, use only the part about this business.

## 4. Write the case file

Read `references/case-format.md` for every field and a filled example, then write `case-<call date>.json`.

What separates a business case from meeting minutes:

- **Take a position.** `recommendation` says what to do first, with whom, and what to leave alone. Base it on the advice given on the call. If you would advise differently, tell the user in your reply rather than changing it silently.
- **Do one useful sum.** Usually it shows why the current model is hard, or what a goal is worth, for example how many projects it takes to earn ₹1 lakh. Use only figures from the sources and label it as an estimate.
- **Give every goal a starting point.** Use the founder's own targets from the application. If there is no number, write "number to agree".
- **Give every action one owner and a date.** Mark it `On the call` if it was said there, or `Suggested` if you added it. If no dates were set, propose some and say so in `actions_note`.
- **Offer support that fits.** Choose two to four of the seven desks and say what each would do for this business.

Write plainly for a founder reading on a phone, whose first language may not be English. Use short, specific sentences and explain any term a shopkeeper would not use. Do not use long dashes, praise or pitch language. Do not guess anyone's pronouns: use the name, or "they".

Do not promise funding, investment, credits, free services or selection. While the application is undecided, use `status_note` to say that the summary is not a selection decision. Take programme dates from `content/facts.ts` when you are in the website repository, and otherwise ask or leave them out.

## 5. Build and check

```bash
python3 <this skill's folder>/scripts/build.py <path to case-date.json>
```

In the website repository, save to `business-cases/<business-name>/`. Git ignores that folder because these files hold private business details, so never commit them or move them somewhere tracked. Anywhere else, ask where the team keeps founder files, or use the current output folder.

Fix every `ERROR`, and use your judgement on each `CHECK`. Then open the PDF and look at every page:

- Is each number in the sources, with the right unit and period?
- Would the founder be comfortable with every line, and would their client?
- Could a mentor who missed the call say what to do first?
- Is it three pages or fewer? If not, cut the weakest rows rather than shrinking the text.

## 6. Hand over

Give the user the PDF and the team notes, then tell them briefly:

- the recommendation, in a sentence
- any contradiction or sensitive point to settle before the PDF is sent
- anything you inferred, such as the call date, or left out on purpose

Do not send the PDF to the founder or anyone else unless the user asks you to.
