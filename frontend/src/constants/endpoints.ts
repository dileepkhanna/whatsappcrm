// API Endpoint Constants

export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/api/user/login',
  SIGNUP: '/api/user/signup',
  GET_ME: '/api/user/get_me',
  GOOGLE_LOGIN: '/api/user/login_with_google',
  FACEBOOK_LOGIN: '/api/user/login_with_facebook',
  
  // Inbox
  GET_CHATS: '/api/inbox/get_chats',
  GET_CONVERSATION: '/api/inbox/get_convo',
  SEND_TEXT: '/api/inbox/send_text',
  SEND_IMAGE: '/api/inbox/send_image',
  SEND_VIDEO: '/api/inbox/send_video',
  SEND_DOCUMENT: '/api/inbox/send_doc',
  SEND_AUDIO: '/api/inbox/send_audio',
  SEND_TEMPLATE: '/api/inbox/send_meta_templet',
  DELETE_CHAT: '/api/inbox/del_chat',
  
  // Media Upload
  UPLOAD_MEDIA: '/api/user/return_media_url',
  
  // Phonebook
  GET_PHONEBOOKS: '/api/phonebook/get_phonebook',
  ADD_PHONEBOOK: '/api/phonebook/add_phonebook',
  DELETE_PHONEBOOK: '/api/phonebook/del_phonebook',
  GET_CONTACTS: '/api/phonebook/get_contacts',
  ADD_CONTACT: '/api/user/save_contact',
  DELETE_CONTACT: '/api/user/del_contact',
  IMPORT_CSV: '/api/phonebook/import_csv',
  
  // Chatbot
  ADD_CHATBOT: '/api/chatbot/add_beta_chatbot',
  GET_CHATBOTS: '/api/chatbot/get_beta_chatbots',
  UPDATE_CHATBOT_STATUS: '/api/chatbot/change_beta_bot_status',
  DELETE_CHATBOT: '/api/chatbot/del_beta_chatbot',
  
  // Flows
  GET_FLOWS: '/api/chat_flow/get_flow',
  ADD_FLOW: '/api/chat_flow/add_flow',
  UPDATE_FLOW: '/api/chat_flow/update_flow',
  DELETE_FLOW: '/api/chat_flow/del_flow',
  
  // Broadcast
  GET_CAMPAIGNS: '/api/broadcast/campaigns',
  CREATE_CAMPAIGN: '/api/broadcast/create_template_campaign',
  GET_CAMPAIGN_DETAILS: '/api/broadcast/campaign',
  DELETE_CAMPAIGN: '/api/broadcast/del_broadcast',
  
  // Admin
  ADMIN_LOGIN: '/api/admin/login',
  GET_USERS: '/api/admin/get_users',
  UPDATE_USER: '/api/admin/update_user',
  GET_PLANS: '/api/admin/get_plans',
  ADD_PLAN: '/api/admin/add_plan',
  UPDATE_PLAN: '/api/admin/update_plan',
  DELETE_PLAN: '/api/admin/del_plan',
  
  // Meta API
  UPDATE_META: '/api/user/update_meta',
  GET_META_KEYS: '/api/user/get_meta_keys',
  ADD_META_TEMPLATE: '/api/user/add_meta_templet',
  GET_META_TEMPLATES: '/api/user/get_my_meta_templets',
  DELETE_META_TEMPLATE: '/api/user/del_meta_templet',
} as const;

export const SOCKET_EVENTS = {
  // Incoming
  UPDATE_CONVERSATIONS: 'update_conversations',
  NEW_MESSAGE: 'new_message',
  MESSAGE_STATUS: 'message_status',
  
  // Outgoing
  JOIN_ROOM: 'join_room',
  LEAVE_ROOM: 'leave_room',
} as const;
