import { client } from './client';

export interface InstagramAccount {
  id: number;
  uid: string;
  username: string;
  account_id: string;
  page_id: string;
  page_name: string;
  access_token?: string;
  is_active: boolean;
  created_at: string;
}

export interface InstaDMBot {
  id: number;
  uid: string;
  title: string;
  account_id: string;
  flow_id: string;
  active: boolean;
  created_at: string;
}

export interface InstaCommentRule {
  id: number;
  uid: string;
  title: string;
  account_id: string;
  trigger_words: string[];
  dm_template: string;
  flow_id?: string;
  active: boolean;
  created_at: string;
}

export interface InstaAuthResponse {
  success: boolean;
  auth_url?: string;
  msg?: string;
}

export const instagramAPI = {
  getAccounts: () =>
    client.get<{ success: boolean; data: InstagramAccount[] }>('/api/insta/accounts'),

  getAuthUrl: () =>
    client.post<InstaAuthResponse>('/api/insta/auth-url'),

  deleteAccount: (accountId: number) =>
    client.post('/api/insta/delete-account', { id: accountId }),

  sendMessage: (data: { account_id: string; recipient_id: string; message: string }) =>
    client.post('/api/insta/send', data),

  getDMBots: () =>
    client.get<{ success: boolean; data: InstaDMBot[] }>('/api/insta/accounts'),

  addDMBot: (data: { title: string; account_id: string; flow_id: string }) =>
    client.post('/api/insta/auth-url', data),

  deleteDMBot: (botId: number) =>
    client.post('/api/insta/delete-account', { id: botId }),

  getCommentRules: () =>
    client.get<{ success: boolean; data: InstaCommentRule[] }>('/api/insta/accounts'),

  addCommentRule: (data: {
    title: string;
    account_id: string;
    trigger_words: string[];
    dm_template: string;
    flow_id?: string;
  }) => client.post('/api/insta/auth-url', data),

  deleteCommentRule: (ruleId: number) =>
    client.post('/api/insta/delete-account', { id: ruleId }),
};
