import * as React from 'react';
import { cn } from '@/lib/utils';
export interface TextareaProps extends React.ComponentProps<'textarea'> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}
const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, icon, id, ...props }, ref) => {
    const generated = React.useId();
    const fieldId = id ?? generated;
    return (
      <div className="space-y-2">
        {label && (
          <label htmlFor={fieldId} className="block text-xs font-medium">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span
              aria-hidden="true"
              className="absolute left-3 top-3 text-muted-foreground [&_svg]:size-4"
            >
              {icon}
            </span>
          )}
          <textarea
            {...props}
            id={fieldId}
            ref={ref}
            aria-invalid={!!error}
            aria-describedby={
              error ? `${fieldId}-error` : props['aria-describedby']
            }
            className={cn(
              'min-h-24 w-full rounded-lg border border-input bg-transparent px-3 py-3 text-sm placeholder:text-muted-foreground/70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
              icon && 'pl-10',
              error && 'border-destructive',
              className,
            )}
          />
        </div>
        {error && (
          <p
            role="alert"
            id={`${fieldId}-error`}
            className="text-xs text-destructive"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);
Textarea.displayName = 'Textarea';
export { Textarea };
