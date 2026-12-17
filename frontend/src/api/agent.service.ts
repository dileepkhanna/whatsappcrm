import { client } from './client';

export interface Agent {
  id: number;
  uid: string;
  name: string;
  email: string;
  mobile?: string;
  status: 'online' | 'offline' | 'busy';
  allow_send: boolean;
  allow_mask: boolean;
  active: boolean;
  last_login?: string;
  created_at: string;
}

export interface AgentChat {
  id: number;
  uid: string;
  agent_id: number;
  chat_id: string;
  sender_name: string;
  sender_mobile: string;
  last_message: string;
  unread_count: number;
  created_at: string;
}

export interface AgentLoginData {
  email: string;
  password: string;
}

export const agentAPI = {
  getMyAgents: () =>
    client.get<{ success: boolean; data: Agent[] }>('/api/agent/get_my_agents'),

  addAgent: (data: { name: string; email: string; password: string; mobile?: string }) =>
    client.post('/api/agent/add_agent', data),

  deleteAgent: (agentId: number) =>
    client.post('/api/agent/del_agent', { id: agentId }),

  changeAgentActiveness: (agentId: number, active: boolean) =>
    client.post('/api/agent/change_agent_activeness', { id: agentId, active }),

  changeAgentAllowSend: (agentId: number, allowSend: boolean) =>
    client.post('/api/agent/change_status_allow_send', { id: agentId, allow_send: allowSend }),

  changeAgentMask: (agentId: number, allowMask: boolean) =>
    client.post('/api/agent/change_status_mask', { id: agentId, allow_mask: allowMask }),

  getAgentChats: (agentId: number) =>
    client.post('/api/agent/get_agent_chats_owner', { agent_id: agentId }),

  agentLogin: (data: AgentLoginData) =>
    client.post('/api/agent/login', data),

  agentLogout: () =>
    client.post('/api/agent/logout'),

  autoAgentLogin: () =>
    client.post('/api/agent/auto_agent_login'),
};
