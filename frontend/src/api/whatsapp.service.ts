import { client } from './client';

export const whatsappAPI = {
  // Get Meta API configuration
  getMetaKeys: () => client.get('/api/user/get_meta_keys'),
  
  // Update Meta configuration (manual)
  updateMeta: (data: {
    waba_id: string;
    access_token: string;
    business_phone_number_id: string;
    app_id: string;
  }) => client.post('/api/user/update_meta', data),
  
  // Update Meta configuration (embedded)
  updateEmbedMeta: (data: { embed_meta: any }) =>
    client.post('/api/user/update_embed_meta', data),

  // Get the embedded-signup app config (App ID + Login Configuration ID) set by admin
  getEmbedKeys: () => client.get('/api/user/get_embed_keys'),

  // Exchange the Facebook Embedded Signup auth code for a permanent token (server-side)
  exchangeEmbedToken: (data: {
    authCode: string;
    wabaId?: string;
    phoneNumId?: string;
    businessId?: string;
    isCoexistence?: boolean;
  }) => client.post('/api/user/exchange_embed_token', data),
  
  // Get Meta templates
  getMetaTemplates: () => client.get('/api/user/get_my_meta_templets'),
  
  // Add Meta template
  addMetaTemplate: (data: any) => client.post('/api/user/add_meta_templet', data),
  
  // Delete Meta template
  deleteMetaTemplate: (name: string) =>
    client.post('/api/user/del_meta_templet', { name }),
};
