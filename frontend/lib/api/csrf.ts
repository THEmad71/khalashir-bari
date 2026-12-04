
import { apiRequest } from "./client";
import type { CsrfResponse } from "@/types/auth";

const CSRF_CACHE_DURATION = 5 * 60 * 1000;

let csrfToken: string | null = null;
let csrfExpiresAt = 0;
let csrfRequest: Promise<string> | null = null;
let generation = 0;

export async function getCsrfToken(
  forceRefresh = false,
): Promise<string> {
  if (csrfRequest) {
    return csrfRequest;
  }

  if (
    csrfToken &&
    !forceRefresh &&
    Date.now() < csrfExpiresAt
  ) {
    return csrfToken;
  }

  const requestGeneration = generation;

  const request = apiRequest<CsrfResponse>(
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

      if (generation === requestGeneration) {
        csrfToken = response.csrf_token;
        csrfExpiresAt =
          Date.now() + CSRF_CACHE_DURATION;
      }

      return response.csrf_token;
    })
    .finally(() => {
      if (csrfRequest === request) {
        csrfRequest = null;
      }
    });

  csrfRequest = request;

  return request;
}

export function clearCsrfToken(): void {
  generation += 1;
  csrfToken = null;
  csrfExpiresAt = 0;
  csrfRequest = null;
}
