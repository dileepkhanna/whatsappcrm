import { useQuery } from '@tanstack/react-query';
import { client } from '../api/client';

export interface SiteSettings {
  app_name: string;
  page_title?: string;
  logo: string;
  favicon?: string;
  meta_description?: string;
  currency_code: string;
  currency_symbol: string;
  rtl?: number | boolean;
  // Add other fields as needed
}

export const useSiteSettings = () => {
  return useQuery<SiteSettings>({
    queryKey: ['site-settings'],
    queryFn: async () => {
      const response = await client.get('/api/web/get_web_public');
      return response.data.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
  });
};
