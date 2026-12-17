import { client } from './client';

export const inboxAPI = {
  // Get all chats/conversations
  getChats: () => client.get('/api/user/chats'),
  
  // Get messages for a specific chat
  getMessages: (chatId: string) => client.get(`/api/user/chats/${chatId}/messages`),
  
  // Send a text message (using correct inbox endpoint)
  sendMessage: (chatId: string, text: string, toNumber: string, toName: string) =>
    client.post('/api/inbox/send_text', { 
      text, 
      toNumber, 
      toName, 
      chatId 
    }),
  
  // Mark chat as read
  markAsRead: (chatId: string) =>
    client.post(`/api/user/chats/${chatId}/mark-read`),
  
  // Archive chat
  archiveChat: (chatId: string) =>
    client.post(`/api/user/chats/${chatId}/archive`),
  
  // Update chat label
  updateLabel: (chatId: string, label: string | null) =>
    client.post('/api/user/kanban/update-label', { chatId, label }),
  
  // Save/Update note with rating
  saveNote: (chatId: string, note: string, rating?: number) =>
    client.post('/api/user/save_note', { chatId, note, rating }),
  
  // Delete note
  deleteNote: (chatId: string) =>
    client.post('/api/user/save_note', { chatId, note: '' }),
  
  // Update assigned agent
  assignAgent: (chatId: string, agentId: string | null) =>
    client.post('/api/user/kanban/update-label', { chatId, label: agentId }), // Using label field for now
  
  // Delete chat
  deleteChat: (chatId: string) =>
    client.delete(`/api/user/chats/${chatId}`),
  
  // Get shared files for a chat
  getSharedFiles: (chatId: string) =>
    client.get(`/api/user/chats/${chatId}/files`),
  
  // Start new conversation.
  // origin: 'qr' | 'meta' (optional — backend auto-detects if omitted)
  // instanceId: uniqueId of a specific connected QR device (optional)
  startNewConversation: (
    phone: string,
    name?: string,
    origin?: 'qr' | 'meta',
    instanceId?: string,
  ) =>
    client.post('/api/inbox/start_new_conversation', {
      phone,
      name,
      origin,
      instanceId,
    }),
  
  // Start conversation with template message
  startConversationWithTemplate: (phone: string, name: string | undefined, templateName: string, templateLanguage: string, templateVariables: any[]) =>
    client.post('/api/inbox/start_conversation_with_template', { 
      phone, 
      name, 
      templateName, 
      templateLanguage, 
      templateVariables 
    }),
  
  // Get user's templates
  getTemplates: () =>
    client.get('/api/user/get_my_meta_templets_beta'),

  // Upload a file and get back a public URL (step 1 of media send)
  uploadMedia: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return client.post('/api/inbox/upload_media', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  // Send document (step 2 — uses URL returned by uploadMedia)
  sendDocument: (chatId: string, url: string, toNumber: string, toName: string, caption?: string) =>
    client.post('/api/inbox/send_doc', { chatId, url, toNumber, toName, caption: caption || '' }),

  // Send image
  sendImage: (chatId: string, url: string, toNumber: string, toName: string, caption?: string) =>
    client.post('/api/inbox/send_image', { chatId, url, toNumber, toName, caption: caption || '' }),

  // Send video
  sendVideo: (chatId: string, url: string, toNumber: string, toName: string, caption?: string) =>
    client.post('/api/inbox/send_video', { chatId, url, toNumber, toName, caption: caption || '' }),

  // Send audio
  sendAudio: (chatId: string, url: string, toNumber: string, toName: string) =>
    client.post('/api/inbox/send_audio', { chatId, url, toNumber, toName }),
};
