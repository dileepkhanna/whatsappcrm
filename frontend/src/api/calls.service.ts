import { client } from './client';

export interface CallBot {
  id: number;
  uid: string;
  name: string;
  phone_number: string;
  flow_id: string;
  status: 'active' | 'inactive';
  created_at: string;
}

export interface CallFlow {
  id: number;
  uid: string;
  name: string;
  flow_id: string;
  status: string;
  created_at: string;
}

export interface Broadcast {
  id: number;
  uid: string;
  title: string;
  contact_list: string[];
  template_name: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'PAUSED';
  total_contacts: number;
  sent_count: number;
  created_at: string;
}

export interface CallLog {
  id: number;
  uid: string;
  bot_id: number;
  contact_name: string;
  contact_number: string;
  status: 'initiated' | ' ringing' | 'answered' | 'completed' | 'failed';
  duration?: number;
  recording_url?: string;
  created_at: string;
}

export const callsAPI = {
  getCallBots: () =>
    client.get<{ success: boolean; data: CallBot[] }>('/api/wa_call/get_call_bot'),

  addCallBot: (data: { name: string; phone_number: string; flow_id: string }) =>
    client.post('/api/wa_call/add_in_bot', data),

  deleteCallBot: (botId: number) =>
    client.post('/api/wa_call/del_call_bot', { id: botId }),

  changeBotStatus: (botId: number, status: boolean) =>
    client.post('/api/wa_call/change_wa_call_bot_status', { id: botId, status }),

  getFlows: () =>
    client.get<{ success: boolean; data: CallFlow[] }>('/api/wa_call/get_flows'),

  insertFlow: (data: { name: string; flow_id: string; data: any }) =>
    client.post('/api/wa_call/insert_flow', data),

  deleteFlow: (flowId: number) =>
    client.post('/api/wa_call/del_flow', { id: flowId }),

  getBroadcasts: () =>
    client.post<{ success: boolean; data: Broadcast[] }>('/api/wa_call/get_broadcasts', {}),

  createBroadcast: (data: {
    title: string;
    contact_list: string[];
    template_name: string;
  }) => client.post('/api/wa_call/create_broadcast', data),

  deleteBroadcast: (broadcastId: number) =>
    client.post('/api/wa_call/delete_broadcast', { id: broadcastId }),

  pauseBroadcast: (broadcastId: number) =>
    client.post('/api/wa_call/pause_broadcast', { id: broadcastId }),

  getCallLogs: () =>
    client.get<{ success: boolean; data: CallLog[] }>('/api/wa_call/call_logs'),

  bulkDeleteLogs: (logIds: number[]) =>
    client.post('/api/wa_call/bulk_delete', { ids: logIds }),

  startCalling: (broadcastId: number) =>
    client.post('/api/wa_call/start_calling', { broadcast_id: broadcastId }),

  startPermissionRequest: (botId: number) =>
    client.post('/api/wa_call/start_permission_request', { bot_id: botId }),

  checkAndEnableCallPermission: (botId: number) =>
    client.post('/api/wa_call/check_and_enable_call_permission', { bot_id: botId }),

  fetchElVoice: (botId: number) =>
    client.post('/api/wa_call/fetch_el_voice', { bot_id: botId }),
};
