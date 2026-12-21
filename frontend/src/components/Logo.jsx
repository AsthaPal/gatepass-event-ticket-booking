export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 40 28" className="h-6 w-auto" aria-hidden="true">
        <path
          fill="var(--color-lime)"
          d="M0 4a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v5a5 5 0 0 0 0 10v5a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4v-5a5 5 0 0 0 0-10Z"
        />
        <path stroke="var(--color-night)" strokeWidth="2" strokeDasharray="2.5 2.5" d="M27 3v22" />
      </svg>
      <span className="text-lg font-semibold tracking-tight">gatepass</span>
    </span>
  );
}
