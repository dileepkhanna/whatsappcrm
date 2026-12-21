import { client } from './client';

const B = '/api/voice_call';

export type VcLang = 'en' | 'te';

export interface VcAgent {
  agent_id: string;
  name: string;
  business_context: string;
  goal: string;
  questions: string[];
  greeting_en: string | null;
  greeting_te: string | null;
  default_language: VcLang;
  tone: string;
  max_duration_sec: number;
}

export interface VcCampaign {
  campaign_id: string;
  title: string;
  agent_id: string;
  status: 'draft' | 'running' | 'paused' | 'stopped' | 'done';
  auto_mode: number;
  auto_delay_sec: number;
  window_days: string;
  window_start: string;
  window_end: string;
  timezone: string;
  country_code: string;
  max_concurrent: number;
  max_attempts: number;
  retry_gap_min: number;
  call_gap_sec: number;
  pause_reason: string | null;
  stats?: {
    leads: number;
    queued: number;
    calling: number;
    retry: number;
    done: number;
    failed: number;
    dnc: number;
    calls: number;
    answered: number;
    interested: number;
    minutes: number;
  };
}

export interface VcLead {
  id: number;
  campaign_id: string;
  name: string | null;
  phone_e164: string;
  email: string | null;
  source: string;
  language: VcLang | null;
  status: string;
  outcome: string | null;
  attempts: number;
  next_attempt_at: string | null;
  createdAt: string;
}

export interface VcSource {
  source: 'meta' | 'google' | 'webhook';
  url: string;
  verify_token?: string;
  campaign_id: string | null;
  default_language: VcLang | null;
  google_key: string;
  meta_page_token_set: boolean;
}

export interface VcCall {
  id: number;
  call_id: string;
  campaign_id: string | null;
  is_test: number;
  to_number: string;
  status: string;
  language: VcLang | null;
  duration_sec: number | null;
  billed_minutes: number | null;
  summary: string | null;
  outcome: string | null;
  error: string | null;
  startedAt: string;
  lead_name: string | null;
}

export interface VcTranscriptLine {
  role: 'assistant' | 'user';
  text: string;
  lang: VcLang;
  t: number;
}

export interface VcAdminSettings {
  call_provider: 'twilio' | 'plivo';
  voice_provider: 'elevenlabs' | 'plivo';
  conversation_engine: 'builtin' | 'eleven_agent';
  eleven_agent_llm: string;
  plivo_voice_en: string;
  plivo_voice_te: string;
  plivo_auth_id: string;
  plivo_auth_token: string;
  plivo_auth_token_set: boolean;
  plivo_numbers: string[];
  twilio_account_sid: string;
  twilio_auth_token: string;
  twilio_auth_token_set: boolean;
  twilio_numbers: string[];
  openrouter_api_key: string;
  openrouter_api_key_set: boolean;
  openrouter_model: string;
  eleven_api_key: string;
  eleven_api_key_set: boolean;
  eleven_voice_te: string;
  eleven_voice_en: string;
  eleven_tts_model_en: string;
  eleven_tts_model_te: string;
  eleven_stt_model: string;
  global_max_concurrent: number;
}

export const voiceCallAPI = {
  // admin
  getAdminSettings: () => client.get(`${B}/admin/settings`),
  saveAdminSettings: (data: Record<string, unknown>) =>
    client.post(`${B}/admin/settings`, data),
  testAdminSettings: (provider?: 'twilio' | 'plivo' | 'plivo_voice' | 'openrouter' | 'elevenlabs' | 'eleven_agent') =>
    client.post(`${B}/admin/settings/test`, provider ? { provider } : {}),
  getAdminOverview: () => client.get(`${B}/admin/overview`),
  getUserNumbers: (q?: string) => client.get(`${B}/admin/user_numbers`, { params: q ? { q } : {} }),
  setUserNumber: (uid: string, phone: string) => client.post(`${B}/admin/user_numbers`, { uid, phone }),

  // my calling number (user)
  getMyNumber: () => client.get(`${B}/my_number`),
  saveMyNumber: (phone: string) => client.post(`${B}/my_number`, { phone }),

  // agents
  getAgents: () => client.get(`${B}/agents`),
  createAgent: (data: Partial<VcAgent>) => client.post(`${B}/agents`, data),
  updateAgent: (data: Partial<VcAgent>) => client.post(`${B}/agents/update`, data),
  deleteAgent: (agent_id: string) => client.post(`${B}/agents/delete`, { agent_id }),
  duplicateAgent: (agent_id: string) => client.post(`${B}/agents/duplicate`, { agent_id }),
  previewAgent: (data: Record<string, unknown>) => client.post(`${B}/agents/preview`, data),
  testCall: (agent_id: string, language: VcLang | '', phone?: string) =>
    client.post(`${B}/agents/test_call`, phone ? { agent_id, language, phone } : { agent_id, language }),

  // campaigns
  getCampaigns: () => client.get(`${B}/campaigns`),
  createCampaign: (data: Record<string, unknown>) => client.post(`${B}/campaigns`, data),
  updateCampaign: (data: Record<string, unknown>) => client.post(`${B}/campaigns/update`, data),
  campaignAction: (action: 'start' | 'pause' | 'resume' | 'stop' | 'delete', campaign_id: string) =>
    client.post(`${B}/campaigns/${action}`, { campaign_id }),

  // leads
  getLeads: (params: Record<string, unknown>) => client.get(`${B}/leads`, { params }),
  addLead: (data: Record<string, unknown>) => client.post(`${B}/leads/add`, data),
  importCsv: (form: FormData) =>
    client.post(`${B}/leads/import_csv`, form, { headers: { 'Content-Type': 'multipart/form-data' } }),
  importPhonebook: (data: Record<string, unknown>) => client.post(`${B}/leads/import_phonebook`, data),
  deleteLeads: (ids: number[]) => client.post(`${B}/leads/delete`, { ids }),

  // sources
  getSources: () => client.get(`${B}/sources`),
  updateSource: (data: Record<string, unknown>) => client.post(`${B}/sources/update`, data),
  regenSource: (source: string) => client.post(`${B}/sources/regen_token`, { source }),

  // calls
  getCalls: (params: Record<string, unknown>) => client.get(`${B}/calls`, { params }),
  getCall: (callId: string) => client.get(`${B}/calls/${callId}`),
  exportCalls: (params: Record<string, unknown>) =>
    client.get(`${B}/calls_export`, { params, responseType: 'blob' }),

  getDashboard: (campaign_id?: string) =>
    client.get(`${B}/dashboard`, { params: campaign_id ? { campaign_id } : {} }),

  getCallsDaily: () => client.get(`${B}/calls_daily`),

  // dnc + usage
  getDnc: () => client.get(`${B}/dnc`),
  addDnc: (data: Record<string, unknown>) => client.post(`${B}/dnc/add`, data),
  removeDnc: (id: number) => client.post(`${B}/dnc/remove`, { id }),
  getUsage: () => client.get(`${B}/usage`),

  // phonebooks (existing endpoint, read only)
  getPhonebooks: () => client.get('/api/phonebook/get_by_uid'),
};
