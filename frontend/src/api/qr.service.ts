import { client } from './client';

export interface QRInstance {
  id: number;
  uid: string;
  title: string;
  uniqueId: string;
  number: string | null;
  status: string; // 'GENERATING' | 'connected' | 'disconnected' | 'INACTIVE'
  qr?: string;
  createdAt?: string;
}

export interface CreateQRRequest {
  title: string;
  uniqueId: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  msg?: string;
  data?: T;
  err?: string;
}

export const qrAPI = {
  // Get all QR instances for the current user
  getAllInstances: () =>
    client.get<ApiResponse<QRInstance[]>>('/api/qr/get_all'),

  // Create a new QR instance (QR arrives via socket afterwards)
  createInstance: (data: CreateQRRequest) =>
    client.post<ApiResponse>('/api/qr/gen_qr', data),

  // Delete / logout an instance
  deleteInstance: (uniqueId: string) =>
    client.post<ApiResponse>('/api/qr/del_instance', { uniqueId }),

  // Change presence status (available / unavailable)
  changeStatus: (insId: string, status: 'available' | 'unavailable') =>
    client.post<ApiResponse>('/api/qr/change_instance_status', { insId, status }),
};

// ── Status helpers ────────────────────────────────────────────────────────────
// Backend uses mixed casing: 'connected' (open), 'disconnected', 'GENERATING',
// 'INACTIVE'. Normalize to a small UI-friendly set.
export type QRUiStatus = 'CONNECTED' | 'GENERATING' | 'INACTIVE';

export function normalizeStatus(status?: string): QRUiStatus {
  const s = (status || '').toLowerCase();
  if (s === 'connected' || s === 'active') return 'CONNECTED';
  if (s === 'generating') return 'GENERATING';
  return 'INACTIVE';
}
