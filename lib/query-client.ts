import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Offline-first: never auto-refetch from network
      refetchInterval: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      // Data is always fresh — we only have local storage
      staleTime: Infinity,
      gcTime: Infinity,
      // No retries since there's no server to retry against
      retry: false,
      // Don't throw on errors — let UI handle gracefully
      throwOnError: false,
      // Pause queries when offline (prevents unnecessary errors)
      networkMode: 'always',
    },
    mutations: {
      retry: false,
      networkMode: 'always',
    },
  },
});
