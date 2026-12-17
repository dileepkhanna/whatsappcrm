import { client } from './client';

// ── Types ────────────────────────────────────────────────────────────────────
export type CallStepType = 'greeting' | 'message' | 'gather' | 'hangup';

export interface CallStep {
  id: string;
  type: CallStepType;
  // Text the AI voice speaks (greeting / message / gather prompt).
  text?: string;
  // For "gather": what to do with the caller's spoken/keypad reply.
  gatherHint?: string;
}

export interface CallFlow {
  id: number;
  uid: string;
  flow_id: string;
  source: string;
  name: string;
  data: { nodes: any[]; edges: any[]; steps?: CallStep[]; voice?: VoiceSettings };
  createdAt: string;
}

export type VoiceProvider = 'gemini' | 'elevenlabs';

export interface VoiceSettings {
  provider?: VoiceProvider; // 'gemini' (free, default) or 'elevenlabs'
  apiKey?: string;   // provider API key (Gemini key or ElevenLabs key)
  elevenApiKey?: string; // ElevenLabs key (voice) — entered in the app
  geminiApiKey?: string; // Gemini key (AI brain, and free voice) — entered in the app
  voiceId?: string;  // provider voice id / name (e.g. Gemini "Kore", or ElevenLabs voice id)
  voiceName?: string;
  language?: string; // 'en' | 'te' (Telugu) | 'hi' (Hindi) — language the AI speaks
  openRouterApiKey?: string; // OpenRouter key for the AI brain (text replies)
  openRouterModel?: string;  // optional OpenRouter model id
}

// ── API calls ────────────────────────────────────────────────────────────────
export const callFlowAPI = {
  getFlows: () => client.get('/api/wa_call/get_flows'),
  insertFlow: (payload: {
    name: string;
    flow_id: string;
    source?: string;
    data: any;
  }) => client.post('/api/wa_call/insert_flow', { source: 'wa_call', ...payload }),
  delFlow: (id: number) => client.post('/api/wa_call/del_flow', { id }),
  fetchVoices: (apiKey: string, provider: VoiceProvider = 'gemini') =>
    client.post('/api/wa_call/fetch_voices', { apiKey, provider }),
};

// ── Step → node/edge compiler ─────────────────────────────────────────────────
// The backend rejects flows with fewer than 1 node + 1 edge, and the flow
// runtime expects a nodes[]/edges[] graph where each node carries
// data.msgContent. We turn the friendly ordered "steps" into that graph:
// a linear chain node0 -> node1 -> ... connected by edges.
export function compileStepsToFlow(steps: CallStep[], voice: VoiceSettings) {
  const nodes = steps.map((step, index) => ({
    id: step.id,
    type: 'callStep',
    position: { x: 250, y: index * 160 }, // simple vertical layout
    data: {
      label: labelForStep(step),
      stepType: step.type,
      // msgContent is what the flow processor reads at runtime.
      msgContent: {
        callStep: step.type,
        text: step.text || '',
        gatherHint: step.gatherHint || '',
        provider: voice.provider || 'gemini',
        voiceId: voice.voiceId || '',
        voiceName: voice.voiceName || '',
      },
    },
  }));

  // Chain each node to the next one.
  const edges = [];
  for (let i = 0; i < steps.length - 1; i++) {
    edges.push({
      id: `e-${steps[i].id}-${steps[i + 1].id}`,
      source: steps[i].id,
      target: steps[i + 1].id,
      sourceHandle: 'next',
    });
  }

  // Guarantee at least one edge so the backend accepts the flow, even with a
  // single step (self-referencing "done" marker edge that the runtime ignores).
  if (edges.length === 0 && steps.length === 1) {
    edges.push({
      id: `e-${steps[0].id}-end`,
      source: steps[0].id,
      target: steps[0].id,
      sourceHandle: 'end',
    });
  }

  // Persist the friendly steps + voice too so the editor can reopen them.
  return { nodes, edges, steps, voice };
}

function labelForStep(step: CallStep): string {
  switch (step.type) {
    case 'greeting': return 'Greeting';
    case 'message': return 'Say Message';
    case 'gather': return 'Ask & Listen';
    case 'hangup': return 'End Call';
    default: return 'Step';
  }
}

// Recover editable steps from a saved flow (falls back to reading nodes).
export function extractSteps(flowData: any): CallStep[] {
  if (Array.isArray(flowData?.steps) && flowData.steps.length > 0) {
    return flowData.steps;
  }
  const nodes = Array.isArray(flowData?.nodes) ? flowData.nodes : [];
  return nodes.map((n: any) => ({
    id: n.id,
    type: (n.data?.stepType || n.data?.msgContent?.callStep || 'message') as CallStepType,
    text: n.data?.msgContent?.text || '',
    gatherHint: n.data?.msgContent?.gatherHint || '',
  }));
}
