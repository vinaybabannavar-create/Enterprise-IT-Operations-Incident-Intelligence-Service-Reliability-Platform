import { useQuery } from '@tanstack/react-query';

export const LIVE_POLL_INTERVAL_MS = 10_000;

/**
 * Wrapper around TanStack Query that polls every 10 seconds for live operational views.
 */
export function usePollingQuery(queryKey, queryFn, options = {}) {
  return useQuery({
    queryKey,
    queryFn,
    refetchInterval: LIVE_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    ...options
  });
}
