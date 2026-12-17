import { client } from './client';
import {
  ChatbotFlow,
  CreateFlowRequest,
  UpdateFlowRequest,
  Chatbot,
  CreateChatbotRequest,
  UpdateChatbotRequest,
  FlowSession,
  ChatbotOrigin,
  FlowSource,
  TestFlowRequest,
  FlowTestResponse,
  FlowTemplate,
} from '../types/flow.types';

// ============================================================================
// Flow Management APIs
// ============================================================================

export const chatbotAPI = {
  // ──────────────────────────────────────────────────────────────────────────
  // Flow CRUD Operations
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Get all flows for the current user
   * @param type - Filter by flow source type, or 'all' for all flows
   */
  getFlows: (type: FlowSource | 'all' = 'all') =>
    client.get('/api/chatFlow/get_flows_beta', {
      params: { type },
    }),

  /**
   * Get a single flow by ID
   * @param id - Flow database ID
   */
  getFlow: (id: string) =>
    client.get(`/api/chatFlow/get_flows_beta`, {
      params: { type: 'all' },
    }).then((response) => {
      // Filter the specific flow from the response
      const flows = response.data?.data || [];
      const flow = flows.find((f: ChatbotFlow) => f.flow_id === id);
      return {
        ...response,
        data: {
          ...response.data,
          data: flow,
        },
      };
    }),

  /**
   * Create a new flow
   * @param data - Flow creation data
   */
  createFlow: (data: CreateFlowRequest) =>
    client.post('/api/chatFlow/insert_flow_beta', data),

  /**
   * Update an existing flow
   * @param id - Flow ID (flow_id)
   * @param data - Flow update data
   */
  updateFlow: (id: string, data: UpdateFlowRequest) =>
    client.post('/api/chatFlow/insert_flow_beta', {
      flow_id: id,
      ...data,
    }),

  /**
   * Delete a flow
   * @param id - Flow database ID
   */
  deleteFlow: (id: number) =>
    client.post('/api/chatFlow/del_flow_beta', { id }),

  /**
   * Test a flow with sample data
   * @param id - Flow ID
   * @param testData - Test data including sender info and message
   */
  testFlow: (id: string, testData: TestFlowRequest['testData']) =>
    client.post<FlowTestResponse>('/api/chatFlow/test_flow', {
      flow_id: id,
      testData,
    }),

  // ──────────────────────────────────────────────────────────────────────────
  // Chatbot Instance Management
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Get all chatbot instances
   * @param type - Filter by source type
   */
  getChatbots: (type?: FlowSource) =>
    client.get('/api/chatbot/get_beta_chatbots', {
      params: { type },
    }),

  /**
   * Create a new chatbot instance
   * @param data - Chatbot creation data
   */
  createChatbot: (data: CreateChatbotRequest) =>
    client.post('/api/chatbot/add_beta_chatbot', data),

  /**
   * Update chatbot status (active/inactive)
   * @param id - Chatbot database ID
   * @param status - Active status
   */
  updateChatbotStatus: (id: number, status: boolean) =>
    client.post('/api/chatbot/change_beta_bot_status', {
      id,
      status,
    }),

  /**
   * Update a chatbot's title and/or linked flow
   * @param data - Chatbot id, new title and flow reference
   */
  updateChatbot: (data: { id: number; title: string; flow: { flow_id: string } }) =>
    client.post('/api/chatbot/update_beta_chatbot', data),

  /**
   * Delete a chatbot instance
   * @param id - Chatbot database ID
   */
  deleteChatbot: (id: number) =>
    client.post('/api/chatbot/del_beta_chatbot', { id }),

  // ──────────────────────────────────────────────────────────────────────────
  // Flow Session Management
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Get all flow sessions for a specific flow
   * @param flowId - Flow ID
   */
  getFlowSessions: (flowId: string) =>
    client.post('/api/chatFlow/get_beta_flow_sessions', {
      flow_id: flowId,
    }),

  /**
   * Get flow session for a specific contact
   * @param flowId - Flow ID
   * @param senderMobile - Contact mobile number
   */
  getContactSession: (flowId: string, senderMobile: string) =>
    client.post('/api/chatFlow/session_mine', {
      flow_id: flowId,
      sender_mobile: senderMobile,
    }),

  /**
   * Enable auto-reply for a contact (delete session)
   * @param sessionId - Session database ID
   */
  enableChat: (sessionId: number) =>
    client.post('/api/chatFlow/enable_chat', {
      id: sessionId,
    }),

  /**
   * Disable auto-reply for a contact
   * @param sessionId - Session database ID
   */
  disableChat: (sessionId: number) =>
    client.post('/api/chatFlow/disable_chat', {
      id: sessionId,
    }),

  /**
   * Reset disabled chat status
   * @param sessionId - Session database ID
   */
  resetDisabledChat: (sessionId: number) =>
    client.post('/api/chatFlow/reset_dc_sess', {
      id: sessionId,
    }),

  /**
   * Delete a flow session
   * @param sessionId - Session database ID
   */
  deleteSession: (sessionId: number) =>
    client.post('/api/chatFlow/del_flow_sess', {
      id: sessionId,
    }),

  /**
   * Delete multiple flow sessions
   * @param sessionIds - Array of session database IDs
   */
  deleteMultipleSessions: (sessionIds: number[]) =>
    client.post('/api/chatFlow/del_multiple_flow_sess', {
      ids: sessionIds,
    }),

  // ──────────────────────────────────────────────────────────────────────────
  // Flow Activity & Origins
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Get flow activity (prevent list and AI list)
   * @param flowId - Flow ID
   */
  getFlowActivity: (flowId: string) =>
    client.post('/api/chatFlow/get_activity', {
      flowId,
    }),

  /**
   * Remove a number from flow activity
   * @param type - Activity type ('AI' or 'DISABLED')
   * @param number - Phone number to remove
   * @param flowId - Flow ID
   */
  removeNumberFromActivity: (
    type: 'AI' | 'DISABLED',
    number: string,
    flowId: string
  ) =>
    client.post('/api/chatFlow/remove_number_from_activity', {
      type,
      number,
      flowId,
    }),

  /**
   * Get available origins (META, QR, Telegram, Instagram)
   */
  getOrigins: () =>
    client.get<{ data: ChatbotOrigin[]; success: boolean }>(
      '/api/chat_flow/get_origians'
    ),

  // ──────────────────────────────────────────────────────────────────────────
  // API Testing & Utilities
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Test API request
   * @param url - API endpoint URL
   * @param body - Request body
   * @param headers - Request headers
   * @param type - HTTP method
   */
  makeApiRequest: (data: {
    url: string;
    body?: any;
    headers?: Record<string, string>;
    type: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  }) =>
    client.post('/api/chatbot/make_request_api', data),

  /**
   * Test MySQL connection and query
   * @param data - MySQL connection and query data
   */
  testMySqlConnection: (data: {
    host: string;
    port: number;
    database: string;
    username: string;
    password: string;
    query: string;
  }) =>
    client.post('/api/chatFlow/try_con', { data }),

  /**
   * Test beta API request
   * @param data - API request configuration
   */
  testBetaRequest: (data: any) =>
    client.post('/api/chatFlow/make_request_try_beta', { data }),

  // ──────────────────────────────────────────────────────────────────────────
  // AI Flow Generation
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Generate flow using AI
   * @param instruction - Natural language instruction
   * @param provider - AI provider (openai, gemini, deepseek)
   * @param model - Model identifier
   * @param apiKey - API key for the provider
   * @param nodeSchemas - Available node schemas
   * @param currentFlow - Current flow data (for edit mode)
   * @param mode - 'create' or 'edit'
   */
  generateFlow: (data: {
    instruction: string;
    provider: { id: 'openai' | 'gemini' | 'deepseek' };
    model: { id: string };
    apiKey: string;
    nodeSchemas: any[];
    currentFlow?: { nodes: any[]; edges: any[] };
    mode: 'create' | 'edit';
  }) =>
    client.post('/api/chatFlow/generate', data),

  // ──────────────────────────────────────────────────────────────────────────
  // Flow Templates
  // ──────────────────────────────────────────────────────────────────────────

  /**
   * Get all flow templates
   */
  getFlowTemplates: () =>
    client.get<{ data: FlowTemplate[]; success: boolean }>(
      '/api/admin/get_flow_templates'
    ),
};

