import { isValidEmail } from './login-attempts';

// Mirrors apps/api/src/auth/dto/register.dto.ts; the API remains the source of truth.
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_HINT =
  'Mínimo de 12 caracteres, incluindo letras e números.';

export function validateUsername(v: string) {
  const value = v.trim();
  if (value.length === 0) return 'Informe um nome de usuário.';
  if (value.length < 3 || value.length > 30)
    return 'Use entre 3 e 30 caracteres.';
  if (!/^[a-zA-Z0-9_]+$/.test(value))
    return 'Use apenas letras, números e _ (sem espaços ou acentos).';
  return undefined;
}

export function validatePassword(v: string) {
  if (
    v.length < PASSWORD_MIN_LENGTH ||
    v.length > 128 ||
    !/[A-Za-z]/.test(v) ||
    !/\d/.test(v)
  )
    return PASSWORD_HINT;
  return undefined;
}

export function validateEmailFormat(v: string) {
  if (!v.trim()) return 'Informe seu e-mail.';
  if (v.trim().length > 254 || !isValidEmail(v))
    return 'Digite um e-mail válido, como ana@exemplo.com.';
  return undefined;
}
