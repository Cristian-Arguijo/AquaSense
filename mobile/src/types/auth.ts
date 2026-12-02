export interface User {
  id: string;
  name: string;
  contact: string;
  zone: string;
}

export interface Session {
  token: string;
  user: User;
}

export type AuthErrorCode = 'INVALID_CREDENTIALS' | 'ACCOUNT_EXISTS' | 'TOO_MANY_ATTEMPTS' | 'INVALID_CODE' | 'NETWORK';

export class AuthError extends Error {
  constructor(public code: AuthErrorCode, message: string, public retryAfterSeconds?: number) {
    super(message);
    this.name = 'AuthError';
  }
}

export interface SignUpData extends Omit<User, 'id'> {
  password: string;
}
