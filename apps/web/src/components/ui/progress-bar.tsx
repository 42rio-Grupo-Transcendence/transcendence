import { Progress } from './progress';
export function ProgressBar({
  value,
  label,
  checkpoint,
}: {
  value: number;
  label: string;
  checkpoint?: string;
}) {
  const percent = Math.min(
    100,
    Math.max(0, Number.isFinite(value) ? value : 0),
  );
  return (
    <div className="space-y-2.5">
      <div className="flex justify-between gap-3 text-xs">
        <span>{label}</span>
        <span className="text-muted-foreground">
          {checkpoint ?? `${percent}%`}
        </span>
      </div>
      <Progress
        value={percent}
        aria-label={label}
        className="h-1.5 bg-border"
      />
    </div>
  );
}
