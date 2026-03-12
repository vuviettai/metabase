import { type ApiErrorPayload, formatErrorPayload } from "./errors";

export const requestJson = async <T>(
  url: string,
  init?: RequestInit,
): Promise<T> => {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...init,
  });

  if (!response.ok) {
    let payload: ApiErrorPayload | null = null;

    try {
      payload = (await response.json()) as ApiErrorPayload;
    } catch {
      payload = null;
    }

    if (payload) {
      throw new Error(formatErrorPayload(payload));
    }

    throw new Error(`Request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
};

export const buildListUrl = (
  endpoint: string,
  params: { query: string; limit: number; offset: number },
) => {
  const searchParams = new URLSearchParams();

  if (params.query.trim()) {
    searchParams.set("query", params.query.trim());
  }

  searchParams.set("limit", String(params.limit));
  searchParams.set("offset", String(params.offset));

  return `${endpoint}?${searchParams.toString()}`;
};
