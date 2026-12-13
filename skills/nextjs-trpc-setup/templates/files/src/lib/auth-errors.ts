// Erro lançado pelos hooks quando o Better Auth devolve `error` (o client não lança sozinho).
export class AuthRequestError extends Error {
  constructor(public readonly code: string | undefined) {
    super(code ?? "AUTH_ERROR");
    this.name = "AuthRequestError";
  }
}

const ERROR_KEYS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "auth.errors.invalidCredentials",
  USER_ALREADY_EXISTS: "auth.errors.emailTaken",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "auth.errors.emailTaken",
};

export function authErrorKey(error: unknown): string {
  if (
    error instanceof AuthRequestError &&
    error.code &&
    Object.hasOwn(ERROR_KEYS, error.code)
  ) {
    return ERROR_KEYS[error.code];
  }
  return "auth.errors.generic";
}
