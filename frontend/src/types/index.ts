// Common Types

export interface ApiResponse<T = any> {
  success: boolean;
  msg?: string;
  data?: T;
  error?: string;
}

export interface User {
  id: number;
  uid: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'agent';
  plan?: Plan;
  plan_expire?: string;
  mobile_with_country_code?: string;
  timezone?: string;
  contact?: number;
  createdAt: string;
}

export interface Plan {
  id: number;
  title: string;
  short_description?: string;
  allow_tag: boolean;
  allow_note: boolean;
  allow_chatbot: boolean;
  contact_limit: number;
  allow_api: boolean;
  is_trial: boolean;
  price: number;
  plan_duration_in_days: number;
}

export interface Chat {
  id: number;
  chat_id: string;
  uid: string;
  sender_name: string;
  sender_mobile: string;
  last_message: string;
  unread_count: number;
  origin?: 'META' | 'QR' | 'INSTAGRAM' | 'TELEGRAM';
  updatedAt: string;
  createdAt: string;
}

export interface Message {
  id: number;
  type: string;
  chat_id: string;
  uid: string;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  msgContext: any;
  senderName: string;
  senderMobile: string;
  route: 'INCOMING' | 'OUTGOING';
  timestamp: number;
  createdAt: string;
}

export interface Contact {
  id: number;
  uid: string;
  phonebook_id: number;
  phonebook_name: string;
  name: string;
  mobile: string;
  var1?: string;
  var2?: string;
  var3?: string;
  var4?: string;
  var5?: string;
  createdAt: string;
}

export interface Phonebook {
  id: number;
  uid: string;
  name: string;
  createdAt: string;
}

export interface Campaign {
  id: number;
  campaign_id: string;
  uid: string;
  title: string;
  template_name: string;
  template_language: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  total_contacts: number;
  sent_count: number;
  delivered_count: number;
  read_count: number;
  failed_count: number;
  schedule?: string;
  createdAt: string;
}

export interface Chatbot {
  id: number;
  uid: string;
  title: string;
  flow_id: string;
  origin: any;
  origin_id: string;
  active: boolean;
  createdAt: string;
}

export interface Flow {
  id: number;
  uid: string;
  flow_id: string;
  name: string;
  data: any; // nodes and edges
  is_active: boolean;
  createdAt: string;
}

// Export flow types
export * from './flow.types';
