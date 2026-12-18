import * as React from 'react';

export type ChoiceChipOption<T extends string> = {
  value: T;
  label: string;
};

type ChoiceChipsProps<T extends string> = Omit<
  React.FieldsetHTMLAttributes<HTMLFieldSetElement>,
  'onChange' | 'children'
> & {
  /** The visible question above the chips («Hva gjelder det?»). Also names the group. */
  legend: React.ReactNode;
  options: readonly ChoiceChipOption<T>[];
  /** `null` while nothing is chosen; the group can start empty. */
  value: T | null;
  onChange: (value: T) => void;
  /** The radio group's `name`. */
  name: string;
  disabled?: boolean;
  /**
   * `light` (default) for the white and cream sheets, with navy ink in both themes. `dark` for
   * a navy surface such as a `Dialog`: white outline chips, the chosen one filled orange.
   */
  tone?: 'light' | 'dark';
  ref?: React.Ref<HTMLFieldSetElement>;
};

// A real radio group, so arrow keys move between choices and a screen reader announces
// «1 of 4, selected». The input is visually hidden; the label is the chip.
const base =
  'font-body inline-flex h-control-sm cursor-pointer items-center border-2 px-4 text-sm font-bold ' +
  'transition-colors duration-(--duration-fast) ease-standard ' +
  'peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ' +
  'peer-focus-visible:outline-focus-ring peer-disabled:cursor-not-allowed peer-disabled:opacity-60';

const states = {
  light: {
    off: 'border-darkestblue bg-white text-darkestblue hover:bg-darkestblue/10',
    on: 'border-darkestblue bg-darkestblue text-white',
  },
  dark: {
    off: 'border-white bg-transparent text-white hover:bg-white/10',
    on: 'border-orange bg-orange text-darkestblue',
  },
} as const;

/**
 * A short single choice drawn as chips (Kontakt oss: «Medlemskap · Arrangement · Samarbeid ·
 * Annet»). For a choice that filters a list, use `Segmented` instead. Sits on white or cream
 * with navy ink in both themes, or on navy with `tone="dark"` (the «Plakat-prompt» dialog).
 */
export function ChoiceChips<T extends string>({
  legend,
  options,
  value,
  onChange,
  name,
  disabled = false,
  tone = 'light',
  className = '',
  ref,
  ...props
}: ChoiceChipsProps<T>) {
  const id = React.useId();
  return (
    <fieldset ref={ref} className={['flex flex-col gap-2', className].join(' ')} {...props}>
      <legend className="font-body mb-2 text-sm">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const optionId = `${id}-${option.value}`;
          const checked = value === option.value;
          return (
            <span key={option.value}>
              <input
                id={optionId}
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                disabled={disabled}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
              />
              <label
                htmlFor={optionId}
                className={[base, states[tone][checked ? 'on' : 'off']].join(' ')}
              >
                {option.label}
              </label>
            </span>
          );
        })}
      </div>
    </fieldset>
  );
}

ChoiceChips.displayName = 'ChoiceChips';
