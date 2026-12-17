import { client } from './client';

export interface FcmData {
  enabled: boolean;
  fcm_token?: string;
  subscription_topic?: string;
}

export interface NotificationPreferences {
  new_message: boolean;
  broadcast_complete: boolean;
  agent_activity: boolean;
  system_alerts: boolean;
}

export const notificationAPI = {
  getFcmData: () =>
    client.get('/api/user/get_fcm_data'),

  updateFcmChoice: (enabled: boolean) =>
    client.post('/api/user/update_fcm_choice', { enabled }),

  updateWebFcmToken: (token: string) =>
    client.post('/api/user/update_web_fcm_token', { token }),
};
