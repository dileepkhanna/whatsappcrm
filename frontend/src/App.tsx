import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AppThemeProvider } from './components/common/ThemeProvider';
import BrandingApplier from './components/common/BrandingApplier';
import { router } from './router';
import './App.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      cacheTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppThemeProvider>
        <BrandingApplier />
        <Toaster position="top-right" />
        <RouterProvider router={router} />
      </AppThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
