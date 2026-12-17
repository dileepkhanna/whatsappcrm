import { client } from './client';

export interface Widget {
  id: number;
  uid: string;
  name: string;
  widget_id: string;
  title: string;
  description?: string;
  color?: string;
  position: 'right' | 'left';
  is_active: boolean;
  embed_code?: string;
  created_at: string;
}

export interface CreateWidgetData {
  name: string;
  title: string;
  description?: string;
  color?: string;
  position?: 'right' | 'left';
}

export const widgetAPI = {
  getMyWidgets: () =>
    client.get<{ success: boolean; data: Widget[] }>('/api/user/get_my_widget'),

  addWidget: (data: CreateWidgetData) =>
    client.post('/api/user/add_widget', data),

  deleteWidget: (widgetId: number) =>
    client.post('/api/user/del_widget', { id: widgetId }),
};
