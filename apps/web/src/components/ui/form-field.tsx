import { type ReactNode, useId } from 'react';

type FormFieldProps = {
  id?: string;
  label: ReactNode;
  error?: string;
  'aria-describedby'?: string;
  children: (control: { id: string; 'aria-describedby': string | undefined; 'aria-invalid': boolean }) => ReactNode;
};

export function FormField({ id, label, error, 'aria-describedby': describedBy, children }: FormFieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const errorId = `${generatedId}-error`;

  return (
    <div className="flex min-w-0 flex-col gap-2.25 text-[13px]">
      <label htmlFor={controlId} className="self-start leading-4 font-medium text-foreground">
        {label}
      </label>
      {children({
        id: controlId,
        'aria-describedby': error ? [describedBy, errorId].filter(Boolean).join(' ') : describedBy,
        'aria-invalid': Boolean(error),
      })}
      <p id={errorId} aria-live="polite" aria-atomic="true" className="min-h-4.5 leading-4.5 text-[#AE3535]">
        {error}
      </p>
    </div>
  );
}
