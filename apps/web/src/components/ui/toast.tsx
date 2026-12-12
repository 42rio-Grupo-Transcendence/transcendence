import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
export function Toast({
  title,
  description,
  variant = 'success',
  onDismiss,
}: {
  title: string;
  description?: string;
  variant?: 'success' | 'info' | 'warning' | 'error';
  onDismiss?: () => void;
}) {
  const Icon =
    variant === 'success'
      ? CheckCircle2
      : variant === 'error' || variant === 'warning'
        ? TriangleAlert
        : Info;
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className="flex items-start gap-3 rounded-lg border border-border bg-card p-4 shadow-sm"
    >
      <Icon
        size={18}
        className={
          variant === 'error'
            ? 'shrink-0 text-destructive'
            : variant === 'warning'
              ? 'shrink-0 text-accent'
              : 'shrink-0 text-primary'
        }
      />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium">{title}</p>
        {description && (
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {onDismiss && (
        <button
          aria-label="Fechar notificação"
          onClick={onDismiss}
          className="rounded focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
