
const API_BASE_URL =
  process.env.NODE_ENV === "production"
    ? ""
    : (
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        "http://localhost:8000"
      ).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(
    message: string,
    status: number,
    data: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

interface ApiRequestOptions extends RequestInit {
  json?: unknown;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    json,
    headers: customHeaders,
    ...init
  } = options;

  const headers = new Headers(customHeaders);

  headers.set("Accept", "application/json");

  if (json !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        ...init,
        headers,
        credentials: "include",
        cache: "no-store",
        body:
          json !== undefined
            ? JSON.stringify(json)
            : init.body,
      },
    );
  } catch {
    throw new ApiError(
      "Unable to connect to the server.",
      0,
      null,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType =
    response.headers.get("content-type");

  let data: unknown = null;

  if (contentType?.includes("application/json")) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof data.detail === "string"
        ? data.detail
        : `Request failed with status ${response.status}.`;

    throw new ApiError(
      message,
      response.status,
      data,
    );
  }

  return data as T;
}