// ============================================================================
// Legacy Flow APIs (for backward compatibility with old chatbot system)
// ============================================================================

export const legacyChatbotAPI = {
  /**
   * Get legacy chatbots
   */
  getChatbots: () =>
    client.get('/api/chatbot/get_chatbot'),

  /**
   * Add legacy chatbot
   */
  addChatbot: (data: {
    title: string;
    chats: string[];
    flow: any;
    for_all: boolean;
    origin?: any;
  }) =>
    client.post('/api/chatbot/add_chatbot', data),

  /**
   * Update legacy chatbot
   */
  updateChatbot: (data: {
    id: number;
    title: string;
    chats: string[];
    flow: any;
    for_all: boolean;
    origin?: any;
  }) =>
    client.post('/api/chatbot/update_chatbot', data),

  /**
   * Change legacy chatbot status
   */
  changeBotStatus: (id: number, status: boolean) =>
    client.post('/api/chatbot/change_bot_status', { id, status }),

  /**
   * Delete legacy chatbot
   */
  deleteChatbot: (id: number) =>
    client.post('/api/chatbot/del_chatbot', { id }),

  /**
   * Get legacy flows
   */
  getFlows: () =>
    client.get('/api/chatFlow/get_mine'),

  /**
   * Add legacy flow
   */
  addFlow: (data: {
    title: string;
    nodes: any[];
    edges: any[];
    flowId: string;
  }) =>
    client.post('/api/chatFlow/add_new', data),

  /**
   * Get flow by flow ID
   */
  getFlowById: (flowId: string) =>
    client.post('/api/chatFlow/get_by_flow_id', { flowId }),

  /**
   * Delete legacy flow
   */
  deleteFlow: (id: number, flowId: string) =>
    client.post('/api/chatFlow/del_flow', { id, flowId }),
};
