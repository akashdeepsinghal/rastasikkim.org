"use client";

import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";

import { editAnswers } from "@/app/(admin)/admin/edit-actions";
import { Button } from "@/components/ui/button";
import { fieldKey } from "@/lib/admin/answer-edits";
import type { EditMark, EditSpec } from "@/lib/admin/application-view";
import { countWords } from "@/lib/forms/engine";
import { cn } from "@/lib/utils";

/*
 * Leads correct a sent application's answers on its page, two ways:
 *   - one field: hover it (or tab to it) and press the pencil; Save or Cancel under it;
 *   - every field: "Edit answers" turns them all into inputs, saved together from
 *     the bar at the bottom.
 * Reviewers see the same rows without pencils, and every changed field says so,
 * with the founder's answer as sent.
 */

type Draft = { value: unknown; initial: unknown };
type Failure = { scope: string; message: string };

type Editor = {
  canEdit: boolean;
  all: boolean;
  isOpen: (key: string) => boolean;
  valueOf: (key: string, initial: unknown) => unknown;
  setValue: (key: string, value: unknown, initial: unknown) => void;
  errorOf: (key: string) => string | undefined;
  failure: Failure | null;
  saving: ReadonlySet<string>;
  dirty: number;
  openField: (key: string) => void;
  closeField: (key: string) => void;
  startAll: () => void;
  cancelAll: () => void;
  save: (scope: string) => void;
};

const EditorContext = createContext<Editor | null>(null);
const useEditor = () => useContext(EditorContext);

const ALL = "all";

function splitKey(key: string): { step: string; field: string } {
  const at = key.indexOf(".");
  return { step: key.slice(0, at), field: key.slice(at + 1) };
}

/** Loose "has it changed" for the bar's count; the server decides for real. */
function sameValue(a: unknown, b: unknown): boolean {
  const norm = (v: unknown) =>
    Array.isArray(v)
      ? [...v].map(String).sort().join("\u0000")
      : typeof v === "string"
        ? v.trim()
        : "";
  return norm(a) === norm(b);
}

/** Focuses an element about to appear: React may take more than one frame to add it. */
function focusSoon(selector: string, frames = 30) {
  requestAnimationFrame(() => {
    const element = document.querySelector<HTMLElement>(selector);
    if (element) element.focus();
    else if (frames > 1) focusSoon(selector, frames - 1);
  });
}

