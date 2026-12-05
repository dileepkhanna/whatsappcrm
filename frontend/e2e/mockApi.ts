import type { Page, Route } from '@playwright/test';

/**
 * In-browser mock of the backend for the voice calling pages. State lives in the
 * returned object so tests can assert what the UI sent and change what comes back.
 */
export type Mode = 'user' | 'admin';

export interface MockState {
  planAllowed: boolean;
  /** make list endpoints return an error (HTTP 500) */
  failLists: boolean;
  /** make list endpoints answer slowly (ms) to see loading states */
  delayMs: number;
  adminSettings: Record<string, any>;
  agents: any[];
  campaigns: any[];
  leads: any[];
  calls: any[];
  dnc: any[];
  sources: any[];
  /** every mutating request the UI sent: [path, body] */
  sent: { path: string; body: any }[];
  /** unmocked /api requests, so a new endpoint is noticed instead of silently ignored */
  unmocked: string[];
}

export const USER = { uid: 'u1', id: 1, name: 'Test User', email: 'user@example.com', role: 'user', contact: 919876543210 };

export const newState = (): MockState => ({
  planAllowed: true,
  failLists: false,
  delayMs: 0,
  adminSettings: {
    twilio_account_sid: 'ACtest123',
    twilio_auth_token: '••••oken',
    twilio_auth_token_set: true,
    twilio_numbers: ['+15550000001'],
    openrouter_api_key: '',
    openrouter_api_key_set: false,
    openrouter_model: 'openai/gpt-4o-mini',
    eleven_api_key: '••••key1',
    eleven_api_key_set: true,
    eleven_voice_en: 'voice-en',
    eleven_voice_te: 'voice-te',
    eleven_tts_model_en: 'eleven_flash_v2_5',
    eleven_tts_model_te: 'eleven_v3',
    eleven_stt_model: 'scribe_v3',
    global_max_concurrent: 5,
  },
  agents: [],
  campaigns: [],
  leads: [],
  calls: [],
  dnc: [],
  sources: [
    { source: 'meta', url: 'https://example.test/api/voice_call/hook/meta/u1/tok-meta', verify_token: 'tok-meta', campaign_id: null, default_language: null, google_key: '', meta_page_token_set: false },
    { source: 'google', url: 'https://example.test/api/voice_call/hook/google/u1/tok-google', campaign_id: null, default_language: null, google_key: 'gk', meta_page_token_set: false },
    { source: 'webhook', url: 'https://example.test/api/voice_call/hook/webhook/u1/tok-hook', campaign_id: null, default_language: null, google_key: '', meta_page_token_set: false },
  ],
  sent: [],
  unmocked: [],
});

export const seedAgent = (over: Record<string, unknown> = {}) => ({
  agent_id: 'ag1', name: 'Sunrise Realty', business_context: 'Plots in Hyderabad', goal: 'Qualify buyers',
  questions: ['Budget?'], greeting_en: null, greeting_te: null, default_language: 'en', tone: 'friendly',
  max_duration_sec: 300, ...over,
});

export const seedCampaign = (over: Record<string, unknown> = {}) => ({
  campaign_id: 'camp1', title: 'Spring Launch', agent_id: 'ag1', status: 'draft', auto_mode: 0, auto_delay_sec: 60,
  window_days: '1,2,3,4,5', window_start: '09:00', window_end: '20:00', timezone: 'Asia/Kolkata', country_code: '91',
  max_concurrent: 1, max_attempts: 2, retry_gap_min: 60, call_gap_sec: 5, pause_reason: null,
  stats: { leads: 0, queued: 0, calling: 0, retry: 0, done: 0, failed: 0, dnc: 0, calls: 0, answered: 0, interested: 0, minutes: 0 },
  ...over,
});

