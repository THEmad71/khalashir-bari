
export type DonationCategory =
  | "general"
  | "education"
  | "health"
  | "relief"
  | "community_development"
  | "other";

export type PaymentMethod =
  | "cash"
  | "mobile_banking"
  | "bank_transfer"
  | "other";

export type VerificationStatus =
  | "pending"
  | "verified"
  | "rejected";

export interface DonationCreate {
  donor_name: string;
  donor_phone: string | null;

  is_anonymous: boolean;
  publish_donor_name: boolean;

  amount: string;
  category: DonationCategory;
  payment_method: PaymentMethod;

  transaction_id: string | null;
  donation_date: string;
  notes: string | null;
}

export interface Donation extends DonationCreate {
  id: string;
  currency: string;
  receipt_number: string;
  recorded_by: string;

  verification_status: VerificationStatus;
  verified_by: string | null;
  verified_at: string | null;

  ledger_transaction_id: string | null;

  is_voided: boolean;
  voided_at: string | null;
  voided_by: string | null;
  void_reason: string | null;

  created_at: string;
  updated_at: string;
}

export interface DonationListResponse {
  items: Donation[];
  total: number;
  page: number;
  page_size: number;
}

export interface DonationSummary {
  pending_count: number;
  pending_amount: string;

  verified_count: number;
  verified_amount: string;

  rejected_count: number;
  rejected_amount: string;

  currency: string;
}

export interface DonationFilters {
  page?: number;
  page_size?: number;
  search?: string;
  verification_status?: VerificationStatus;
  include_voided?: boolean;
}
