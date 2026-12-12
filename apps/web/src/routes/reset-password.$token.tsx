import { createFileRoute } from '@tanstack/react-router';
import { ResetPasswordPage } from '@/components/ui/reset-password-page';

export const Route = createFileRoute('/reset-password/$token')({
  head: () => ({
    meta: [
      { title: 'Criar nova senha · CommonRoom' },
      {
        name: 'description',
        content: 'Crie uma nova senha para acessar o CommonRoom.',
      },
      { property: 'og:title', content: 'Criar nova senha · CommonRoom' },
      {
        property: 'og:description',
        content: 'Crie uma nova senha para acessar o CommonRoom.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: ResetPasswordPage,
});
