import { useState, useCallback } from 'react';

/**
 * Convenience hook for pull-to-refresh.
 * Usage: const { refreshing, onRefresh } = useRefresh(refetch);
 */
export function useRefresh(refetch: () => void | Promise<void>) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  return { refreshing, onRefresh };
}
