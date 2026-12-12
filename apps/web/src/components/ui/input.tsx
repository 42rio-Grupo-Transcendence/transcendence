import * as React from 'react';
import { cn } from '@/lib/utils';
export interface InputProps extends React.ComponentProps<'input'> {
  label?: string;
  error?: React.ReactNode;
  icon?: React.ReactNode;
}
const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, icon, id, ...props }, ref) => {
    const generated = React.useId();
    const fieldId = id ?? generated;
    return (
      <div className="w-full space-y-2">
        {label && (
          <label htmlFor={fieldId} className="block text-xs font-medium">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground [&_svg]:size-4"
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          <input
            {...props}
            id={fieldId}
            ref={ref}
            aria-invalid={!!error}
            aria-describedby={
              error ? `${fieldId}-error` : props['aria-describedby']
            }
            className={cn(
              'h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm placeholder:text-muted-foreground/70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
              icon && 'pl-10',
              error && 'border-destructive',
              className,
            )}
          />
        </div>
        {error && (
          <p
            id={`${fieldId}-error`}
            className="text-xs text-destructive"
            role="alert"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);
Input.displayName = 'Input';
export { Input };
