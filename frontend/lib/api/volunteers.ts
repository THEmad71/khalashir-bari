
import { apiRequest, ApiError } from "./client";

import {
  getCsrfToken,
  clearCsrfToken,
} from "./csrf";

import type { User } from "@/types/auth";

const BASE = "/api/v1/volunteers";

export interface VolunteerCreate {
  full_name: string;
  username: string;
  password: string;
}

async function csrfRequest<T>(
  path: string,
  method: "POST" | "PATCH",
  data: unknown,
): Promise<T> {
  const csrfToken = await getCsrfToken(true);

  try {
    return await apiRequest<T>(path, {
      method,
      headers: {
        "X-CSRF-Token": csrfToken,
      },
      json: data,
    });
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 403
    ) {
      clearCsrfToken();
    }

    throw error;
  }
}

// Create Volunteer
export async function createVolunteer(
  data: VolunteerCreate,
): Promise<User> {
  return csrfRequest<User>(
    BASE,
    "POST",
    data,
  );
}

// Get All Volunteers
export async function getVolunteers(): Promise<User[]> {
  return apiRequest<User[]>(
    BASE,
    {
      method: "GET",
    },
  );
}

// Activate / Deactivate Volunteer
export async function updateVolunteerStatus(
  volunteerId: string,
  isActive: boolean,
): Promise<User> {
  return csrfRequest<User>(
    `${BASE}/${encodeURIComponent(volunteerId)}/status`,
    "PATCH",
    {
      is_active: isActive,
    },
  );
}
