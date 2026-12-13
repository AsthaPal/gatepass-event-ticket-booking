import type { ReactNode } from "react";

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 py-16 text-ink-soft">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-lime motion-reduce:animate-none" />
      {label}…
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[var(--radius-card)] border border-coral/40 bg-coral-wash px-5 py-4">
      <p className="text-ink">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="link min-h-11 font-semibold text-coral">
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-line-strong px-6 py-14">
      <p className="font-display text-4xl font-bold uppercase leading-none">{title}</p>
      {children && <div className="mt-3 max-w-prose text-ink-soft">{children}</div>}
    </div>
  );
}
