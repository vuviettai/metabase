import { useCallback, useEffect, useState } from "react";

import { buildListUrl, requestJson } from "./api";
import { getLoadErrorMessage } from "./errors";
import type { FetchState, PaginatedResponse } from "./types";

export const useCategoryRows = <T>(
  endpoint: string,
  params: { query: string; limit: number; offset: number },
): FetchState<T> => {
  const [rows, setRows] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { query, limit, offset } = params;

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await requestJson<T[] | PaginatedResponse<T>>(
        buildListUrl(endpoint, { query, limit, offset }),
      );
      if (Array.isArray(data)) {
        setRows(data);
        setTotal(data.length);
      } else {
        setRows(data.data ?? []);
        setTotal(data.total ?? 0);
      }
    } catch {
      setError(getLoadErrorMessage());
    } finally {
      setLoading(false);
    }
  }, [endpoint, limit, offset, query]);

  useEffect(() => {
    let isUnmounted = false;

    const loadRows = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await requestJson<T[] | PaginatedResponse<T>>(
          buildListUrl(endpoint, { query, limit, offset }),
        );

        if (!isUnmounted) {
          if (Array.isArray(data)) {
            setRows(data);
            setTotal(data.length);
          } else {
            setRows(data.data ?? []);
            setTotal(data.total ?? 0);
          }
        }
      } catch {
        if (!isUnmounted) {
          setError(getLoadErrorMessage());
        }
      } finally {
        if (!isUnmounted) {
          setLoading(false);
        }
      }
    };

    void loadRows();

    return () => {
      isUnmounted = true;
    };
  }, [endpoint, limit, offset, query]);

  return {
    rows,
    total,
    loading,
    error,
    reload,
  };
};
