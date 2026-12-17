import { client } from './client';

export interface Order {
  id: number;
  user: string;
  amount: number;
  payment_mode: string;
  date: string;
  status: string;
}

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
}

export interface Testimonial {
  id: number;
  title: string;
  description: string;
  reviewer_name: string;
  position: string;
  image?: string;
}

export interface Page {
  id: number;
  title: string;
  slug: string;
  image?: string;
}

export interface ContactLead {
  id: number;
  name: string;
  email: string;
  phone?: string;
  message: string;
  date: string;
}

export interface Brand {
  id: number;
  image: string;
  name?: string;
}

export interface PaymentGateway {
  id: number;
  name: string;
  enabled: boolean;
  config?: Record<string, any>;
}

export interface FlowTemplate {
  id: number;
  name: string;
  category?: string;
  data?: Record<string, any>;
  created_at?: string;
}

export const adminAPI = {
  getOrders: () => client.get('/api/admin/get_orders'),
  deleteOrder: (id: number) => client.post('/api/admin/del_order', { id }),

  getFaq: () => client.get('/api/admin/get_faq'),
  addFaq: (data: { question: string; answer: string }) =>
    client.post('/api/admin/add_faq', data),
  deleteFaq: (id: number) => client.post('/api/admin/del_faq', { id }),

  getTestimonials: () => client.get('/api/admin/get_testi'),
  addTestimonial: (data: FormData) =>
    client.post('/api/admin/add_testimonial', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteTestimonial: (id: number) =>
    client.post('/api/admin/del_testi', { id }),

  getPages: () => client.get('/api/admin/get_pages'),
  addPage: (data: FormData) =>
    client.post('/api/admin/add_page', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deletePage: (id: number) => client.post('/api/admin/del_page', { id }),

  getContactLeads: () => client.get('/api/admin/get_contact_leads'),
  deleteContactLead: (id: number) =>
    client.post('/api/admin/del_cotact_entry', { id }),

  getBrands: () => client.get('/api/admin/get_brands'),
  addBrand: (data: FormData) =>
    client.post('/api/admin/add_brand_image', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteBrand: (id: number) =>
    client.post('/api/admin/del_brand_logo', { id }),

  getPaymentGateways: () =>
    client.get('/api/admin/get_payment_gateway_admin'),
  updatePaymentGateway: (data: { id: number; enabled: boolean }) =>
    client.post('/api/admin/update_pay_gateway', data),

  getFlowTemplates: () => client.get('/api/admin/get_flow_templates'),
  addFlowTemplate: (data: { name: string; category?: string; data?: string }) =>
    client.post('/api/admin/add_flow_template', data),
  deleteFlowTemplate: (id: number) =>
    client.post('/api/admin/delete_flow_template', { id }),
};
