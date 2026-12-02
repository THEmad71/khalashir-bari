
import { apiRequest } from "./client";
import {
  clearCsrfToken,
  getCsrfToken,
} from "./csrf";

import type {
  LoginCredentials,
  User,
} from "@/types/auth";

const AUTH_BASE = "/api/v1/auth";

export async function login(
  credentials: LoginCredentials,
): Promise<User> {
  const csrfToken = await getCsrfToken();

  try {
    return await apiRequest<User>(
      `${AUTH_BASE}/login`,
      {
        method: "POST",
        headers: {
          "X-CSRF-Token": csrfToken,
        },
        json: credentials,
      },
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      error.status === 403
    ) {
      clearCsrfToken();
    }

    throw error;
  }
}

export async function getCurrentUser(): Promise<User> {
  return apiRequest<User>(
    `${AUTH_BASE}/me`,
    {
      method: "GET",
    },
  );
}

export async function logout(): Promise<void> {
  const csrfToken = await getCsrfToken();

  await apiRequest<void>(
    `${AUTH_BASE}/logout`,
    {
      method: "POST",
      headers: {
        "X-CSRF-Token": csrfToken,
      },
    },
  );

  clearCsrfToken();
}
