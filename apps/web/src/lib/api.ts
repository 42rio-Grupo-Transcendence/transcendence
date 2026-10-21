export type AuthUser = {
  id: string;
  username: string;
  email: string;
};

export type LoginCredentials = {
  email: string;
  password: string;
};

export type RegisterData = LoginCredentials & {
  username: string;
};

export type LoginResponse = {
  user: AuthUser;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let refreshPromise: Promise<void> | null = null;

function refreshSession(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = apiRequest<void>(
      '/auth/refresh',
      { method: 'POST' },
      false,
    ).finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryAfterRefresh = true,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`/api${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError(
      0,
      'Não foi possível conectar à API. Verifique se o backend está ligado.',
    );
  }

  if (response.status === 401 && retryAfterRefresh) {
    await refreshSession();
    return apiRequest<T>(path, options, false);
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new ApiError(401, 'Email ou senha inválidos, ou sessão expirada.');
    }

    if (response.status === 409) {
      throw new ApiError(
        409,
        'Este email ou nome de usuário já está cadastrado.',
      );
    }

    if (response.status === 400) {
      throw new ApiError(
        400,
        'Verifique os dados informados e tente novamente.',
      );
    }

    if (response.status === 403) {
      throw new ApiError(
        403,
        'Acesso bloqueado. Abra o CommonRoom em http://localhost:5173.',
      );
    }

    throw new ApiError(
      response.status,
      `Erro ao comunicar com a API (${response.status}).`,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const authApi = {
  login(credentials: LoginCredentials) {
    return apiRequest<LoginResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(credentials),
      },
      false,
    );
  },

  register(data: RegisterData) {
    return apiRequest<AuthUser>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      false,
    );
  },

  me() {
    return apiRequest<AuthUser>('/auth/me');
  },

  refresh: refreshSession,

  logout() {
    return apiRequest<void>('/auth/logout', {
      method: 'POST',
    });
  },
};
