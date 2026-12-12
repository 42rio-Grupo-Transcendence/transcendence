import { z } from 'zod';
import { PASSWORD_HINT, validatePassword } from './register-rules';

export const recoveryEmailSchema = z
  .string()
  .trim()
  .min(1, 'Informe seu e-mail.')
  .max(255, 'Use no máximo 255 caracteres.')
  .email('Digite um e-mail válido, como ana@exemplo.com.');

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .max(128, 'Use no máximo 128 caracteres.')
      .refine((value) => !validatePassword(value), PASSWORD_HINT),
    confirmation: z.string().max(128, 'Use no máximo 128 caracteres.'),
  })
  .refine(({ password, confirmation }) => password === confirmation, {
    message: 'As senhas não coincidem.',
    path: ['confirmation'],
  });
