import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

/** Wrap a page in the providers it needs (react-query without retries, router). */
export const renderPage = (ui: ReactElement) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
      <Toaster />
    </QueryClientProvider>,
  );
};

/** Shape of an axios response as the pages read it. */
export const ok = (data: unknown, extra: Record<string, unknown> = {}) => ({ data: { success: true, data, ...extra } });
export const blocked = (msg = 'Your plan does not include AI Phone Calling') => ({ data: { success: false, msg } });
