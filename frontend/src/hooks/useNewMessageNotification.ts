/**
 * useNewMessageNotification
 *
 * Listens to the `message.new` socket event and fires:
 *  1. A browser Push Notification (Notification API) — visible even when the
 *     tab is in the background or another window is focused.
 *  2. An in-app toast — a styled div injected at the top-right that shows the
 *     sender, message preview, and a "View" button.
 *
 * Suppresses both when:
 *  - The message was sent by the account owner (route === 'OUTGOING').
 *  - The user is already on /user/inbox (they can see the message in real-time).
 */

import { useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSocket } from './useSocket';
// WhatsApp notification tone. Vite bundles this asset and returns a hashed URL.
import notificationSoundUrl from '../assets/WhatsAppAudio.mpeg';

// ── Helpers ────────────────────────────────────────────────────────────────────

function buildPreview(message: any): { title: string; body: string; icon: string } {
  const sender = message?.senderName || message?.senderMobile || 'New message';
  const ctx    = message?.msgContext  || {};
  let body     = '';

  switch (message?.type) {
    case 'text':     body = ctx?.text?.body             || 'New message';       break;
    case 'image':    body = `📷 ${ctx?.image?.caption  || 'Photo'}`;           break;
    case 'video':    body = `🎥 ${ctx?.video?.caption  || 'Video'}`;           break;
    case 'audio':    body = '🎵 Voice message';                                  break;
    case 'document': body = `📄 ${ctx?.document?.filename || 'Document'}`;     break;
    case 'location': body = '📍 Location shared';                                break;
    case 'sticker':  body = '🎨 Sticker';                                        break;
    case 'reaction': body = `${ctx?.reaction?.emoji || '👍'} Reaction`;        break;
    default:         body = 'New message';                                        break;
  }

  if (body.length > 100) body = body.slice(0, 97) + '…';

  return {
    title: sender,
    body,
    icon: message?.profileImage || '/favicon.svg',
  };
}

// ── In-app toast ───────────────────────────────────────────────────────────────

let toastCount = 0;

function showInAppToast(
  title: string,
  body: string,
  icon: string,
  onView: () => void,
) {
  const id  = `msg-toast-${++toastCount}`;
  const el  = document.createElement('div');
  el.id     = id;
  el.setAttribute('role', 'alert');
  el.style.cssText = `
    position: fixed;
    top: ${64 + (toastCount % 5) * 90}px;
    right: 16px;
    z-index: 9999;
    width: 320px;
    background: var(--mui-palette-background-paper, #fff);
    color: var(--mui-palette-text-primary, #111);
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.18);
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 12px 14px;
    font-family: inherit;
    animation: msgToastIn 0.25s ease;
    border-left: 4px solid #25d366;
    cursor: pointer;
    transition: transform 0.15s, box-shadow 0.15s;
  `;

  // Inject keyframes once
  if (!document.getElementById('msg-toast-style')) {
    const style = document.createElement('style');
    style.id    = 'msg-toast-style';
    style.textContent = `
      @keyframes msgToastIn  { from { opacity:0; transform:translateX(110%) } to { opacity:1; transform:translateX(0) } }
      @keyframes msgToastOut { from { opacity:1; transform:translateX(0)    } to { opacity:0; transform:translateX(110%) } }
    `;
    document.head.appendChild(style);
  }

  el.innerHTML = `
    <img src="${icon}" alt="" width="36" height="36"
      style="border-radius:50%;object-fit:cover;flex-shrink:0;background:#e0e0e0;"
      onerror="this.src='/favicon.svg'" />
    <div style="flex:1;min-width:0">
      <div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${title}</div>
      <div style="font-size:12px;color:#666;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${body}</div>
    </div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex-shrink:0">
      <button id="${id}-view" style="
        background:#25d366;color:#fff;border:none;border-radius:6px;
        padding:3px 10px;font-size:11px;font-weight:700;cursor:pointer;">
        View
      </button>
      <button id="${id}-close" style="
        background:transparent;border:none;cursor:pointer;
        font-size:14px;color:#999;line-height:1;padding:0;">✕</button>
    </div>
  `;

  document.body.appendChild(el);

  const dismiss = () => {
    el.style.animation = 'msgToastOut 0.2s ease forwards';
    setTimeout(() => el.remove(), 220);
  };

  document.getElementById(`${id}-view`)?.addEventListener('click', (e) => {
    e.stopPropagation();
    onView();
    dismiss();
  });

  document.getElementById(`${id}-close`)?.addEventListener('click', (e) => {
    e.stopPropagation();
    dismiss();
  });

  el.addEventListener('click', () => { onView(); dismiss(); });

  // Auto-dismiss after 6 seconds
  setTimeout(dismiss, 6000);
}

