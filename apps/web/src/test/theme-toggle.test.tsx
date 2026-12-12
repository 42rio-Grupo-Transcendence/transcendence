import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeToggle } from '@/components/ui/theme-toggle';

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('dark');
});

describe('ThemeToggle', () => {
  it('turns the dark class on and off from the pill', () => {
    render(<ThemeToggle />);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Ativar modo escuro' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Ativar modo claro' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('toggles the dark class from the single header button', () => {
    render(<ThemeToggle variant="icon" />);
    fireEvent.click(screen.getByRole('button', { name: 'Ativar modo escuro' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Ativar modo claro' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ativar modo claro' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('removes the dark class when the toggle leaves the page', () => {
    const { unmount } = render(<ThemeToggle variant="icon" />);
    fireEvent.click(screen.getByRole('button', { name: 'Ativar modo escuro' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    unmount();
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
