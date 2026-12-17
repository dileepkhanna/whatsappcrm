import { client } from './client';

export const webhookAPI = {
  getWebhooks: () =>
    client.get('/api/webhook/get_webhooks'),

  addWebhook: (data: {
    name: string;
    description?: string;
    events?: string[];
    secret?: string;
  }) => client.post('/api/webhook/add_webhook', data),

  updateWebhook: (data: {
    webhook_id: string;
    name?: string;
    description?: string;
    events?: string[];
    secret?: string;
    active?: boolean;
  }) => client.post('/api/webhook/update_webhook', data),

  toggleWebhook: (webhook_id: string) =>
    client.post('/api/webhook/toggle_webhook', { webhook_id }),

  deleteWebhook: (webhook_id: string) =>
    client.post('/api/webhook/delete_webhook', { webhook_id }),

  getWebhookLogs: (params?: { webhook_id?: string; status?: string; page?: number; limit?: number }) =>
    client.get('/api/webhook/get_webhook_logs', { params }),

  getWebhookLog: (id: number) =>
    client.get(`/api/webhook/get_webhook_log/${id}`),

  deleteWebhookLogs: (data?: { webhook_id?: string; ids?: number[] }) =>
    client.post('/api/webhook/delete_webhook_logs', data || {}),
};