// ── Notification sound ──────────────────────────────────────────────────────────
// Plays the bundled WhatsApp notification tone. A single reused <audio> element
// avoids re-fetching the file each time. Browsers block audio until the user has
// interacted with the page once, so we "unlock" it on first interaction below.

let audioEl: HTMLAudioElement | null = null;

function getAudio(): HTMLAudioElement {
  if (!audioEl) {
    audioEl = new Audio(notificationSoundUrl);
    audioEl.preload = 'auto';
    audioEl.volume = 0.7;
  }
  return audioEl;
}

function playNotificationSound() {
  try {
    const a = getAudio();
    a.currentTime = 0;
    const p = a.play();
    if (p && typeof p.catch === 'function') p.catch(() => { /* autoplay blocked — ignore */ });
  } catch {
    /* audio not available — ignore */
  }
}

// ── Browser push notification ──────────────────────────────────────────────────

async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied')  return false;
  const perm = await Notification.requestPermission();
  return perm === 'granted';
}

function showBrowserNotification(
  title: string,
  body: string,
  icon: string,
  onClick: () => void,
) {
  if (Notification.permission !== 'granted') return;

  const n = new Notification(title, {
    body,
    icon,
    badge: '/favicon.svg',
    tag: 'whatscrm-message',       // replaces previous notification of same type
    renotify: true,
    silent: false,
  });

  n.onclick = () => {
    window.focus();
    onClick();
    n.close();
  };

  // Auto-close after 8 seconds
  setTimeout(() => n.close(), 8000);
}

// ── Hook ───────────────────────────────────────────────────────────────────────

export function useNewMessageNotification() {
  const { listen }  = useSocket();
  const navigate    = useNavigate();
  const location    = useLocation();
  const permAsked   = useRef(false);

  // Ask for Notification permission once (silently, on first message)
  const ensurePermission = useCallback(async () => {
    if (permAsked.current) return;
    permAsked.current = true;
    await requestNotificationPermission();
  }, []);

  // Unlock audio on the first user interaction so the very first message sound
  // isn't blocked by the browser's autoplay policy. We do a silent play/pause to
  // mark the element as user-activated.
  useEffect(() => {
    const unlock = () => {
      try {
        const a = getAudio();
        const prevVol = a.volume;
        a.volume = 0;
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(() => { a.pause(); a.currentTime = 0; a.volume = prevVol; })
            .catch(() => { a.volume = prevVol; });
        } else {
          a.pause(); a.currentTime = 0; a.volume = prevVol;
        }
      } catch { /* ignore */ }
    };
    window.addEventListener('click', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    const off = listen('message.new', async (data: any) => {
      const message = data?.message || data;
      const chatId  = data?.chat_id || message?.chatId;

      // Skip outgoing messages.
      if (message?.route === 'OUTGOING') return;

      // Play the notification sound for EVERY incoming message — including while
      // the user is on the inbox page (that's exactly when a fresh reply "ding"
      // is most useful).
      playNotificationSound();

      // Skip the toast + browser popup if the user is actively viewing the inbox
      // (they can already see the message arrive live). The sound above still plays.
      if (location.pathname.startsWith('/user/inbox')) return;

      await ensurePermission();

      const { title, body, icon } = buildPreview(message);
      const inboxUrl = chatId
        ? `/user/inbox?chat=${encodeURIComponent(chatId)}`
        : '/user/inbox';

      const goToChat = () => navigate(inboxUrl);

      // 1. Browser push notification (works when tab is in background)
      showBrowserNotification(title, body, icon, goToChat);

      // 2. In-app toast (visible while on any other page in the app)
      showInAppToast(title, body, icon, goToChat);
    });

    return off;
  }, [listen, navigate, location.pathname, ensurePermission]);
}
