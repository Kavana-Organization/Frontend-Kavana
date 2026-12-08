'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { RateLimitNotice } from '@/components/shared/rate-limit-notice';
import { IdleLogout } from '@/components/shared/idle-logout';
import { SessionRefresh } from '@/components/shared/session-refresh';
import { useAuthStore } from '@/store/auth-store';

function AuthHydration({ children }) {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return children;
}

export function Providers({ children }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,
            gcTime: 10 * 60 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthHydration>
        <RateLimitNotice />
        <IdleLogout />
        <SessionRefresh />
        {children}
        <Toaster position="bottom-center" offset={24} />
      </AuthHydration>
    </QueryClientProvider>
  );
}
