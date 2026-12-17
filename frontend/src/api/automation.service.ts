import { client } from './client';

export interface AutomationFlow {
  id: number;
  name: string;
  description?: string;
  flow_id: string;
  status?: 'active' | 'draft' | 'inactive';
  trigger_type?: 'keyword' | 'button' | 'menu' | 'manual' | 'webhook_automation';
  trigger_value?: string;
  flow_data?: any;
  data?: any;  // Beta flows use 'data' field
  source?: 'wa_chatbot' | 'webhook_flow' | 'webhook_automation' | 'telegram_chatbot' | 'instagram_chatbot' | 'instagram_comment';
  is_active?: boolean;  // Beta flows use is_active
  createdAt?: string;  // Beta flows use createdAt (camelCase)
  updatedAt?: string;  // Beta flows use updatedAt (camelCase)
  created_at?: string;  // Legacy flows use created_at (snake_case)
  updated_at?: string;  // Legacy flows use updated_at (snake_case)
  stats?: {
    sent: number;
    delivered: number;
    read: number;
    completed: number;
  };
}

export interface CreateFlowData {
  name: string;
  description?: string;
  flow_id?: string;
  trigger_type: string;
  trigger_value?: string;
  status?: string;
  flow_data?: any;
  source?: string;
}

export interface FlowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: any;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

export interface FlowSession {
  id: number;
  uid: string;
  flow_id: string;
  sender_mobile: string;
  data: any;
  created_at: string;
  updated_at: string;
}

export const automationAPI = {
  // ========================================
  // Beta Flow APIs (New Node-Based System)
  // ========================================
  
  // Get all beta flows
  getBetaFlows: (type: string = 'all') => {
    return client.get('/api/chat_flow/get_flows_beta', { params: { type } });
  },

  // Insert/Update beta flow
  insertFlowBeta: (data: { name: string; flow_id: string; data: any; source: string }) => {
    return client.post('/api/chat_flow/insert_flow_beta', data);
  },

  // Delete beta flow
  deleteFlowBeta: (id: number) => {
    return client.post('/api/chat_flow/del_flow_beta', { id });
  },

  // Get flow sessions
  getBetaFlowSessions: (flow_id: string) => {
    return client.post('/api/chat_flow/get_beta_flow_sessions', { flow_id });
  },

  // Get session for specific mobile
  getSessionMine: (flow_id: string, sender_mobile: string) => {
    return client.post('/api/chat_flow/session_mine', { flow_id, sender_mobile });
  },

  // Enable chat (remove session)
  enableChat: (id: number) => {
    return client.post('/api/chat_flow/enable_chat', { id });
  },

  // Disable chat
  disableChat: (id: number) => {
    return client.post('/api/chat_flow/disable_chat', { id });
  },

  // Delete flow session
  deleteFlowSession: (id: number) => {
    return client.post('/api/chat_flow/del_flow_sess', { id });
  },

  // Delete multiple flow sessions
  deleteMultipleFlowSessions: (ids: number[]) => {
    return client.post('/api/chat_flow/del_multiple_flow_sess', { ids });
  },

  // Reset disabled chat session
  resetDisabledChat: (id: number) => {
    return client.post('/api/chat_flow/reset_dc_sess', { id });
  },

  // ========================================
  // Test & Validation APIs
  // ========================================
  
  // Test HTTP request
  testRequest: (data: any) => {
    return client.post('/api/chat_flow/make_request_try_beta', { data });
  },

  // Test MySQL connection
  testMySQLConnection: (data: any) => {
    return client.post('/api/chat_flow/try_con', { data });
  },

  // ========================================
  // Origins & Instances APIs
  // ========================================
  
  // Get available origins (Meta, QR, Telegram, Instagram)
  getOrigins: () => {
    return client.get('/api/chat_flow/get_origians');
  },

  // ========================================
  // AI Flow Generation API
  // ========================================
  
  generateFlow: (data: {
    instruction: string;
    provider: { id: 'openai' | 'gemini' | 'deepseek' | 'openrouter' };
    model: { id: string };
    apiKey: string;
    nodeSchemas: any[];
    currentFlow?: { nodes: any[]; edges: any[] };
    mode: 'create' | 'edit';
  }) => {
    // AI generation (especially free-tier OpenRouter models) can take 60-120s.
    // Override the global client timeout for this specific call.
    return client.post('/api/chat_flow/generate', data, { timeout: 150000 });
  },

  // ── AI Flow Builder saved settings (provider, model, API key) ──
  getAiSettings: () => client.get('/api/ai_settings/get'),
  saveAiSettings: (data: { provider: string; model: string; custom_model: string; api_key: string }) =>
    client.post('/api/ai_settings/save', data),
  clearAiSettings: () => client.post('/api/ai_settings/clear', {}),

  // ========================================
  // Legacy Automation APIs
  // ========================================
  
  // Get all flows
  getFlows: () => {
    return client.get('/api/automation/flows');
  },

  // Get single flow
  getFlow: (id: number) => {
    return client.get(`/api/automation/flows/${id}`);
  },

  // Create flow
  createFlow: (data: CreateFlowData) => {
    return client.post('/api/automation/flows', data);
  },

  // Update flow
  updateFlow: (id: number, data: Partial<CreateFlowData>) => {
    return client.put(`/api/automation/flows/${id}`, data);
  },

  // Delete flow
  deleteFlow: (id: number) => {
    return client.delete(`/api/automation/flows/${id}`);
  },

  // Toggle flow status
  toggleFlowStatus: (id: number, status: string) => {
    return client.patch(`/api/automation/flows/${id}/status`, { status });
  },

  // Get flow stats
  getFlowStats: (id: number) => {
    return client.get(`/api/automation/flows/${id}/stats`);
  },

  // Sync flows from Meta
  syncFlows: () => {
    return client.post('/api/automation/flows/sync');
  },

  // Test flow
  testFlow: (id: number, phoneNumber: string) => {
    return client.post(`/api/automation/flows/${id}/test`, { phoneNumber });
  },
};
