
import { apiRequest, ApiError } from "./client";

import {
  getCsrfToken,
  clearCsrfToken,
} from "./csrf";

export interface OrganizationSettingsUpdate {
  name_bn: string;
  name_en: string;
  about_bn: string | null;
  address: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  facebook_url: string | null;
  donation_instructions: string | null;
}

export interface OrganizationSettings
  extends OrganizationSettingsUpdate {
  updated_at: string;
}

export type PublicOrganization =
  OrganizationSettingsUpdate;

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  message: string;
}

const BASE = "/api/v1/settings";

async function csrfRequest<T>(
  path: string,
  method: "PUT" | "POST",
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

export function getOrganizationSettings() {
  return apiRequest<OrganizationSettings>(
    BASE,
    {
      method: "GET",
    },
  );
}

export function updateOrganizationSettings(
  data: OrganizationSettingsUpdate,
) {
  return csrfRequest<OrganizationSettings>(
    BASE,
    "PUT",
    data,
  );
}

export function getPublicOrganization() {
  return apiRequest<PublicOrganization>(
    "/api/v1/public/organization",
    {
      method: "GET",
    },
  );
}

export async function changePassword(
  data: ChangePasswordRequest,
) {
  const result =
    await csrfRequest<ChangePasswordResponse>(
      `${BASE}/change-password`,
      "POST",
      data,
    );

  clearCsrfToken();

  return result;
}
