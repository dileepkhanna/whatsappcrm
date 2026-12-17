/**
 * Central map of user-panel routes → the plan feature flag that gates them.
 *
 * This is the single source of truth for plan-based access. Both the route
 * guard (PlanGuard) and any sidebar filtering read from here, so adding/
 * changing a gate is a one-line edit.
 *
 * `flag` matches a key in the plan JSON stored on the user (user.plan).
 * A route is allowed when Number(plan[flag]) > 0.
 * Routes not listed here are always accessible (no plan gate).
 */

export interface PlanGateRule {
  /** Path prefix (matched with startsWith) under /user */
  prefix: string;
  /** Plan flag key that must be > 0 */
  flag: string;
  /** Friendly feature name shown in the upgrade alert */
  label: string;
}

export const PLAN_GATE_RULES: PlanGateRule[] = [
  // Automation & Bots
  { prefix: '/user/chatbot', flag: 'allow_chatbot', label: 'WhatsApp Chatbot' },
  { prefix: '/user/automation-flows', flag: 'allow_chatbot', label: 'Automation Flows' },

  // Meta Cloud API / Broadcasting
  { prefix: '/user/broadcast', flag: 'allow_api', label: 'Broadcasting' },
  { prefix: '/user/link-meta-whatsapp', flag: 'allow_api', label: 'Meta WhatsApp Connect' },
  { prefix: '/user/api-dashboard', flag: 'allow_api', label: 'API Dashboard' },
  { prefix: '/user/conversational-api', flag: 'allow_api', label: 'Conversational API' },
  { prefix: '/user/template-api', flag: 'allow_api', label: 'Template API' },

  // WhatsApp Forms
  { prefix: '/user/whatsapp-forms', flag: 'allow_wa_forms', label: 'WhatsApp Forms' },

  // Instagram
  { prefix: '/user/link-instagram', flag: 'instagram_inbox', label: 'Instagram Inbox' },
  { prefix: '/user/insta-dm-bot', flag: 'instagram_inbox', label: 'Instagram DM Bot' },
  { prefix: '/user/insta-comment-dm', flag: 'instagram_inbox', label: 'Instagram Comment DM' },

  // Telegram
  { prefix: '/user/telegram-sessions', flag: 'telegram_inbox', label: 'Telegram Inbox' },

  // QR WhatsApp
  { prefix: '/user/whatsapp-qr', flag: 'qr_account', label: 'WhatsApp QR Accounts' },

  // WhatsApp Warmer
  { prefix: '/user/whatsapp-warmer', flag: 'wa_warmer', label: 'WhatsApp Warmer' },

  // QR REST API
  { prefix: '/user/rest-api', flag: 'rest_api_qr', label: 'QR REST API' },

  // Phonebook / contacts (numeric limit — 0 means not allowed)
  { prefix: '/user/phonebook', flag: 'contact_limit', label: 'Phonebook & Contacts' },

  // AI WhatsApp Calling
  { prefix: '/user/create-call-flow', flag: 'allow_wa_call', label: 'AI WhatsApp Calling' },
  { prefix: '/user/wa-call-logs', flag: 'allow_wa_call', label: 'AI WhatsApp Calling' },
  { prefix: '/user/setup-wa-calls', flag: 'allow_wa_call', label: 'AI WhatsApp Calling' },

  // AI Phone Calling (Twilio)
  { prefix: '/user/voice-dashboard', flag: 'allow_ai_voice', label: 'AI Phone Calling' },
  { prefix: '/user/voice-agents', flag: 'allow_ai_voice', label: 'AI Phone Calling' },
  { prefix: '/user/voice-campaigns', flag: 'allow_ai_voice', label: 'AI Phone Calling' },
  { prefix: '/user/voice-leads', flag: 'allow_ai_voice', label: 'AI Phone Calling' },
  { prefix: '/user/voice-call-logs', flag: 'allow_ai_voice', label: 'AI Phone Calling' },
  { prefix: '/user/voice-usage', flag: 'allow_ai_voice', label: 'AI Phone Calling' },

  // Webhook Automation
  { prefix: '/user/manage-webhooks', flag: 'allow_webhook', label: 'Webhook Automation' },
  { prefix: '/user/webhook-automation', flag: 'allow_webhook', label: 'Webhook Automation' },
  { prefix: '/user/webhook-logs', flag: 'allow_webhook', label: 'Webhook Automation' },

  // Chat Widget
  { prefix: '/user/chat-widget', flag: 'allow_chat_widget', label: 'Chat Widget' },

  // Team Agents
  { prefix: '/user/agent-login', flag: 'allow_agents', label: 'Team Agents' },
  { prefix: '/user/agent-task', flag: 'allow_agents', label: 'Team Agents' },
];

/**
 * Find the gate rule for a given pathname (longest-prefix match wins so
 * more specific routes take precedence).
 */
export function findPlanGate(pathname: string): PlanGateRule | undefined {
  const matches = PLAN_GATE_RULES.filter((r) => pathname.startsWith(r.prefix));
  if (matches.length === 0) return undefined;
  return matches.reduce((a, b) => (b.prefix.length > a.prefix.length ? b : a));
}
