
import { apiRequest } from "./client";
import type { CsrfResponse } from "@/types/auth";

let csrfToken: string | null = null;
let csrfRequest: Promise<string> | null = null;

export async function getCsrfToken(
  forceRefresh = false,
): Promise<string> {
  if (csrfToken && !forceRefresh) {
    return csrfToken;
  }

  if (csrfRequest && !forceRefresh) {
    return csrfRequest;
  }

  csrfRequest = apiRequest<CsrfResponse>(
    "/api/v1/security/csrf",
    {
      method: "GET",
    },
  )
    .then((response) => {
      if (!response.csrf_token) {
        throw new Error(
          "CSRF token missing from server response.",
        );
      }

      csrfToken = response.csrf_token;

      return csrfToken;
    })
    .finally(() => {
      csrfRequest = null;
    });

  return csrfRequest;
}

export function clearCsrfToken(): void {
  csrfToken = null;
  csrfRequest = null;
}
