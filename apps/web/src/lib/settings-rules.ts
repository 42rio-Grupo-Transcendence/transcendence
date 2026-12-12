export interface DeleteAccountGate {
  ownsActiveClub: boolean;
  password: string;
}

/** Q19: account deletion requires no owned active clubs and a password. */
export function canDeleteAccount({
  ownsActiveClub,
  password,
}: DeleteAccountGate) {
  return !ownsActiveClub && password.trim().length > 0;
}

export interface AccountErrors {
  email?: string;
  currentPassword?: string;
  newPassword?: string;
}

export function validateAccount(
  email: string,
  currentPassword: string,
  newPassword: string,
): AccountErrors {
  const errors: AccountErrors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Informe um e-mail válido.';
  }
  if (newPassword && !currentPassword) {
    errors.currentPassword = 'Informe sua senha atual para alterar a senha.';
  }
  if (newPassword && newPassword.length < 12) {
    errors.newPassword = 'A nova senha deve ter pelo menos 12 caracteres.';
  }
  return errors;
}
