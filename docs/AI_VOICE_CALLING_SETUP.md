# AI Voice Calling Setup

## 1. Public URL
Twilio must reach your server. Set `BACKURI` in `.env` to the public https URL (no trailing slash) and restart.

Local testing with ngrok:

```
ngrok http 3010
# BACKURI=https://abc123.ngrok-free.app
```

Twilio uses these endpoints (built from `BACKURI`, nothing to configure in the Twilio console):

- `POST {BACKURI}/api/voice_call/twiml/:callId` returns the TwiML for a call
- `POST {BACKURI}/api/voice_call/status/:callId` receives call status callbacks
- `wss://<host>/twilio-media` carries the live audio (Twilio Media Streams)

Your reverse proxy must allow WebSocket upgrades on `/twilio-media`.

## 2. Twilio
1. Create a Twilio account and buy a voice-capable phone number.
2. Copy the Account SID and Auth Token.
3. Open Admin Panel → Voice Calling Settings. Enter the SID, token, from number(s) and the AI provider key. Use the test buttons to check them.
4. Trial accounts can only call verified numbers.

## 3. Lead sources
Each user gets a webhook URL and token per source on the Sources page (`/api/voice_call/sources`). Use "regenerate token" if a URL leaks.

| Source | URL |
|---|---|
| Meta Lead Ads | `{BACKURI}/api/voice_call/hook/meta/:uid/:token` |
| Google Ads lead form | `{BACKURI}/api/voice_call/hook/google/:uid/:token` |
| Generic webhook | `{BACKURI}/api/voice_call/hook/webhook/:uid/:token` |

**Meta:** In your Meta app, add a Webhooks subscription for the Page object with the `leadgen` field. Use the Meta URL as the callback URL. Meta verifies it with a GET request that the endpoint answers. Enter the verify token and any page access token shown on the Sources page.

**Google:** In the Google Ads lead form extension, set the webhook URL to the Google URL and the key to the token shown on the Sources page.

**Webhook:** POST JSON with at least a phone number and a name to the generic URL, from your website form or CRM.

## 4. Use it
Create an agent, create a campaign, then start it. Use the agent's test call to ring the number on your profile first. Leads on the Do Not Call list are skipped.
