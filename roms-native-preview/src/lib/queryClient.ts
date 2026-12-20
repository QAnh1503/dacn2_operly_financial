import { QueryClient } from '@tanstack/react-query';

/**
 * Shared TanStack Query client.
 *
 * - staleTime: dữ liệu được xem là mới trong 2 phút.
 * - gcTime: cache không được sử dụng sẽ được giữ tối đa 10 phút.
 * - retry: thử lại query tối đa 1 lần khi thất bại.
 * - refetchOnWindowFocus: tắt refetch khi focus cửa sổ,
 *   phù hợp với ứng dụng React Native.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,
      gcTime: 1000 * 60 * 10,
      retry: 1,
      refetchOnWindowFocus: false,
    },

    mutations: {
      retry: 0,
    },
  },
});