export function AnswerEditor({
  applicationId,
  answersUpdatedAt,
  canEdit,
  children,
}: {
  applicationId: string;
  answersUpdatedAt: string;
  canEdit: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<Failure | null>(null);
  const [saving, setSaving] = useState<ReadonlySet<string>>(new Set());
  const [status, setStatus] = useState("");
  const [, startTransition] = useTransition();

  // The version the next save starts from: the page's, or the one our last save made.
  const expected = useRef(answersUpdatedAt);
  // Saved, waiting for the page to show the new answers before closing the editors.
  const waiting = useRef<{ scope: string; keys: string[]; from: string } | null>(null);

  const dirtyKeys = useMemo(
    () => Object.keys(drafts).filter((k) => !sameValue(drafts[k]!.value, drafts[k]!.initial)),
    [drafts],
  );

  const finish = useCallback((scope: string, keys: readonly string[]) => {
    const done = (record: Record<string, unknown>) =>
      Object.fromEntries(Object.entries(record).filter(([k]) => !keys.includes(k)));
    setDrafts((d) => done(d) as Record<string, Draft>);
    setErrors((e) => done(e) as Record<string, string>);
    setSaving(new Set());
    setFailure(null);
    if (scope === ALL) {
      setAll(false);
      setOpen(new Set());
      focusSoon("#edit-all-answers");
    } else {
      setOpen((o) => new Set([...o].filter((k) => k !== scope)));
      focusSoon(`[data-edit-button="${scope}"]`);
    }
  }, []);

  useEffect(() => {
    expected.current = answersUpdatedAt;
    const w = waiting.current;
    if (w && w.from !== answersUpdatedAt) {
      waiting.current = null;
      finish(w.scope, w.keys);
    }
  }, [answersUpdatedAt, finish]);

  // Unsaved changes: ask before the tab closes or reloads.
  useEffect(() => {
    if (dirtyKeys.length === 0) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyKeys.length]);

  const save = useCallback(
    (scope: string) => {
      const keys = scope === ALL ? dirtyKeys : [scope];
      const changes = keys
        .filter((k) => k in drafts)
        .map((k) => ({ ...splitKey(k), value: drafts[k]!.value }));
      if (changes.length === 0) {
        finish(scope, keys);
        return;
      }
      setSaving(new Set(keys));
      setFailure(null);
      setStatus("Saving");
      startTransition(async () => {
        const result = await editAnswers({
          applicationId,
          expected: expected.current,
          changes,
        });
        if (!result.ok) {
          setSaving(new Set());
          setStatus("");
          setErrors((e) => ({
            ...Object.fromEntries(Object.entries(e).filter(([k]) => !keys.includes(k))),
            ...result.errors,
          }));
          // A field's own problem shows under it; anything else, by the Save button.
          const own = scope !== ALL && result.errors?.[scope];
          setFailure(own ? null : { scope, message: result.message });
          return;
        }
        setStatus(result.changed === 0 ? "Nothing changed" : "Saved");
        if (result.changed === 0) {
          finish(scope, keys);
          return;
        }
        expected.current = result.updatedAt;
        const wait = { scope, keys, from: answersUpdatedAt };
        waiting.current = wait;
        router.refresh();
        // Saved either way: if the page is slow to reload, close the editors anyway.
        setTimeout(() => {
          if (waiting.current !== wait) return;
          waiting.current = null;
          finish(scope, keys);
        }, 8000);
      });
    },
    [applicationId, answersUpdatedAt, dirtyKeys, drafts, finish, router],
  );

  const editor: Editor = {
    canEdit,
    all,
    isOpen: (key) => open.has(key),
    valueOf: (key, initial) => (key in drafts ? drafts[key]!.value : initial),
    setValue: (key, value, initial) =>
      setDrafts((d) => ({ ...d, [key]: { value, initial: d[key]?.initial ?? initial } })),
    errorOf: (key) => errors[key],
    failure,
    saving,
    dirty: dirtyKeys.length,
    openField: (key) => {
      setOpen((o) => new Set(o).add(key));
      setStatus("");
    },
    closeField: (key) => finish(key, [key]),
    startAll: () => {
      setAll(true);
      setFailure(null);
      setStatus("");
      focusSoon("[data-answer-editor] :is(input, textarea, select)");
    },
    cancelAll: () => {
      setDrafts({});
      setErrors({});
      setFailure(null);
      setAll(false);
      setOpen(new Set());
      focusSoon("#edit-all-answers");
    },
    save,
  };

  return (
    <EditorContext.Provider value={editor}>
      {children}
      <p aria-live="polite" className="sr-only">
        {status}
      </p>
    </EditorContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Edit everything: the header button and the bar at the bottom
// ---------------------------------------------------------------------------

export function EditAllButton() {
  const editor = useEditor();
  if (!editor?.canEdit) return null;
  if (editor.all) {
    return (
      <p className="max-w-[680px] rounded-lg border border-line bg-cream px-4 py-3">
        <strong className="font-semibold">Editing answers.</strong> Each answer you change keeps the
        founder&rsquo;s answer as sent, and the team sees what changed.
      </p>
    );
  }
  return (
    <Button
      id="edit-all-answers"
      variant="outline"
      size="sm"
      className="self-start"
      onClick={editor.startAll}
    >
      <Pencil aria-hidden />
      Edit answers
    </Button>
  );
}

export function EditBar() {
  const editor = useEditor();
  if (!editor?.all) return null;
  const pending = editor.saving.size > 0;
  const failure = editor.failure?.scope === ALL ? editor.failure.message : null;
  return (
    <>
      {/* Room for the bar, so it never covers the last answer. */}
      <div aria-hidden className="h-24" />
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-4 gap-y-2 px-[clamp(16px,3vw,40px)] py-3">
          <p className="text-ink-soft tabular-nums">
            {editor.dirty === 0
              ? "No changes yet"
              : `${editor.dirty} ${editor.dirty === 1 ? "answer" : "answers"} changed`}
          </p>
          {failure ? (
            <p role="alert" className="font-medium text-error">
              {failure}
            </p>
          ) : null}
          <div className="ml-auto flex gap-2">
            <Button variant="ghost" onClick={editor.cancelAll} disabled={pending}>
              Cancel
            </Button>
            <Button onClick={() => editor.save(ALL)} disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// One field: its label, its answer (server-rendered), a pencil, or its editor
// ---------------------------------------------------------------------------

export function FieldRow({
  step,
  name,
  label,
  layout,
  edit,
  edited,
  children,
}: {
  step: string;
  name: string;
  label: string;
  /** "row": label beside the answer. "long": label above a long answer. */
  layout: "row" | "long";
  edit: EditSpec | null;
  edited: EditMark | null;
  /** The answer as shown when not editing. */
  children: ReactNode;
}) {
  const editor = useEditor();
  const key = fieldKey(step, name);
  const labelId = `answer-${step}-${name}`;
  const canEdit = Boolean(editor?.canEdit && edit);
  const editing = canEdit && Boolean(editor?.all || editor?.isOpen(key));

  const pencil =
    canEdit && !editing ? (
      <button
        type="button"
        data-edit-button={key}
        aria-label={`Edit ${label}`}
        title="Edit"
        onClick={() => editor?.openField(key)}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-button text-ink-soft opacity-0 transition-opacity duration-150 group-focus-within/field:opacity-100 group-hover/field:opacity-100 hover:bg-cream hover:text-ink focus-visible:opacity-100 sm:size-8 pointer-coarse:opacity-100"
      >
        <Pencil aria-hidden className="size-4" />
      </button>
    ) : null;

  const answer =
    editing && edit ? (
      <FieldEditor fieldKey={key} spec={edit} labelId={labelId} label={label} />
    ) : (
      <div className="flex min-w-0 flex-col items-start gap-2">
        {children}
        {edited ? <EditedNote mark={edited} /> : null}
      </div>
    );

  if (layout === "long") {
    return (
      <div className="group/field flex flex-col gap-2">
        <div className="flex items-center gap-1">
          <h3 id={labelId} className="font-sans font-semibold text-teal">
            {label}
          </h3>
          {pencil}
        </div>
        {answer}
      </div>
    );
  }
  return (
    <div className="group/field contents">
      <dt id={labelId} className="text-small text-ink-soft sm:pt-0.5">
        {label}
      </dt>
      <dd className="min-w-0">
        {editing ? (
          answer
        ) : (
          <div className="flex items-start gap-1">
            {answer}
            <span className="-my-1.5 sm:-my-1">{pencil}</span>
          </div>
        )}
      </dd>
    </div>
  );
}

/** "Edited by the team": open it to see who changed it, when, and what was sent. */
function EditedNote({ mark }: { mark: EditMark }) {
  return (
    <details className="group/edited max-w-[720px] text-small">
      <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1.5 rounded-full bg-cream px-3 font-medium text-ink-soft hover:text-ink [&::-webkit-details-marker]:hidden">
        Edited by the team
        <svg
          aria-hidden
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="transition-transform duration-150 group-open/edited:rotate-180"
        >
          <path d="m3 4.5 3 3 3-3" />
        </svg>
      </summary>
      <div className="mt-2 flex flex-col gap-1 rounded-lg border border-line bg-surface px-3 py-2.5">
        <p>
          Changed by {mark.by}, {mark.at}.
        </p>
        <p className="text-ink-soft">The founder sent:</p>
        <p className="font-medium break-words whitespace-pre-line">
          {mark.sentAs ?? <span className="font-normal text-ink-soft">Not given</span>}
        </p>
      </div>
    </details>
  );
}

// ---------------------------------------------------------------------------
// Inputs, one kind per field kind
// ---------------------------------------------------------------------------

const inputClass =
  "w-full max-w-[560px] rounded-button border border-ink-soft bg-surface px-3 text-[16px] focus-visible:border-teal aria-invalid:border-error";

function FieldEditor({
  fieldKey: key,
  spec,
  labelId,
  label,
}: {
  fieldKey: string;
  spec: EditSpec;
  labelId: string;
  label: string;
}) {
  const editor = useEditor()!;
  const container = useRef<HTMLDivElement>(null);
  const single = !editor.all;
  const value = editor.valueOf(key, spec.value);
  const error = editor.errorOf(key);
  const failure = single && editor.failure?.scope === key ? editor.failure.message : null;
  const pending = editor.saving.has(key);
  const errorId = `${labelId}-error`;
  const set = (next: unknown) => editor.setValue(key, next, spec.value);

  // One field opened with its pencil: put the cursor in it.
  useEffect(() => {
    if (!single) return;
    const el =
      container.current?.querySelector<HTMLElement>("input:checked") ??
      container.current?.querySelector<HTMLElement>("input, textarea, select");
    el?.focus();
    // Only when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const keys = (event: React.KeyboardEvent) => {
    if (!single) return;
    if (event.key === "Escape") {
      event.preventDefault();
      editor.closeField(key);
    } else if (
      event.key === "Enter" &&
      (event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey)
    ) {
      event.preventDefault();
      editor.save(key);
    }
  };

  const labelled = {
    "aria-labelledby": labelId,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
  } as const;
  const common = { ...labelled, disabled: pending };

  let input: ReactNode;
  switch (spec.kind) {
    case "longText": {
      const text = typeof value === "string" ? value : "";
      const words = countWords(text);
      input = (
        <>
          <textarea
            {...common}
            value={text}
            rows={Math.min(14, Math.max(5, Math.ceil(text.length / 70) + 1))}
            onChange={(e) => set(e.target.value)}
            className={cn(inputClass, "max-w-[720px] py-2.5 leading-[1.6]")}
          />
          <p className="text-small text-ink-soft">
            {words === 1 ? "1 word" : `${words} words`}
            {spec.words ? ` · about ${spec.words} is plenty` : ""}
          </p>
        </>
      );
      break;
    }
    case "radio":
      input = (
        <div role="radiogroup" {...labelled} className="flex flex-col">
          {(spec.options ?? []).map((o) => (
            <label key={o.value} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="radio"
                name={key}
                value={o.value}
                checked={value === o.value}
                onChange={() => set(o.value)}
                disabled={pending}
                className="size-5 accent-wine"
              />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      );
      break;
    case "multi": {
      const ticked = Array.isArray(value) ? (value as string[]) : [];
      input = (
        <div role="group" {...labelled} className="flex flex-col">
          {(spec.options ?? []).map((o) => (
            <label key={o.value} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                value={o.value}
                checked={ticked.includes(o.value)}
                onChange={(e) =>
                  set(e.target.checked ? [...ticked, o.value] : ticked.filter((v) => v !== o.value))
                }
                disabled={pending}
                className="size-5 accent-wine"
              />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      );
      break;
    }
    case "select":
    case "country":
    case "cohort":
      input = (
        <select
          {...common}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => set(e.target.value)}
          className={cn(inputClass, "select-chevron h-11")}
        >
          <option value="">{spec.optional ? "Not given" : "Choose one"}</option>
          {(spec.options ?? []).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    default: {
      const type =
        spec.kind === "email"
          ? "email"
          : spec.kind === "tel"
            ? "tel"
            : spec.kind === "url"
              ? "url"
              : "text";
      input = (
        <div className="flex w-full max-w-[560px] items-center gap-2">
          <input
            {...common}
            type={type}
            inputMode={spec.kind === "number" ? "numeric" : undefined}
            value={typeof value === "string" ? value : value == null ? "" : String(value)}
            placeholder={spec.placeholder}
            maxLength={spec.maxLength}
            autoComplete="off"
            onChange={(e) => set(e.target.value)}
            className={cn(inputClass, "h-11")}
          />
          {spec.unit ? <span className="text-ink-soft">{spec.unit}</span> : null}
        </div>
      );
    }
  }

  return (
    <div
      ref={container}
      data-answer-editor
      onKeyDown={keys}
      className="flex w-full flex-col items-start gap-2"
    >
      {input}
      {error ? (
        <p id={errorId} className="font-medium text-error">
          {error}
        </p>
      ) : null}
      {single ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => editor.save(key)} disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => editor.closeField(key)}
              disabled={pending}
              aria-label={`Cancel editing ${label}`}
            >
              Cancel
            </Button>
          </div>
          {failure ? (
            <p role="alert" className="font-medium text-error">
              {failure}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
