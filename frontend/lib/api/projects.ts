
import { apiRequest, ApiError } from "./client";
import {
  getCsrfToken,
  clearCsrfToken,
} from "./csrf";

export type ProjectCategory =
  | "general"
  | "education"
  | "health"
  | "relief"
  | "community_development"
  | "other";

export type ProjectStatus =
  | "active"
  | "completed";

export interface ProjectCreate {
  name: string;
  description: string;
  category: ProjectCategory;
  start_date: string;
  end_date: string | null;
  status: ProjectStatus;
  is_public: boolean;
  completion_details: string | null;
}

export interface Project extends ProjectCreate {
  id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export type PublicProject = Omit<
  ProjectCreate,
  "is_public"
> & {
  id: string;
};

const BASE = "/api/v1/projects";

async function csrfRequest<T>(
  path: string,
  method: "POST" | "PUT" | "PATCH",
  data: unknown,
): Promise<T> {
  const token = await getCsrfToken(true);

  try {
    return await apiRequest<T>(path, {
      method,
      headers: {
        "X-CSRF-Token": token,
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

export function getProjects() {
  return apiRequest<Project[]>(BASE, {
    method: "GET",
  });
}

export function getProject(id: string) {
  return apiRequest<Project>(
    `${BASE}/${encodeURIComponent(id)}`,
    { method: "GET" },
  );
}

export function createProject(
  data: ProjectCreate,
) {
  return csrfRequest<Project>(
    BASE,
    "POST",
    data,
  );
}

export function updateProject(
  id: string,
  data: ProjectCreate,
) {
  return csrfRequest<Project>(
    `${BASE}/${encodeURIComponent(id)}`,
    "PUT",
    data,
  );
}


export function updateProjectStatus(
  id: string,
  status: ProjectStatus,
  endDate: string | null = null,
  completionDetails?: string | null,
) {
  return csrfRequest<Project>(
    `${BASE}/${encodeURIComponent(id)}/status`,
    "PATCH",
    {
      status,
      end_date: endDate,
      ...(completionDetails !== undefined
        ? { completion_details: completionDetails }
        : {}),
    },
  );
}

export function updateProjectVisibility(
  id: string,
  isPublic: boolean,
) {
  return csrfRequest<Project>(
    `${BASE}/${encodeURIComponent(id)}/visibility`,
    "PATCH",
    {
      is_public: isPublic,
    },
  );
}

export function getPublicProjects() {
  return apiRequest<PublicProject[]>(
    `${BASE}/public`,
    { method: "GET" },
  );
}
