import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { THEME_STORAGE_KEY } from '@/lib/theme';

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('dark');
  localStorage.clear();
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

  it('keeps the theme when the toggle leaves the page', () => {
    const { unmount } = render(<ThemeToggle variant="icon" />);
    fireEvent.click(screen.getByRole('button', { name: 'Ativar modo escuro' }));
    unmount();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('saves the choice and restores it on the next render', () => {
    const { unmount } = render(<ThemeToggle />);
    fireEvent.click(screen.getByRole('button', { name: 'Ativar modo escuro' }));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    unmount();

    render(<ThemeToggle />);
    expect(
      screen.getByRole('button', { name: 'Ativar modo escuro' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps every toggle on the page in sync', () => {
    render(
      <>
        <ThemeToggle />
        <ThemeToggle variant="icon" />
      </>,
    );
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Ativar modo escuro' })[0]!,
    );
    // The icon button now offers the opposite action.
    expect(
      screen.getAllByRole('button', { name: 'Ativar modo claro' }),
    ).toHaveLength(2);
  });
});
