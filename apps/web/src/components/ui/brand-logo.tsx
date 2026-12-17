import { cn } from '@/lib/utils';

export type BrandLogoVariant = 'full' | 'horizontal' | 'compact' | 'icon';

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  showTagline?: boolean;
  monochrome?: boolean;
  className?: string;
}

/** Vector lockups inherit their surface's semantic logo tokens. */
export function BrandLogo({
  variant = 'horizontal',
  showTagline = false,
  monochrome = false,
  className,
}: BrandLogoProps) {
  const stacked = variant === 'full';
  const iconOnly = variant === 'icon';
  const tagline = showTagline && (stacked || variant === 'horizontal');

  return (
    <span
      role="img"
      aria-label={
        tagline ? 'CommonRoom — A SOCIAL CLUB FOR EVERY STORY.' : 'CommonRoom'
      }
      data-variant={variant}
      data-monochrome={monochrome || undefined}
      className={cn(
        'brand-logo inline-flex shrink-0 text-base',
        stacked
          ? 'flex-col items-center gap-[0.8em] text-center'
          : 'items-center gap-[0.7em]',
        className,
      )}
    >
      <svg
        viewBox="0 0 100 112"
        fill="currentColor"
        aria-hidden="true"
        className={cn(
          'brand-logo-emblem block h-auto shrink-0',
          stacked || iconOnly
            ? 'w-[5.5em]'
            : variant === 'compact'
              ? 'w-[2.4em]'
              : 'w-[3.5em]',
        )}
      >
        {/* The arch ends above separate capitals, preserving the portal's joinery. */}
        <path d="M8 51a42 42 0 0 1 84 0H81a31 31 0 0 0-62 0Z" />
        <path d="M7 54h25v3H7zm61 0h25v3H68zM10 59h19v41H10zm61 0h19v41H71zM8 100h23l2 6H6zm61 0h23l2 6H67z" />
        {/* Each page curves toward a narrow, open central spine. */}
        <path d="M34 85c6-4 11-4 15 0v23c-5-4-10-5-18-2Zm32 0c-6-4-11-4-15 0v23c5-4 10-5 18-2Z" />
        <path
          className="brand-logo-star"
          d="M50 30c2.5 15 5 18 15 20-10 2-12.5 5-15 20-2.5-15-5-18-15-20 10-2 12.5-5 15-20Z"
        />
      </svg>
      {!iconOnly && (
        <span
          className={cn(
            'flex flex-col',
            stacked ? 'items-center' : 'items-start',
          )}
        >
          <span
            className={cn(
              'brand-logo-name whitespace-nowrap font-serif font-semibold leading-[1.15] tracking-[-0.045em]',
              stacked
                ? 'text-[2em]'
                : variant === 'compact'
                  ? 'text-[1.4em]'
                  : 'text-[1.8em]',
            )}
          >
            CommonRoom
          </span>
          {tagline && (
            <span className="brand-logo-tagline mt-[0.9em] whitespace-nowrap font-sans text-[0.48em] font-medium leading-relaxed tracking-[0.2em]">
              A SOCIAL CLUB FOR EVERY STORY.
            </span>
          )}
        </span>
      )}
    </span>
  );
}
