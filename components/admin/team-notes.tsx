"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";

import { addNote, deleteNote } from "@/app/(admin)/admin/note-actions";
import { Button } from "@/components/ui/button";
import type { NoteView } from "@/lib/admin/notes";
import { NOTE_MAX } from "@/lib/admin/review";

/** Notes shown before "Show all", so a long history does not push the answers away. */
const SHOWN = 3;

const textButton = "min-h-11 font-medium text-teal underline-offset-4 hover:underline";

/** What the team knows about this application: anyone on the team adds notes, and reads them all. */
export function TeamNotes({
  applicationId,
  notes,
  draft,
}: {
  applicationId: string;
  notes: NoteView[];
  /** The founder has not sent it yet, so only leads can open it. */
  draft: boolean;
}) {
  const router = useRouter();
  const ids = { note: useId(), hint: useId() };
  const input = useRef<HTMLTextAreaElement>(null);
  const [body, setBody] = useState("");
  const [all, setAll] = useState(false);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const shown = all ? notes : notes.slice(0, SHOWN);

  const add = () =>
    startTransition(async () => {
      setFailure(null);
      setMessage("");
      const result = await addNote({ applicationId, body });
      if (!result.ok) {
        setFailure(result.message);
        return;
      }
      setBody("");
      setMessage("Note added.");
      input.current?.focus();
      router.refresh();
    });

  const remove = (id: string) =>
    startTransition(async () => {
      setFailure(null);
      setMessage("");
      const result = await deleteNote(id);
      if (!result.ok) {
        setFailure(result.message);
        return;
      }
      setMessage("Note deleted.");
      input.current?.focus();
      router.refresh();
    });

  return (
    <section
      aria-labelledby="team-notes"
      className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:p-6"
    >
      <h2 id="team-notes" className="font-sans text-[18px] font-semibold">
        Team notes
        {notes.length > 0 ? (
          <span className="font-normal text-ink-soft tabular-nums"> ({notes.length})</span>
        ) : null}
      </h2>

      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label htmlFor={ids.note} className="sr-only">
          Add a note
        </label>
        <textarea
          ref={input}
          id={ids.note}
          aria-describedby={ids.hint}
          rows={2}
          maxLength={NOTE_MAX}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="A call, a visit, or anything that helps the team"
          className="rounded-button border border-ink-soft bg-paper px-3 py-2.5 text-[16px] focus-visible:border-teal"
        />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p id={ids.hint} className="text-small text-ink-soft">
            {draft
              ? "Only leads can read this until the application is sent, then the whole team."
              : "Everyone on the team can read this. The founder can’t."}
          </p>
          <Button type="submit" variant="outline" size="sm" disabled={!body.trim() || pending}>
            Add note
          </Button>
        </div>
      </form>

      <p role="status" className="sr-only">
        {message}
      </p>
      {failure ? (
        <p role="alert" className="font-medium text-error">
          {failure}
        </p>
      ) : null}

      {shown.length > 0 ? (
        <ul className="flex flex-col">
          {shown.map((note) => (
            <Note key={note.id} note={note} pending={pending} onDelete={() => remove(note.id)} />
          ))}
        </ul>
      ) : null}
      {notes.length > SHOWN ? (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll((a) => !a)}
          className={`${textButton} self-start`}
        >
          {all ? "Show fewer" : `Show all ${notes.length} notes`}
        </button>
      ) : null}
    </section>
  );
}

function Note({
  note,
  pending,
  onDelete,
}: {
  note: NoteView;
  pending: boolean;
  onDelete: () => void;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <li className="flex flex-col gap-1 border-t border-line py-3 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-3">
        <strong className="font-semibold">{note.author}</strong>
        <span className="text-small text-ink-soft tabular-nums">{note.at}</span>
        {note.mine && !asking ? (
          <button
            type="button"
            onClick={() => setAsking(true)}
            className={`${textButton} ml-auto text-small`}
          >
            Delete<span className="sr-only"> your note from {note.at}</span>
          </button>
        ) : null}
      </div>
      <p className="break-words whitespace-pre-line">{note.body}</p>
      {asking ? (
        <div className="flex flex-wrap items-center gap-x-4">
          <span className="text-ink-soft">Delete this note for good?</span>
          <button
            type="button"
            autoFocus
            disabled={pending}
            onClick={onDelete}
            className={`${textButton} text-error`}
          >
            Delete note
          </button>
          <button type="button" onClick={() => setAsking(false)} className={textButton}>
            Keep it
          </button>
        </div>
      ) : null}
    </li>
  );
}