export const seedCall = (over: Record<string, unknown> = {}) => ({
  id: 1, call_id: 'call1', campaign_id: 'camp1', is_test: 0, to_number: '+919876543210', status: 'completed',
  language: 'te', duration_sec: 125, billed_minutes: 3, summary: 'Wants a site visit', outcome: 'interested', error: null,
  startedAt: '2024-01-01T10:00:00Z', lead_name: 'Asha',
  answers: { 'Budget?': '50 lakhs' },
  transcript: [
    { role: 'assistant', text: 'Hello Asha, this is Sunrise Realty.', lang: 'te', t: 0 },
    { role: 'user', text: 'Yes, tell me more.', lang: 'te', t: 4 },
  ],
  ...over,
});

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

const PLAN = { id: 1, title: 'Pro', allow_ai_voice: 1, ai_voice_minutes: 100 };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Install the mock and sign in as a user or admin. Returns the live state object. */
export async function setupMock(page: Page, mode: Mode, opts: { dark?: boolean } = {}): Promise<MockState> {
  const state = newState();

  await page.addInitScript(
    ([role, user, dark]) => {
      localStorage.setItem('wacrm_token', 'e2e-token');
      localStorage.setItem('wacrm_role', role as string);
      localStorage.setItem('wacrm_user', JSON.stringify(user));
      localStorage.setItem('wacrm_dark_mode', String(dark));
    },
    [mode, mode === 'admin' ? { ...USER, role: 'admin', name: 'Admin' } : USER, !!opts.dark] as const,
  );

  // The page talks to its own origin; also keep third-party hosts (fonts, analytics) out of the run.
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)(?!localhost).*/, (route) => {
    const t = route.request().resourceType();
    if (['font', 'stylesheet', 'image', 'script', 'media'].includes(t)) return route.fulfill({ status: 200, body: '' });
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });

  // Realtime: answer the engine.io handshake poll with an empty response so the client stays quiet.
  await page.route('**/socket.io/**', (route) => route.fulfill({ status: 200, contentType: 'text/plain', body: '' }));

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const p = url.pathname;
    const method = req.method();
    let body: any = {};
    if (method !== 'GET') {
      try { body = req.postDataJSON() ?? {}; } catch { body = { _raw: req.postData() }; }
    }
    // copy: the handlers below may change `body`, the record must keep what the UI sent
    if (method !== 'GET') state.sent.push({ path: p, body: structuredClone(body) });
    if (state.delayMs) await sleep(state.delayMs);

    const ok = (data: unknown, extra: Record<string, unknown> = {}) => json(route, { success: true, data, ...extra });
    const locked = () => json(route, { success: false, msg: 'Your plan does not include AI Phone Calling' });
    const isListGet = method === 'GET' && p.startsWith('/api/voice_call/');

    // ── auth / shell ──
    if (p === '/api/user/get_me') {
      return ok({ ...USER, plan: JSON.stringify(state.planAllowed ? PLAN : { id: 1, title: 'Basic', allow_ai_voice: 0 }) });
    }
    if (p === '/api/admin/get_admin') return ok({ id: 1, name: 'Admin', email: 'admin@example.com' });

    // ── voice calling ──
    if (p.startsWith('/api/voice_call/')) {
      const r = p.replace('/api/voice_call', '');
      if (r.startsWith('/admin/')) {
        if (r === '/admin/settings' && method === 'GET') return ok(state.adminSettings);
        if (r === '/admin/settings' && method === 'POST') {
          for (const k of ['twilio_auth_token', 'openrouter_api_key', 'eleven_api_key']) if (body[k] === '') delete body[k];
          state.adminSettings = { ...state.adminSettings, ...body, twilio_numbers: String(body.twilio_numbers || '').split('\n').filter(Boolean) };
          return json(route, { success: true, msg: 'Saved' });
        }
        if (r === '/admin/settings/test') {
          return ok({ [body.provider || 'twilio']: { ok: true, msg: 'Connection works' } });
        }
        if (r === '/admin/overview') return ok({ live_calls: 0, calls_today: 3, total_calls: 20, minutes_this_month: 42 });
      }
      if (state.failLists && isListGet) return json(route, { success: false, msg: 'boom' }, 500);
      if (!state.planAllowed) return locked();

      if (r === '/agents' && method === 'GET') return ok(state.agents);
      if (r === '/agents/preview') return ok({ greeting: 'Hello, this is your AI agent.', system_prompt: 'FIXED SAFETY RULES\nBe brief.' });
      if (r === '/agents' && method === 'POST') {
        state.agents.push(seedAgent({ ...body, agent_id: `ag${state.agents.length + 1}` }));
        return json(route, { success: true, msg: 'Agent created' });
      }
      if (r === '/agents/delete') {
        state.agents = state.agents.filter((a) => a.agent_id !== body.agent_id);
        return json(route, { success: true });
      }
      if (r === '/campaigns' && method === 'GET') return ok(state.campaigns);
      if (r === '/campaigns' && method === 'POST') {
        state.campaigns.push(seedCampaign({ ...body, campaign_id: `camp${state.campaigns.length + 1}`, status: 'draft' }));
        return json(route, { success: true, msg: 'Campaign created', campaign_id: 'new' });
      }
      const act = r.match(/^\/campaigns\/(start|pause|resume|stop|delete)$/);
      if (act) {
        const c = state.campaigns.find((x) => x.campaign_id === body.campaign_id);
        if (c) c.status = ({ start: 'running', resume: 'running', pause: 'paused', stop: 'stopped', delete: c.status } as any)[act[1]];
        if (act[1] === 'delete') state.campaigns = state.campaigns.filter((x) => x !== c);
        return json(route, { success: true, msg: `Campaign ${c?.status ?? 'deleted'}` });
      }
      if (r === '/leads' && method === 'GET') return json(route, { success: true, data: state.leads, total: state.leads.length });
      if (r === '/leads/import_csv') {
        // multipart body: read the CSV out of it so the test can check what was uploaded
        const raw = req.postData() || '';
        const rows = raw.split(/\r?\n/).filter((l) => /^"[^"]*","\+?\d/.test(l) || /^"?[A-Za-z ]+"?,"?\d{6,}/.test(l));
        rows.forEach((l, i) => {
          const cells = l.split('","').map((c) => c.replace(/"/g, ''));
          state.leads.push({
            id: state.leads.length + 1, campaign_id: 'camp1', name: cells[0], phone_e164: `+91${cells[1]}`, email: cells[2] || null,
            source: 'csv', language: null, status: 'queued', outcome: null, attempts: 0, next_attempt_at: null, createdAt: '2024-01-01T10:00:00Z',
          });
          void i;
        });
        return json(route, { success: true, msg: 'Import done', data: { imported: rows.length, duplicates: 0, dnc: 0, invalid: [] } });
      }
      if (r === '/sources') return ok(state.sources);
      if (r === '/calls' && method === 'GET') return json(route, { success: true, data: state.calls, total: state.calls.length });
      if (r === '/calls_daily') {
        return ok({
          today: { calls: 4, answered: 3, avg_duration: 95 },
          per_day: [{ day: '2024-01-01', calls: 4, answered: 3 }, { day: '2024-01-02', calls: 6, answered: 4 }],
          outcomes: [{ outcome: 'interested', n: 3 }, { outcome: 'no_answer', n: 2 }],
        });
      }
      if (r === '/dashboard') return ok({ queued: 12 });
      const one = r.match(/^\/calls\/([^/]+)$/);
      if (one && method === 'GET') {
        const c = state.calls.find((x) => x.call_id === one[1]);
        return c ? ok(c) : json(route, { success: false, msg: 'Call not found' });
      }
      if (r === '/dnc' && method === 'GET') return ok(state.dnc);
      if (r === '/usage') return ok({ month: '2024-01', used: 42, cap: 100, remaining: 58 });
    }

    // anything else the app shell asks for
    state.unmocked.push(`${method} ${p}`);
    return json(route, { success: true, data: [] });
  });

  return state;
}

/** Collect console errors and uncaught page errors. */
export function trackConsole(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`${m.text()} @ ${m.location().url}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}
