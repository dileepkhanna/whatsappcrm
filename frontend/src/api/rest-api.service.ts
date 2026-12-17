import { client } from './client';

export interface SendMessagePayload {
  token: string;
  from: string;
  to: string;
  messageType: 'text' | 'image' | 'video' | 'audio' | 'document' | 'location';
  text?: string;
  url?: string;
  caption?: string;
  lat?: string;
  long?: string;
  title?: string;
}

export const restApiAPI = {
  // Current user (includes api_key).
  getMe: () => client.get('/api/user/get_me?userOnly=true'),

  // Generate (or regenerate) the REST API key. Returns { token }.
  generateApiKey: () => client.get('/api/user/generate_api_keys'),

  // Connected QR devices (usable as the "from" sender number).
  getInstances: () => client.get('/api/qr/get_all'),

  // Send a message through the public QR REST endpoint (same one external
  // clients call). Used here for the in-app "test send".
  sendMessage: (payload: SendMessagePayload) =>
    client.post('/api/qr/rest/send_message', payload),
};
