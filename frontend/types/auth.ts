
export type UserRole = "admin" | "volunteer";

export interface User {
  id: string;
  full_name: string;
  username: string;
  role: UserRole;
  is_active: boolean;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface ApiErrorResponse {
  detail?: string;
}

export interface CsrfResponse {
  csrf_token: string;
}
