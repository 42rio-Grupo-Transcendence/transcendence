export type AuthUser = {
  id: string;
  username: string;
  email: string;
};

export type LoginCredentials = {
  email: string;
  password: string;
};

export type RegisterData = {
  username: string;
  email: string;
  password: string;
};

export type LoginResponse = {
  user: AuthUser;
};
