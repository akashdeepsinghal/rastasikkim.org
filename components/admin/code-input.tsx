"use client";

import { useState, type Ref } from "react";

import { CODE_LENGTH, codeDigits } from "@/lib/auth/admin-sign-in";
import { cn } from "@/lib/utils";

type CodeInputProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  ref?: Ref<HTMLInputElement>;
};

/**
 * One real input (so the browser can offer the code from the email, paste works,
 * and screen readers hear a single field), drawn as six boxes. The boxes are
 * decoration only.
 */
export function CodeInput({ id, value, onChange, invalid, describedBy, ref }: CodeInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative">
      <div aria-hidden className="grid grid-cols-6 gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          const active = focused && i === Math.min(value.length, CODE_LENGTH - 1);
          return (
            <div
              key={i}
              className={cn(
                "flex h-15 items-center justify-center rounded-button border bg-surface text-[26px] font-medium tabular-nums transition-colors duration-150",
                invalid
                  ? "border-2 border-error"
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
        onChange={(event) => onChange(codeDigits(event.target.value))}
        onPaste={(event) => {
          // Pasted codes often carry spaces or a dash; keep the digits.
          event.preventDefault();
          onChange(codeDigits(event.clipboardData.getData("text")));
        }}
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
