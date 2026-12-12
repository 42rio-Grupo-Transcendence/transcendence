'use client';

import * as React from 'react';
import * as AvatarPrimitive from '@radix-ui/react-avatar';

import { cn } from '@/lib/utils';

const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root> & {
    name?: string;
    src?: string | undefined;
    size?: 'sm' | 'md' | 'lg';
    online?: boolean;
  }
>(({ className, name, src, size = 'md', online, children, ...props }, ref) => (
  <AvatarPrimitive.Root
    ref={ref}
    className={cn(
      'relative flex shrink-0 rounded-full',
      {
        'h-8 w-8 text-xs': size === 'sm',
        'h-10 w-10 text-sm': size === 'md',
        'h-14 w-14 text-base': size === 'lg',
      },
      className,
    )}
    aria-label={name}
    {...props}
  >
    {name ? (
      <>
        {src && <AvatarImage src={src} alt={name} />}
        <AvatarFallback>
          {name
            .trim()
            .split(/\s+/)
            .map((n) => n[0])
            .slice(0, 2)
            .join('')
            .toUpperCase()}
        </AvatarFallback>
      </>
    ) : (
      children
    )}
    {online && (
      <span
        className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-success"
        aria-label="Online"
      />
    )}
  </AvatarPrimitive.Root>
));
Avatar.displayName = AvatarPrimitive.Root.displayName;

const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn(
      'aspect-square h-full w-full rounded-full object-cover',
      className,
    )}
    {...props}
  />
));
AvatarImage.displayName = AvatarPrimitive.Image.displayName;

const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn(
      'flex h-full w-full items-center justify-center rounded-full bg-primary/20 text-foreground font-medium',
      className,
    )}
    {...props}
  />
));
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName;

export { Avatar, AvatarImage, AvatarFallback };
