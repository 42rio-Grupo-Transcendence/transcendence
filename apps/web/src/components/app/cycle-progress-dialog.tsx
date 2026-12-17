import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { UpdateProgressDialog } from '@/components/ui/update-progress-dialog';
import { useProgress } from '@/components/app/progress-context';
import type { CycleDetail } from '@/lib/cycle-data';
import { unlockedCheckpoints } from '@/lib/progress-rules';

export function CycleProgressDialog({
  open,
  onOpenChange,
  cycle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cycle: CycleDetail;
}) {
  const { values, save } = useProgress();
  const navigate = useNavigate();
  const key = `${cycle.clubId}/${cycle.id}`;
  const current = values[key] ?? 0;
  return (
    <UpdateProgressDialog
      open={open}
      onOpenChange={onOpenChange}
      title={cycle.title}
      current={current}
      total={cycle.totalChapters}
      checkpoints={cycle.checkpoints}
      unidade={cycle.unit === 'film' ? 'filme' : 'capitulo'}
      onSave={(value, completed) => {
        save(
          key,
          cycle.id,
          value,
          cycle.unit === 'film' ? 1 : cycle.totalChapters,
        );
        onOpenChange(false);
        if (completed) {
          toast.success(`${cycle.title} concluído e salvo no seu perfil!`, {
            description: 'Conclusão demonstrativa nesta sessão.',
            action: {
              label: 'Avaliar obra',
              onClick: () => {
                void navigate({
                  to: '/media/$id',
                  params: { id: cycle.id },
                  hash: 'avaliar',
                });
              },
            },
          });
          return;
        }
        const unlocked = unlockedCheckpoints(current, value, cycle.checkpoints);
        const cp = unlocked[unlocked.length - 1];
        if (cp)
          toast.success(`Checkpoint ${cp.title} liberado!`, {
            action: {
              label: 'Ir para o checkpoint',
              onClick: () => {
                void navigate({
                  to: '/clubs/$id/cycles/$cid',
                  params: { id: cycle.clubId, cid: cycle.id },
                });
              },
            },
          });
        else
          toast.success(
            cycle.unit === 'film'
              ? 'Progresso atualizado.'
              : `Progresso atualizado para o Cap. ${value}.`,
          );
      }}
    />
  );
}
