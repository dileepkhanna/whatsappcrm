import { client } from './client';

export const webpushAPI = {
  getVapidPublicKey: () =>
    client.get('/api/webpush/vapid-public-key'),

  subscribe: (subscription: PushSubscription, userAgent: string) =>
    client.post('/api/webpush/subscribe', {
      subscription: JSON.parse(JSON.stringify(subscription)),
      userAgent,
    }),

  unsubscribe: (endpoint: string) =>
    client.post('/api/webpush/unsubscribe', { endpoint }),

  getMySubscriptions: () =>
    client.get('/api/webpush/my-subscriptions'),

  updatePreferences: (sub_id: string, prefs: {
    notify_messages: boolean;
    notify_broadcasts: boolean;
    notify_system: boolean;
  }) => client.post('/api/webpush/update-preferences', { sub_id, ...prefs }),

  sendTest: () =>
    client.post('/api/webpush/send-test', {}),

  sendNotification: (data: { title: string; body?: string; icon?: string; url?: string }) =>
    client.post('/api/webpush/send-notification', data),

  getNotificationLogs: (page = 1, limit = 20) =>
    client.get('/api/webpush/notification-logs', { params: { page, limit } }),
};

// ── Browser Push helpers (no external SDK) ────────────────────────────────────

/** Convert a URL-safe base64 string to a Uint8Array (required by PushManager) */
export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

/** Register the service worker and return the registration */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration> {
  if (!('serviceWorker' in navigator)) throw new Error('Service workers not supported');
  return navigator.serviceWorker.register('/sw.js', { scope: '/' });
}

/** Subscribe to push, save to server, return sub_id */
export async function subscribeToPush(
  vapidPublicKey: string,
  userAgent: string,
  saveToServer: (sub: PushSubscription, ua: string) => Promise<any>
): Promise<{ subscription: PushSubscription; sub_id: string }> {
  const reg = await registerServiceWorker();
  await navigator.serviceWorker.ready;

  const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);
  const subscription = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  });

  const res = await saveToServer(subscription, userAgent);
  return { subscription, sub_id: res?.data?.sub_id || '' };
}

/** Unsubscribe from push and remove from server */
export async function unsubscribeFromPush(
  removeFromServer: (endpoint: string) => Promise<any>
): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.getRegistration('/');
  if (!reg) return;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  await sub.unsubscribe();
  await removeFromServer(sub.endpoint);
}

/** Get current push subscription (null if not subscribed) */
export async function getCurrentSubscription(): Promise<PushSubscription | null> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  const reg = await navigator.serviceWorker.getRegistration('/');
  if (!reg) return null;
  return reg.pushManager.getSubscription();
}

/** Check if push is supported in this browser */
export function isPushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}
