import type { ReactNode } from 'react';

import { CheckIcon, InfoIcon, WarningIcon } from './icons';

type InlineNoticeProps = {
  variant: 'success' | 'error' | 'warning' | 'neutral';
  title: string;
  description: string;
  action?: ReactNode;
};

const neutralClasses = 'border-border bg-feedback-neutral text-foreground';

const variants = {
  success: {
    classes: 'border-feedback-success-border bg-feedback-success text-feedback-success-foreground',
    icon: <CheckIcon />,
  },
  error: {
    classes: 'border-feedback-error-border bg-feedback-error text-feedback-error-foreground',
    icon: <WarningIcon stroke="currentColor" />,
  },
  warning: { classes: neutralClasses, icon: <WarningIcon stroke="currentColor" /> },
  neutral: { classes: neutralClasses, icon: <InfoIcon /> },
};

export function InlineNotice({ variant, title, description, action }: InlineNoticeProps) {
  const { classes, icon } = variants[variant];

  return (
    <div className={`flex min-w-0 flex-col gap-2 rounded-md border p-3 wrap-anywhere ${classes}`}>
      <div role={variant === 'error' ? 'alert' : 'status'} aria-atomic="true">
        <p className="flex items-center gap-1.5 text-sm leading-5 font-semibold">
          {icon}
          {title}
        </p>
        <p className="mt-2 text-[13px] leading-5 text-feedback-description">{description}</p>
      </div>
      {action}
    </div>
  );
}
