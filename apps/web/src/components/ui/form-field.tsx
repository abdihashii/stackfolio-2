import { type ReactNode, useId, useRef } from 'react';

import { InfoIcon } from './icons';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

type FormFieldProps = {
  id?: string;
  label: ReactNode;
  help?: string;
  error?: string;
  reserveErrorSpace?: boolean;
  'aria-describedby'?: string;
  children: (control: { id: string; 'aria-describedby': string | undefined; 'aria-invalid': boolean }) => ReactNode;
};

export function FormField({
  id,
  label,
  help,
  error,
  reserveErrorSpace = true,
  'aria-describedby': describedBy,
  children,
}: FormFieldProps) {
  const generatedId = useId();
  const fieldRef = useRef<HTMLDivElement>(null);
  const controlId = id ?? generatedId;
  const errorId = `${generatedId}-error`;
  const helpId = `${generatedId}-help`;
  const labelId = `${generatedId}-label`;
  const aboutId = `${generatedId}-about`;
  const fieldLabel = (
    <label id={help ? labelId : undefined} htmlFor={controlId} className="self-start font-medium text-foreground">
      {label}
    </label>
  );

  return (
    <div ref={fieldRef} className="flex w-full min-w-0 flex-col gap-2.25 text-sm/5">
      {help ? (
        <div className="flex items-center gap-1.5">
          {fieldLabel}
          <span id={helpId} hidden>
            {help}
          </span>
          <Popover>
            <PopoverTrigger
              openOnHover
              delay={0}
              aria-labelledby={`${aboutId} ${labelId}`}
              className="-m-1 rounded-full p-1 focus-visible:ring-2 focus-visible:ring-offset-2"
            >
              <span id={aboutId} className="sr-only">
                About
              </span>
              <InfoIcon />
            </PopoverTrigger>
            <PopoverContent anchor={fieldRef} side="top" aria-labelledby={`${aboutId} ${labelId}`} className="w-74">
              {help}
            </PopoverContent>
          </Popover>
        </div>
      ) : (
        fieldLabel
      )}
      {children({
        id: controlId,
        'aria-describedby': [describedBy, help && helpId, error && errorId].filter(Boolean).join(' ') || undefined,
        'aria-invalid': Boolean(error),
      })}
      <p
        id={errorId}
        aria-live="polite"
        aria-atomic="true"
        className={reserveErrorSpace || error ? 'min-h-5 wrap-anywhere text-error' : 'sr-only'}
      >
        {error}
      </p>
    </div>
  );
}
