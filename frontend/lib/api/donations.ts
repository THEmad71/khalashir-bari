
import { apiRequest, ApiError } from "./client";

import {
  getCsrfToken,
  clearCsrfToken,
} from "./csrf";

import type {
  Donation,
  DonationCreate,
  DonationFilters,
  DonationListResponse,
  DonationSummary,
} from "@/types/donation";

const DONATIONS_BASE = "/api/v1/donations";

// Create donation
export async function createDonation(
  payload: DonationCreate,
): Promise<Donation> {
  const csrfToken = await getCsrfToken(true);

  try {
    return await apiRequest<Donation>(
      DONATIONS_BASE,
      {
        method: "POST",
        headers: {
          "X-CSRF-Token": csrfToken,
        },
        json: payload,
      },
    );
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

// Get donation records
export async function getDonations(
  filters: DonationFilters = {},
): Promise<DonationListResponse> {
  const params = new URLSearchParams();

  if (filters.page !== undefined) {
    params.set("page", String(filters.page));
  }

  if (filters.page_size !== undefined) {
    params.set(
      "page_size",
      String(filters.page_size),
    );
  }

  if (filters.search?.trim()) {
    params.set("search", filters.search.trim());
  }

  if (filters.verification_status) {
    params.set(
      "verification_status",
      filters.verification_status,
    );
  }

  if (filters.include_voided !== undefined) {
    params.set(
      "include_voided",
      String(filters.include_voided),
    );
  }

  const query = params.toString();

  const path = query
    ? `${DONATIONS_BASE}?${query}`
    : DONATIONS_BASE;

  return apiRequest<DonationListResponse>(
    path,
    {
      method: "GET",
    },
  );
}

// Get individual donation
export async function getDonation(
  donationId: string,
): Promise<Donation> {
  return apiRequest<Donation>(
    `${DONATIONS_BASE}/${encodeURIComponent(donationId)}`,
    {
      method: "GET",
    },
  );
}

// Get donation summary
export async function getDonationSummary():
  Promise<DonationSummary> {
  return apiRequest<DonationSummary>(
    `${DONATIONS_BASE}/summary`,
    {
      method: "GET",
    },
  );
}
export async function voidDonation(
  donationId: string,
  reason: string,
): Promise<Donation> {
  const csrfToken = await getCsrfToken(true);

  try {
    return await apiRequest<Donation>(
      `${DONATIONS_BASE}/${encodeURIComponent(donationId)}/void`,
      {
        method: "POST",
        headers: {
          "X-CSRF-Token": csrfToken,
        },
        json: {
          reason: reason.trim(),
        },
      },
    );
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

export async function rejectDonation(
  donationId: string,
  reason: string,
): Promise<Donation> {
  const csrfToken = await getCsrfToken(true);

  try {
    return await apiRequest<Donation>(
      `${DONATIONS_BASE}/${encodeURIComponent(donationId)}/verify`,
      {
        method: "POST",
        headers: {
          "X-CSRF-Token": csrfToken,
        },
        json: {
          decision: "reject",
          reason: reason.trim(),
        },
      },
    );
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
export interface PostingPreview {
  success: boolean;
  amount: string;
  receiving_account: string;
  income_account: string;
  message: string;
}

export async function previewDonationPosting(
  donationId: string,
): Promise<PostingPreview> {
  const csrfToken = await getCsrfToken(true);

  return apiRequest<PostingPreview>(
    `${DONATIONS_BASE}/${encodeURIComponent(donationId)}/posting-preview`,
    {
      method: "POST",
      headers: {
        "X-CSRF-Token": csrfToken,
      },
    },
  );
}

export async function verifyDonation(
  donationId: string,
): Promise<Donation> {
  const csrfToken = await getCsrfToken(true);

  try {
    return await apiRequest<Donation>(
      `${DONATIONS_BASE}/${encodeURIComponent(donationId)}/verify`,
      {
        method: "POST",
        headers: {
          "X-CSRF-Token": csrfToken,
        },
        json: {
          decision: "verify",
        },
      },
    );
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
