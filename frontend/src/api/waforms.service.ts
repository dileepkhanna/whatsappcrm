import { client } from './client';

export interface FormField {
  name: string;
  label: string;
  type: 'TextInput' | 'TextArea' | 'Dropdown' | 'RadioButtonsGroup' | 'CheckboxGroup' | 'DatePicker';
  required?: boolean;
  inputType?: 'text' | 'number' | 'email' | 'password' | 'passcode' | 'phone';
  placeholder?: string;
  options?: string[];
}

export interface WhatsAppForm {
  id?: number;
  uid?: string;
  name: string;
  description?: string;
  flow_id?: string;
  flow_status?: string;
  fields_json?: string;
  fields?: FormField[];
  createdAt?: string;
}

export interface FormSubmission {
  id: number;
  uid: string;
  flow_id: string;
  form_name: string;
  from_phone: string;
  raw_payload: string;
  payload?: any;
  createdAt: string;
}

export const waFormsAPI = {
  // Get all forms
  getForms: () => client.get<{ success: boolean; data: WhatsAppForm[]; msg?: string }>('/api/waform/get-forms'),
  
  // Create new form
  createForm: (data: { name: string; description?: string; fields: FormField[] }) =>
    client.post<{ success: boolean; msg: string; flowId?: string }>('/api/waform/create-form', data),
  
  // Update existing form
  updateForm: (data: { id: number; name: string; description?: string; fields: FormField[] }) =>
    client.post<{ success: boolean; msg: string; flowId?: string }>('/api/waform/update-form', data),
  
  // Delete form
  deleteForm: (id: number) =>
    client.post<{ success: boolean; msg: string }>('/api/waform/delete-form', { id }),
  
  // Sync forms from Meta
  syncForms: () =>
    client.get<{ success: boolean; msg: string; synced: number }>('/api/waform/sync-forms'),
  
  // Send form to single contact
  sendForm: (data: { id: number; to: string }) =>
    client.post<{ success: boolean; msg: string; messageId?: string }>('/api/waform/send-form', data),
  
  // Send form to single contact with auto template handling
  sendFormAuto: (data: { id: number; to: string; customerName?: string; templateName?: string }) =>
    client.post<{ success: boolean; msg: string; messageId?: string; method?: string }>('/api/waform/send-form-auto', data),
  
  // Send form to multiple contacts (bulk)
  sendFormBulk: (data: { id: number; phonebookId?: number; phoneNumbers?: string[] }) =>
    client.post<{ success: boolean; msg: string; results?: any }>('/api/waform/send-form-bulk', data),
  
  // Get submissions
  getSubmissions: () =>
    client.get<{ success: boolean; data: FormSubmission[]; msg?: string }>('/api/waform/submissions'),
  
  // Delete submissions
  deleteSubmissions: (ids: number[]) =>
    client.post<{ success: boolean; msg: string }>('/api/waform/delete-submissions', { ids }),
};
