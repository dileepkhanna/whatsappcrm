import { client } from './client';

export interface TelegramSession {
  id: number;
  phone: string;
  status: 'active' | 'inactive' | 'pending';
  connected_at?: string;
  created_at: string;
}

export interface SendOtpData {
  phone: string;
}

export interface VerifyOtpData {
  phone: string;
  otp: string;
}

export const telegramAPI = {
  getSessions: () =>
    client.get('/api/telegram/sessions'),

  sendOtp: (data: SendOtpData) =>
    client.post('/api/telegram/send_otp', data),

  verifyOtp: (data: VerifyOtpData) =>
    client.post('/api/telegram/verify_otp', data),

  reconnect: (id: number) =>
    client.post('/api/telegram/reconnect', { id }),

  disconnect: (id: number) =>
    client.post('/api/telegram/disconnect', { id }),
};
