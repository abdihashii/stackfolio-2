export function InfoIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-9v.2" />
    </svg>
  );
}

export function WarningIcon({ stroke = '#505458' }: { stroke?: string }) {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3 2 20h20zM12 9v5m0 2v1" />
    </svg>
  );
}

export function RetryIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 4v6h6M4 10a8 8 0 1 1 0 6" />
    </svg>
  );
}

export function ValueHistoryIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 18V5m0 13h16M7 14l4-4 3 2 5-6" />
    </svg>
  );
}

export function SpinnerIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0 motion-safe:animate-spin"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <circle cx="8" cy="8" r="5.5" strokeOpacity="0.3" />
      <path d="M8 2.5A5.5 5.5 0 0 1 13.5 8" strokeLinecap="round" />
    </svg>
  );
}

export function AddIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    >
      <path d="M5 12h14M12 5v14" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m4 12 5 5L20 6" />
    </svg>
  );
}

export function GoldIcon() {
  return (
    <svg aria-hidden="true" className="size-4 shrink-0" viewBox="4 -4 32 32">
      <circle cx="20" cy="12" r="9" fill="#E8D8AB" stroke="#9B8040" strokeWidth="1.5" />
    </svg>
  );
}

export function SilverIcon() {
  return (
    <svg aria-hidden="true" className="size-4 shrink-0" viewBox="-4 4 32 32">
      <circle cx="12" cy="20" r="9" fill="#E2E4E5" stroke="#73787D" strokeWidth="1.5" />
    </svg>
  );
}
