import { client } from './client';

// A single small-talk line used by the warmer (warmer_script table).
export interface WarmerScriptMessage {
  id: number;
  uid?: string;
  message: string;
  createdAt: string;
}

// The warmer config row (warmers table).
export interface WarmerConfig {
  id: number;
  uid: string;
  instances: string[]; // uniqueIds of QR devices in the warm pool
  is_active: 0 | 1;
  createdAt?: string;
}

export const warmerAPI = {
  // Warmer config for the current user (device pool + active flag).
  getMyWarmer: () => client.get('/api/user/get_my_warmer'),

  // Script messages (the pool of texts the devices send each other).
  getScriptMessages: () => client.get('/api/user/get_warmer_script'),

  addScriptMessage: (message: string) =>
    client.post('/api/user/add_warmer_message', { message }),

  deleteScriptMessage: (id: number) =>
    client.post('/api/user/del_warmer_msg', { id }),

  // Toggle the warmer on/off.
  changeStatus: (active: boolean) =>
    client.post('/api/user/change_warmer_status', { status: active ? 1 : 0 }),

  // Add/remove a QR device from the warm pool (server toggles membership).
  toggleDevice: (instance: string) =>
    client.post('/api/user/add_ins_to_warm', { instance }),

  // Connected QR devices available to add to the pool.
  getDevices: () => client.get('/api/qr/get_all'),
};
