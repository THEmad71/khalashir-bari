
import { apiRequest } from "./client";

export interface DashboardActivity {
  id: string;
  type: string;
  action: string;
  title: string;
  description: string;
  amount: string | null;
  status: string;
  date: string;
  reason?: string | null;
  reference_number?: string;
}

export interface DashboardActivitiesResponse {
  items: DashboardActivity[];
  total: number;
}

export async function getDashboardActivities(
  limit = 10,
): Promise<DashboardActivitiesResponse> {
  return apiRequest<DashboardActivitiesResponse>(
    `/api/v1/dashboard/activities?limit=${limit}`,
    {
      method: "GET",
    },
  );
}
