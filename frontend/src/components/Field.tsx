import { useId, type InputHTMLAttributes, type ReactNode } from "react";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  errors?: string[];
  hint?: ReactNode;
}

/** Labelled input with its error message wired up for screen readers. */
export function Field({ label, errors, hint, className = "", ...input }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hasError = Boolean(errors?.length);
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-soft">
        {label}
      </label>
      <input
        id={id}
        className="field"
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? errorId : undefined}
        {...input}
      />
      {hint && !hasError && <p className="mt-1.5 text-xs text-ink-faint">{hint}</p>}
      {hasError && (
        <p id={errorId} className="mt-1.5 text-sm text-coral">
          {errors!.join(". ")}
        </p>
      )}
    </div>
  );
}
