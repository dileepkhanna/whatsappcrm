import { client } from './client';

export const phonebookAPI = {
  // Get all contacts
  getContacts: (params?: { search?: string; tag?: string; page?: number; limit?: number }) =>
    client.get('/api/user/phonebook', { params }),

  // Get single contact
  getContact: (id: string) =>
    client.get(`/api/user/phonebook/${id}`),

  // Create new contact
  createContact: (data: {
    name: string;
    phone: string;
    email?: string;
    tags?: string[];
    notes?: string;
  }) =>
    client.post('/api/user/phonebook', data),

  // Update contact
  updateContact: (id: string, data: {
    name?: string;
    phone?: string;
    email?: string;
    tags?: string[];
    notes?: string;
  }) =>
    client.put(`/api/user/phonebook/${id}`, data),

  // Delete contact
  deleteContact: (id: string) =>
    client.delete(`/api/user/phonebook/${id}`),

  // Bulk import contacts (CSV)
  importContacts: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return client.post('/api/user/phonebook/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  // Export contacts to CSV
  exportContacts: () =>
    client.get('/api/user/phonebook/export', {
      responseType: 'blob',
    }),

  // Get all tags
  getTags: () =>
    client.get('/api/user/phonebook/tags'),

  // Create new tag
  createTag: (name: string) =>
    client.post('/api/user/phonebook/tags', { name }),

  // Delete tag
  deleteTag: (id: string) =>
    client.delete(`/api/user/phonebook/tags/${id}`),
};
