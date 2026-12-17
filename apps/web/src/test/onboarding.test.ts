import { describe, expect, it } from 'vitest';
import { selectionLabel } from '@/lib/onboarding';

describe('onboarding counter', () => {
  it('pluralizes the selection count', () => {
    expect(selectionLabel(0)).toBe('Nenhum selecionado');
    expect(selectionLabel(1)).toBe('1 selecionado');
    expect(selectionLabel(3)).toBe('3 selecionados');
  });
});
