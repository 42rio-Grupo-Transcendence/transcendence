import { describe, expect, it } from 'vitest';
import { getCycleDetail } from '@/lib/cycle-data';
import {
  clampProgress,
  progressPreview,
  unlockedCheckpoints,
} from '@/lib/progress-rules';
const cycle = getCycleDetail('sci-fi-after-dark', 'duna');
describe('PRG-01 regras', () => {
  it('limita os capítulos a 0–25', () => {
    expect(clampProgress(-1, 25)).toBe(0);
    expect(clampProgress(26, 25)).toBe(25);
  });
  it('prevê o marco 11 ao passar de 8 para 12', () => {
    expect(progressPreview(8, 12, cycle.checkpoints, 'Duna')).toEqual({
      kind: 'unlock',
      text: 'Ao salvar, você libera o checkpoint Cap. 11–20 e a sala ao vivo dele.',
    });
  });
  it('prevê o marco 21 ao passar de 12 para 21', () => {
    expect(progressPreview(12, 21, cycle.checkpoints, 'Duna').text).toContain(
      'Cap. 21 ao fim',
    );
  });
  it('conta o que falta até 11', () => {
    expect(progressPreview(8, 9, cycle.checkpoints, 'Duna').text).toBe(
      'Faltam 2 capítulos para liberar o próximo checkpoint (Cap. 11–20).',
    );
  });
  it('avisa que retroceder oculta discussões', () => {
    expect(progressPreview(12, 8, cycle.checkpoints, 'Duna').text).toBe(
      'Reduzir o progresso voltará a ocultar discussões acima deste capítulo.',
    );
  });
  it('não repete desbloqueio já salvo', () => {
    expect(unlockedCheckpoints(12, 14, cycle.checkpoints)).toEqual([]);
  });
  it('um salto pode liberar dois marcos', () => {
    expect(
      unlockedCheckpoints(8, 25, cycle.checkpoints).map((cp) => cp.from),
    ).toEqual([11, 21]);
  });
});
