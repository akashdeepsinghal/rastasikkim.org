"use client";

import { useState, type Ref } from "react";

import { CODE_LENGTH, codeDigits, isCompleteCode } from "@/lib/auth/admin-sign-in";
import { submitOnEnter } from "@/lib/submit-on-enter";
import { cn } from "@/lib/utils";

type CodeInputProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** Called when a paste, autofill or the last typed digit completes the code. */
  onComplete?: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  /** "admin" draws on the admin surface; "site" on the public paper background. */
  tone?: "admin" | "site";
  ref?: Ref<HTMLInputElement>;
};

/**
 * One real input (so the browser can offer the code from the email, paste works,
 * and screen readers hear a single field), drawn as six boxes. The boxes are
 * decoration only.
 */
export function CodeInput({
  id,
  value,
  onChange,
  onComplete,
  invalid,
  describedBy,
  tone = "admin",
  ref,
}: CodeInputProps) {
  const [focused, setFocused] = useState(false);
  const update = (next: string) => {
    onChange(next);
    if (next !== value && isCompleteCode(next)) onComplete?.(next);
  };
  return (
    <div className="relative">
      <div aria-hidden className="grid grid-cols-6 gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          const active = focused && i === Math.min(value.length, CODE_LENGTH - 1);
          return (
            <div
              key={i}
              className={cn(
                "flex h-15 items-center justify-center rounded-button border text-[26px] font-medium tabular-nums transition-colors duration-150",
                tone === "admin" ? "bg-surface" : "bg-paper",
                invalid
                  ? cn("border-2", tone === "admin" ? "border-error" : "border-wine")
                  : active
                    ? "border-2 border-teal"
                    : "border-ink-soft",
              )}
            >
              {value[i] ?? ""}
            </div>
          );
        })}
      </div>
      <input
        ref={ref}
        id={id}
        name="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={CODE_LENGTH}
        value={value}
        onChange={(event) => update(codeDigits(event.target.value))}
        onPaste={(event) => {
          // Pasted codes often carry spaces or a dash; keep the digits.
          event.preventDefault();
          update(codeDigits(event.clipboardData.getData("text")));
        }}
        onKeyDown={submitOnEnter}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        spellCheck={false}
        className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </div>
  );
}
