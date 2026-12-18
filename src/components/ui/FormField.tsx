import type { ReactNode } from 'react';
import { FieldError } from './Alert';

/**
 * One labelled field in the new design: a small label, an optional «(valgfritt)» mark and hint
 * on the same line, the field, then its error and anything after it (a counter, a tip). Label
 * and field are siblings wired by `htmlFor`, so the error text never folds into the label.
 * Inherits the ink of the surface it sits on, so it reads on the cream sheets and on navy
 * dialogs alike. `gap-2`, because a focused field's offset shadow reaches 4px below it.
 */
export function FormField({
  id,
  label,
  optional,
  hint,
  error,
  input,
  after,
}: {
  /** The field's id; the hint and error ids are derived from it. */
  id: string;
  label: string;
  /** The mark after the label, «(valgfritt)» or «(optional)». */
  optional?: string;
  hint?: string;
  error?: string;
  input: ReactNode;
  after?: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-body text-sm">
          {label}
          {optional && <span className="opacity-75"> {optional}</span>}
        </label>
        {hint && (
          <span id={`${id}-hint`} className="font-body text-right text-xs opacity-80">
            {hint}
          </span>
        )}
      </div>
      {input}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      {after}
    </div>
  );
}

FormField.displayName = 'FormField';
