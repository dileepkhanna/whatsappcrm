import { client } from './client';

export interface ApiKeys {
  api_key: string;
  api_secret?: string;
  created_at: string;
}

export interface EmbedKeys {
  embed_key: string;
  embed_token: string;
  created_at: string;
}

export const apiDashboardAPI = {
  generateApiKeys: () =>
    client.post('/api/user/generate_api_keys'),

  getEmbedKeys: () =>
    client.get('/api/user/get_embed_keys'),

  tryJs: (code: string) =>
    client.post('/api/user/try_js', { code }),

  exchangeEmbedToken: (token: string) =>
    client.post('/api/user/exchange_embed_token', { token }),
};
