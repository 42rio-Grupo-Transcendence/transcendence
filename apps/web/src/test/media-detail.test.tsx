import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SpoilerReview } from '@/components/ui/spoiler-review';
import { getMediaDetail } from '@/lib/media-data';

afterEach(cleanup);

describe('Detalhe da mídia', () => {
  it.each([undefined, 'nao-existe', 'constructor', 'toString', '__proto__'])(
    'uses Duna when the demo id %s has no own catalog entry',
    (id) => {
      expect(getMediaDetail(id).id).toBe('duna');
      expect(getMediaDetail(id).title).toBe('Duna');
    },
  );

  it('keeps club and review empty states available for works without community activity', () => {
    const planetes = getMediaDetail('planetes');
    expect(planetes.clubs).toHaveLength(0);
    expect(planetes.reviews).toHaveLength(0);
  });

  it('never renders spoiler review text before the reader reveals it', () => {
    const spoiler = 'Um desfecho que deve permanecer protegido.';
    const { container } = render(
      <SpoilerReview author="Leo" rating={4} text={spoiler} />,
    );

    expect(container).not.toHaveTextContent(spoiler);
    expect(screen.getByText('Review marcada como spoiler')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Review marcada como spoiler/ }),
    );
    expect(screen.getByText(spoiler)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar spoiler' }));
    expect(container).not.toHaveTextContent(spoiler);
  });
});
