/**
 * useFcmTokenSync
 *
 * Silently registers the current browser with Firebase Cloud Messaging so the
 * admin can send push notifications via the "Manual Web Push" screen.
 *
 * Flow:
 *  1. Fetch Firebase web-app config from the server (GET /api/user/get_fcm_data).
 *  2. Initialize a named Firebase app ("fcm-web-client").
 *  3. Register / wait for the firebase-messaging-sw.js service worker.
 *  4. Push the config to the SW via postMessage so it can handle background messages.
 *  5. Request Notification permission.
 *  6. Get the FCM registration token.
 *  7. Save the token to the backend (update_web_fcm_token / update_fcm_token).
 *
 * Runs once per browser session (sessionStorage flag).
 */

import { useEffect, useRef } from 'react';
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { client } from '../api/client';

const APP_NAME   = 'fcm-web-client';
const SESSION_KEY = 'fcm_token_synced_v2'; // v2 — clears old cached flag

function getOrCreateFirebaseApp(config: Record<string, string>): FirebaseApp {
  const existing = getApps().find((a) => a.name === APP_NAME);
  if (existing) return existing;
  return initializeApp(config, APP_NAME);
}

/** Register (or reuse) the Firebase messaging service worker. */
async function registerFcmServiceWorker(): Promise<ServiceWorkerRegistration> {
  if (!('serviceWorker' in navigator)) {
    throw new Error('Service workers not supported');
  }
  // Check if already registered at this path.
  const existing = await navigator.serviceWorker.getRegistration(
    '/firebase-messaging-sw.js',
  );
  if (existing) return existing;

  return navigator.serviceWorker.register('/firebase-messaging-sw.js', {
    scope: '/',
  });
}

/** Send the Firebase config to the SW so it can handle background messages. */
function notifyServiceWorker(
  reg: ServiceWorkerRegistration,
  config: Record<string, string>,
) {
  const target = reg.active || reg.installing || reg.waiting;
  if (!target) return;

  const send = () =>
    target.postMessage({ type: 'INIT_FCM', config });

  if (target.state === 'activated') {
    send();
  } else {
    target.addEventListener('statechange', () => {
      if (target.state === 'activated') send();
    });
  }
}

export function useFcmTokenSync(role: 'user' | 'agent' | 'admin' | null) {
  const didRun = useRef(false);

  useEffect(() => {
    if (role !== 'user' && role !== 'agent') return;
    if (sessionStorage.getItem(SESSION_KEY)) return;
    if (didRun.current) return;
    didRun.current = true;

    (async () => {
      try {
        // 1. Check browser support for FCM.
        const supported = await isSupported();
        if (!supported) {
          console.warn('[FCM] Not supported in this browser.');
          return;
        }

        // 2. Fetch Firebase config from server.
        const res = await client.get('/api/user/get_fcm_data');
        const cfg = res.data?.data;

        if (!cfg?.fcm_apiKey || !cfg?.fcm_projectId || !cfg?.fcm_appId) {
          console.warn('[FCM] Config not set by admin yet.');
          return;
        }

        if (!cfg.fcm_vapidKey) {
          console.warn('[FCM] VAPID key missing — cannot register.');
          return;
        }

        const firebaseConfig = {
          apiKey:            cfg.fcm_apiKey,
          authDomain:        cfg.fcm_authDomain        || '',
          projectId:         cfg.fcm_projectId,
          storageBucket:     cfg.fcm_storageBucket     || '',
          messagingSenderId: cfg.fcm_messagingSenderId || '',
          appId:             cfg.fcm_appId,
          measurementId:     cfg.fcm_measurementId     || '',
        };

        // 3. Register the FCM service worker.
        let swReg: ServiceWorkerRegistration;
        try {
          swReg = await registerFcmServiceWorker();
          // Wait until SW is ready.
          await navigator.serviceWorker.ready;
        } catch (swErr: any) {
          console.warn('[FCM] SW registration failed:', swErr?.message);
          return;
        }

        // 4. Push config to the SW so it can handle background pushes.
        notifyServiceWorker(swReg, firebaseConfig);

        // 5. Request notification permission.
        if (Notification.permission === 'denied') {
          console.warn('[FCM] Notification permission denied by user.');
          return;
        }
        if (Notification.permission !== 'granted') {
          const perm = await Notification.requestPermission();
          if (perm !== 'granted') {
            console.warn('[FCM] Notification permission not granted.');
            return;
          }
        }

        // 6. Initialize Firebase app and get FCM token.
        const app       = getOrCreateFirebaseApp(firebaseConfig);
        const messaging = getMessaging(app);

        const token = await getToken(messaging, {
          vapidKey:            cfg.fcm_vapidKey,
          serviceWorkerRegistration: swReg,
        });

        if (!token) {
          console.warn('[FCM] No token returned — check VAPID key and domain.');
          return;
        }

        // 7. Save token to backend.
        const endpoint =
          role === 'agent'
            ? '/api/agent/update_fcm_token'
            : '/api/user/update_web_fcm_token';

        await client.post(endpoint, {
          token,
          otherMetaData: {
            browser:        navigator.userAgent,
            registeredAt:   new Date().toISOString(),
          },
        });

        console.log('[FCM] Token registered successfully.');
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch (err: any) {
        // Never throw to UI — this is a background task.
        console.warn('[FCM] Token sync failed:', err?.message || err);
      }
    })();
  }, [role]);
}
