import { client } from '../api/client';

export interface SmtpSettings {
  smtp_mail_from_address: string;
  smtp_mail_from_name: string;
  smtp_host: string;
  smtp_port: string;
  smtp_username: string;
  smtp_password: string;
  smtp_encryption: string;
}

export interface SocialLoginSettings {
  google_client_id: string;
  google_active: boolean;
  facebook_app_id: string;
  facebook_app_secret: string;
  facebook_active: boolean;
}

export interface SiteSettings {
  app_name: string;
  app_logo: string;
  app_description: string;
  rtl_enabled: boolean;
  timezone: string;
  default_language: string;
}

export interface ThemeSettings {
  id: number;
  name: string;
  primary_color: string;
  is_active: boolean;
  created_at: string;
}

export interface TranslationData {
  id: number;
  key: string;
  value: string;
  language: string;
  created_at: string;
}

export interface QrPluginSettings {
  storage_type: 'local' | 'mysql' | 'mongodb';
  mongodb_connection_string: string;
  mongodb_database: string;
}

export interface InstagramSettings {
  insta_app_id: string;
  insta_app_secret: string;
  insta_callback_url: string;
}

export interface FcmSettings {
  fcm_apiKey: string;
  fcm_authDomain: string;
  fcm_projectId: string;
  fcm_storageBucket: string;
  fcm_messagingSenderId: string;
  fcm_appId: string;
  fcm_measurementId: string;
  fcm_vapidKey: string;
  fcm_clientEmail: string;
  fcm_privateKey: string;
}

export interface WaEmbedSettings {
  embed_app_id: string;
  embed_app_sec: string;
  embed_app_config: string;
}

export interface TelegramSettings {
  telegram_api_id: string;
  telegram_api_hash: string;
  telegram_bot_token: string;
  is_active: boolean;
}

export const settingsAPI = {
  // SMTP
  getSmtp: () =>
    client.get('/api/admin/get_smtp'),
  updateSmtp: (data: Partial<SmtpSettings>) =>
    client.post('/api/admin/update_smtp', data),
  sendTestEmail: (email: string) =>
    client.post('/api/admin/send_test_email', { email }),

  // Social Login
  getSocialLogin: () =>
    client.get('/api/admin/get_social_login'),
  updateSocialLogin: (data: Partial<SocialLoginSettings>) =>
    client.post('/api/admin/update_social_login', data),

  // Site Settings
  getSiteSettings: () =>
    client.get('/api/admin/get_web_public'),
  updateSiteSettings: (data: Partial<SiteSettings>) =>
    client.post('/api/web/update_web_config', data),
  updateToBeShown: (data: any) =>
    client.post('/api/web/update_to_be_shown', data),

  // Theme
  getThemes: () =>
    client.get('/api/admin/get_themes'),
  createTheme: (data: Partial<ThemeSettings>) =>
    client.post('/api/admin/create_theme', data),
  updateTheme: (data: ThemeSettings) =>
    client.post('/api/admin/update_theme', data),
  deleteTheme: (id: number) =>
    client.post('/api/admin/delete_theme', { id }),
  setActiveTheme: (id: number) =>
    client.post('/api/admin/set_active_theme', { id }),

  // Translation
  getTranslations: () =>
    client.get('/api/web/get-all-translation-name'),
  addTranslation: (data: Partial<TranslationData>) =>
    client.post('/api/web/add-new-translation', data),
  updateTranslation: (data: TranslationData) =>
    client.post('/api/web/update_translation', data),
  deleteTranslation: (id: number) =>
    client.post('/api/web/delete_translation', { id }),

  // Update
  checkUpdate: () =>
    client.get('/api/web/check_update_whatscrm'),

  // QR Plugin
  getQrPlugin: () =>
    client.get('/api/admin/get_qr_set'),
  updateQrPlugin: (data: Partial<QrPluginSettings>) =>
    client.post('/api/admin/update_qr_set', data),

  // Instagram
  getInstagram: () =>
    client.get('/api/web/get_web_pvt'),
  updateInstagram: (data: Partial<InstagramSettings>) =>
    client.post('/api/web/update_insta_config', data),

  // Web Push / Notification
  getFcmData: () =>
    client.get('/api/admin/get_fcm_data'),
  updateFcmData: (data: Partial<FcmSettings>) =>
    client.post('/api/admin/update_fcm_data', data),
  getFcmSubs: () =>
    client.get('/api/admin/get_fcm_subs'),
  sendFcmManual: (data: any) =>
    client.post('/api/admin/send_fcm_manul', data),

  // WA Embed
  getWaEmbed: () =>
    client.get('/api/web/get_web_pvt'),
  updateWaEmbed: (data: Partial<WaEmbedSettings>) =>
    client.post('/api/admin/update_embed_config', data),

  // Telegram
  getTelegram: () =>
    client.get('/api/admin/get_tele_config'),
  updateTelegram: (data: Partial<TelegramSettings>) =>
    client.post('/api/admin/update_tele_config', data),

  // Mobile App
  getMobileApp: () =>
    client.get('/api/admin/get_mobile_app_dt'),
  updateMobileApp: (data: any) =>
    client.post('/api/admin/update_mb', data),
};
