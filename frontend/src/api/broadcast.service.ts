import { client } from './client';

export interface MetaTemplate {
  id?: number;
  name: string;
  language: string;
  category: 'Marketing' | 'Utility' | 'Authentication';
  type: 'Standard' | 'Carousel' | 'Catalog';
  header?: {
    type: 'None' | 'Text' | 'Image' | 'Video' | 'Document';
    text?: string;
    mediaUrl?: string;
  };
  body: string;
  buttons?: Array<{
    type: 'url' | 'phone' | 'quick_reply';
    text: string;
    url?: string;
    phoneNumber?: string;
  }>;
  variables?: Array<{
    id: string;
    name: string;
    example: string;
  }>;
  status?: 'pending' | 'approved' | 'rejected';
  created_at?: string;
  updated_at?: string;
}

export interface BroadcastCampaign {
  id: number;
  name: string;
  template_name: string;
  status: 'draft' | 'scheduled' | 'sending' | 'completed' | 'failed';
  scheduled_at?: string;
  recipients_count: number;
  sent_count: number;
  delivered_count: number;
  read_count: number;
  failed_count: number;
  created_at: string;
  updated_at: string;
}

export const broadcastAPI = {
  // ========================================
  // Meta Template APIs
  // ========================================
  
  // Get all Meta templates
  getMetaTemplates: () => {
    // Backend: routes/user.js - router.get("/get_my_meta_templets")
    // Fetches templates from Meta API using getAllTempletsMeta()
    return client.get('/api/user/get_my_meta_templets');
  },

  // Get single Meta template by name
  getMetaTemplateByName: (name: string) => {
    // TODO: Replace with actual API endpoint when backend is ready
    // Backend reference: loops/loopFunctions.js - getMetaTempletByName()
    return client.get(`/api/broadcast/meta-templates/${name}`);
  },

  // Create Meta template
  createMetaTemplate: (data: any) => {
    // Backend: routes/user.js - router.post("/add_meta_templet")
    // Calls functions/function.js - createMetaTemplet()
    // Note: Route is mounted at /api/user in server.js
    return client.post('/api/user/add_meta_templet', data);
  },

  // Create Carousel template
  createCarouselTemplate: (data: any) => {
    // Backend: routes/advancedTemplates.js - router.post("/create_carousel_template")
    // Direct Meta Graph API call
    return client.post('/api/advanced_templates/create_carousel_template', data);
  },

  // Create Catalog template
  createCatalogTemplate: (data: any) => {
    // Backend: routes/advancedTemplates.js - router.post("/create_catalog_template")
    // Direct Meta Graph API call
    return client.post('/api/advanced_templates/create_catalog_template', data);
  },

  // Update Meta template
  updateMetaTemplate: (id: number, data: Partial<MetaTemplate>) => {
    // TODO: Replace with actual API endpoint when backend is ready
    return client.put(`/api/broadcast/meta-templates/${id}`, data);
  },

  // Delete Meta template
  deleteMetaTemplate: (id: number) => {
    // TODO: Replace with actual API endpoint when backend is ready
    return client.delete(`/api/broadcast/meta-templates/${id}`);
  },

  // Sync templates from Meta
  syncMetaTemplates: () => {
    // TODO: Replace with actual API endpoint when backend is ready
    // This should fetch templates from Meta API and sync to database
    return client.post('/api/broadcast/meta-templates/sync');
  },

  // ========================================
  // Broadcast Campaign APIs
  // ========================================
  
  // Get all broadcast campaigns
  getCampaigns: () => {
    // TODO: Replace with actual API endpoint when backend is ready
    return client.get('/api/broadcast/campaigns');
  },

  // Get single campaign
  getCampaign: (id: number) => {
    // TODO: Replace with actual API endpoint when backend is ready
    return client.get(`/api/broadcast/campaigns/${id}`);
  },

  // Create campaign
  createCampaign: (data: Partial<BroadcastCampaign>) => {
    // TODO: Replace with actual API endpoint when backend is ready
    return client.post('/api/broadcast/campaigns', data);
  },

  // Update campaign
  updateCampaign: (id: number, data: Partial<BroadcastCampaign>) => {
    // TODO: Replace with actual API endpoint when backend is ready
    return client.put(`/api/broadcast/campaigns/${id}`, data);
  },

  // Delete campaign
  deleteCampaign: (id: number) => {
    // TODO: Replace with actual API endpoint when backend is ready
    return client.delete(`/api/broadcast/campaigns/${id}`);
  },

  // Send campaign - sends template message to single recipient
  sendTemplateMessage: (data: {
    template_name: string;
    template_language?: string;
    recipient_phone: string;
    body_variables?: string[];
    header_variable?: string | null;
    button_variables?: string[];
  }) => {
    // Backend: routes/user.js - router.post("/send_template_message")
    return client.post('/api/user/send_template_message', data);
  },

  // Send bulk campaign - creates campaign and sends to multiple recipients
  sendBulkCampaign: async (data: {
    campaign_name: string;
    template_name: string;
    template_language?: string;
    recipients: string[];
    body_variables?: string[];
    header_variable?: any;
    button_variables?: string[];
    carousel_cards?: string[] | null;
    schedule_mode?: 'now' | 'later';
    scheduled_at?: string | null;
  }) => {
    // Send messages to all recipients and track results
    const results = [];
    
    // Carousel sends do extra work server-side (download + upload each card image
    // to Meta, then send). That can exceed the default 30s axios timeout and make
    // the client wrongly record a "failed" while the backend actually succeeds.
    // Give these requests a much longer timeout.
    const isCarousel = Array.isArray(data.carousel_cards) && data.carousel_cards.length > 0;
    const perSendTimeout = isCarousel ? 180000 : 60000;

    for (const recipient_phone of data.recipients) {
      try {
        const result = await client.post(
          '/api/user/send_template_message',
          {
            template_name: data.template_name,
            template_language: data.template_language || 'en_US',
            recipient_phone,
            body_variables: data.body_variables || [],
            header_variable: data.header_variable || null,
            button_variables: data.button_variables || [],
            carousel_cards: data.carousel_cards || null,
          },
          { timeout: perSendTimeout },
        );
        // Note: order matters — spread result.data first, then force success flag
        // based on the backend's own success value so it isn't accidentally lost.
        results.push({ recipient_phone, ...result.data, success: result.data?.success !== false });
      } catch (error: any) {
        results.push({ recipient_phone, success: false, error: error.message });
      }
    }
    
    // Create campaign record in database
    try {
      await client.post('/api/broadcast/create_manual_campaign', {
        campaign_name: data.campaign_name,
        template_name: data.template_name,
        template_language: data.template_language || 'en_US',
        results,
      });
    } catch (error) {
      console.error('Failed to create campaign record:', error);
    }
    
    return {
      data: {
        success: true,
        msg: 'Campaign processing completed',
        results,
        total: data.recipients.length,
        successful: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
      }
    };
  },

  // Get campaign stats
  getCampaignStats: (id: number) => {
    // TODO: Replace with actual API endpoint when backend is ready
    return client.get(`/api/broadcast/campaigns/${id}/stats`);
  },

  // Get campaign dashboard stats
  getCampaignDashboard: () => {
    // Backend: routes/broadcast.js - router.get("/dashboard")
    return client.get('/api/broadcast/dashboard');
  },

  // Get template media URL
  getTemplateMedia: (templateName: string) => {
    // Backend: routes/user.js - router.get("/get_template_media/:templateName")
    return client.get(`/api/user/get_template_media/${templateName}`);
  },

  // Get saved per-card image URLs for a carousel template.
  // fallbackUrls: the template's own image URLs (e.g. Meta scontent) used to
  // backfill+rehost older templates so the field shows a clean own-domain URL.
  getCarouselCardMedia: (templateName: string, fallbackUrls?: string[]) => {
    // Backend: routes/broadcast.js - router.get("/carousel_card_media/:templateName")
    const params = fallbackUrls && fallbackUrls.length > 0
      ? { fallback: JSON.stringify(fallbackUrls) }
      : undefined;
    return client.get(`/api/broadcast/carousel_card_media/${templateName}`, { params });
  },

  // ========================================
  // Media Upload APIs
  // ========================================

  // Upload media file to Meta and get URL
  uploadMetaMedia: (file: File, templet_name: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('templet_name', templet_name);

    // Backend: routes/user.js - router.post("/return_media_url_meta")
    // Returns: { success: boolean, url: string, hash: string }
    return client.post('/api/user/return_media_url_meta', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // ========================================
  // Phonebook APIs
  // ========================================

  // Get all phonebooks
  getPhonebooks: () => {
    // Backend: routes/phonebook.js (assuming) - GET /api/phonebook/get_by_uid
    return client.get('/api/phonebook/get_by_uid');
  },

  // Get contacts from phonebooks
  getPhonebookContacts: () => {
    // Backend: routes/phonebook.js (assuming) - GET /api/phonebook/get_uid_contacts
    return client.get('/api/phonebook/get_uid_contacts');
  },

  // Get WhatsApp Forms (Flows) saved in the database
  getWaForms: () => {
    // Backend: routes/waform.js - GET /api/waform/get-forms
    return client.get('/api/waform/get-forms');
  },
};

