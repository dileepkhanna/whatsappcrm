import { client } from './client';

// A label/tag as stored in the `chat_tags` table.
export interface KanbanLabel {
  id: number;
  uid: string;
  title: string;
  hex: string;
  createdAt?: string;
}

// A chat card in the board (subset of beta_chats).
export interface KanbanChat {
  id: number;                 // beta_chats.id (used as the DnD id + move_card target)
  chat_id: string;
  sender_name: string;
  sender_mobile: string;
  last_message: any;          // already parsed to object by the backend when possible
  origin?: string;
  unread_count: number;
  assigned_agent?: string | null;
  chat_label: string | null;  // JSON array string of label objects
  kanban_order: number;
  updatedAt: string;
  kanbanLabel?: KanbanLabel | null;
}

export interface KanbanBoardResponse {
  success: boolean;
  labels: KanbanLabel[];
  grouped: Record<string, KanbanChat[]>; // keyed by label id (string) or "unlabeled"
  total: number;
  offset: number;
  limit: number;
  msg?: string;
}

export const kanbanAPI = {
  // Full board: labels + chats grouped by label column.
  getBoard: (params?: { search?: string; limit?: number; offset?: number }) =>
    client.post<KanbanBoardResponse>('/api/kaban/get_board', {
      search: params?.search || '',
      limit: params?.limit ?? 200,
      offset: params?.offset ?? 0,
    }),

  // Move a chat card into a column (label). Pass newLabelId=null for "Unlabeled".
  moveCard: (chatId: number, newLabelId: number | null, kanban_order = 0) =>
    client.post('/api/kaban/move_card', { chatId, newLabelId, kanban_order }),

  // Labels are managed through the shared chat_tags endpoints.
  getTags: () => client.get('/api/user/get_chat_tags'),

  addTag: (data: { title: string; hex: string }) =>
    client.post('/api/user/add_chat_tag', data),

  deleteTag: (labelId: number) =>
    client.post('/api/user/delete_chat_tag', { labelId }),
};
