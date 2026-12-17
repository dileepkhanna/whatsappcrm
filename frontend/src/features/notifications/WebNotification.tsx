/**
 * Web Notification — /user/web-notification
 * Uses the native browser Push API (no Firebase/FCM SDK).
 * Service worker: /sw.js  |  Backend: /api/webpush/*
 */
import { useState, useEffect, useCallback } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, Stack,
  Chip, IconButton, Tooltip, Switch, Divider, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Pagination, FormControlLabel,
} from '@mui/material';
import {
  Notifications as BellIcon,
  NotificationsOff as BellOffIcon,
  NotificationsActive as BellActiveIcon,
  Send as SendIcon,
  Refresh as RefreshIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  Computer as DeviceIcon,
  Settings as SettingsIcon,
  PlayArrow as TestIcon,
  History as HistoryIcon,
  Info as InfoIcon,
  Warning as WarningIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  webpushAPI,
  registerServiceWorker,
  subscribeToPush,
  unsubscribeFromPush,
  getCurrentSubscription,
  isPushSupported,
  urlBase64ToUint8Array,
} from '../../api/webpush.service';
import toast from 'react-hot-toast';
import PageLoader from '../../components/common/PageLoader';

// ─── Palette ──────────────────────────────────────────────────────────────────
const TEAL       = '#008069';
const TEAL_LIGHT = '#e7f7ee';
const TEAL_GRAD  = 'linear-gradient(135deg, #008069 0%, #25d366 100%)';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Subscription {
  id: number;
  sub_id: string;
  browser: string;
  user_agent: string;
  active: number;
  notify_messages: number;
  notify_broadcasts: number;
  notify_system: number;
  createdAt: string;
}

interface LogEntry {
  id: number;
  title: string;
  body: string;
  total_sent: number;
  succeeded: number;
  failed: number;
  sent_by: string;
  createdAt: string;
}

// ─── Helper: browser icon label ───────────────────────────────────────────────
const browserEmoji = (b: string) => {
  const m: Record<string, string> = { Chrome: '🟡', Firefox: '🦊', Edge: '🔵', Safari: '🔵', Opera: '🔴' };
  return m[b] || '🌐';
};

// ─── Main Component ───────────────────────────────────────────────────────────
const WebNotification = () => {
  const qc = useQueryClient();

  // ── State ──
  const [permState,     setPermState]     = useState<NotificationPermission>('default');
  const [swReady,       setSwReady]       = useState(false);
  const [currentSubId,  setCurrentSubId]  = useState<string | null>(null);
  const [subscribing,   setSubscribing]   = useState(false);
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [sendForm, setSendForm] = useState({ title: '', body: '', url: '' });
  const [logPage,       setLogPage]       = useState(1);

  // ── Browser support check ──
  const supported = isPushSupported();

  // ── Init: check permission + service worker on mount ──
  useEffect(() => {
    if (!supported) return;

    // Get current permission state
    setPermState(Notification.permission);

    // Register SW
    registerServiceWorker()
      .then(() => setSwReady(true))
      .catch((e) => console.warn('SW registration failed:', e.message));

    // Check if already subscribed
    getCurrentSubscription().then((sub) => {
      if (sub) {
        // Derive sub_id from endpoint
        const enc = new TextEncoder().encode(sub.endpoint);
        crypto.subtle.digest('SHA-256', enc).then((hash) => {
          const hex = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
          setCurrentSubId(hex.slice(0, 32));
        });
      }
    });

    // Listen for subscription changes from SW
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.addEventListener('message', (e) => {
        if (e.data?.type === 'PUSH_SUBSCRIPTION_CHANGED') {
          toast.success('Push subscription renewed automatically');
          qc.invalidateQueries({ queryKey: ['pushSubs'] });
        }
      });
    }
  }, [supported]);

  // ── Queries ──
  const vapidQuery = useQuery({
    queryKey: ['vapidKey'],
    queryFn:  webpushAPI.getVapidPublicKey,
    enabled:  supported,
  });

  const subsQuery = useQuery({
    queryKey: ['pushSubs'],
    queryFn:  webpushAPI.getMySubscriptions,
    enabled:  supported,
  });

  const logsQuery = useQuery({
    queryKey: ['pushLogs', logPage],
    queryFn:  () => webpushAPI.getNotificationLogs(logPage),
    enabled:  supported,
  });

  const subs: Subscription[]  = subsQuery.data?.data?.data || [];
  const logs: LogEntry[]       = logsQuery.data?.data?.data || [];
  const logPagination          = logsQuery.data?.data?.pagination || { totalPages: 1 };
  const vapidKey: string       = vapidQuery.data?.data?.publicKey || '';
  const activeSubs             = subs.filter(s => s.active === 1);

  // ── Subscribe mutation ──
  const handleSubscribe = useCallback(async () => {
    if (!vapidKey) { toast.error('Server configuration not ready'); return; }
    if (!swReady)  { toast.error('Service worker not ready'); return; }
    setSubscribing(true);
    try {
      // 1. Request permission
      const perm = await Notification.requestPermission();
      setPermState(perm);
      if (perm !== 'granted') {
        toast.error('Notification permission denied');
        setSubscribing(false);
        return;
      }

      // 2. Subscribe via PushManager
      const { sub_id } = await subscribeToPush(
        vapidKey,
        navigator.userAgent,
        (sub, ua) => webpushAPI.subscribe(sub, ua)
      );

      setCurrentSubId(sub_id);
      toast.success('Push notifications enabled!');
      qc.invalidateQueries({ queryKey: ['pushSubs'] });
    } catch (err: any) {
      toast.error(err.message || 'Failed to enable notifications');
    }
    setSubscribing(false);
  }, [vapidKey, swReady, qc]);

  // ── Unsubscribe mutation ──
  const handleUnsubscribe = useCallback(async () => {
    setSubscribing(true);
    try {
      await unsubscribeFromPush((endpoint) => webpushAPI.unsubscribe(endpoint));
      setCurrentSubId(null);
      toast.success('Notifications disabled');
      qc.invalidateQueries({ queryKey: ['pushSubs'] });
    } catch (err: any) {
      toast.error(err.message || 'Failed to disable notifications');
    }
    setSubscribing(false);
  }, [qc]);

  // ── Preference mutation ──
  const prefMutation = useMutation({
    mutationFn: ({ sub_id, prefs }: { sub_id: string; prefs: any }) =>
      webpushAPI.updatePreferences(sub_id, prefs),
    onSuccess: () => {
      toast.success('Preferences saved');
      qc.invalidateQueries({ queryKey: ['pushSubs'] });
    },
    onError: () => toast.error('Failed to save preferences'),
  });

  // ── Test push mutation ──
  const testMutation = useMutation({
    mutationFn: webpushAPI.sendTest,
    onSuccess: (res) => {
      if (res.data?.success) toast.success(res.data.msg);
      else toast.error(res.data?.msg || 'Test failed');
    },
    onError: () => toast.error('Test failed'),
  });

  // ── Send notification mutation ──
  const sendMutation = useMutation({
    mutationFn: () => webpushAPI.sendNotification(sendForm),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success(`Sent — ${res.data.succeeded} delivered`);
        setSendDialogOpen(false);
        setSendForm({ title: '', body: '', url: '' });
        qc.invalidateQueries({ queryKey: ['pushLogs'] });
      } else toast.error(res.data?.msg || 'Send failed');
    },
    onError: () => toast.error('Send failed'),
  });

  // ── Determine the current "subscribed" status ──
  const isSubscribed = permState === 'granted' && activeSubs.length > 0;
  const currentSub   = currentSubId ? subs.find(s => s.sub_id === currentSubId) : activeSubs[0];

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ maxWidth: 840, mx: 'auto' }}>

      {/* ── PAGE HEADER ── */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}>
        <Box sx={{ px: 3, py: 2.5, background: TEAL_GRAD, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 52, height: 52, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {isSubscribed ? <BellActiveIcon sx={{ fontSize: 28, color: '#fff' }} /> : <BellOffIcon sx={{ fontSize: 28, color: '#fff' }} />}
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '1.15rem', color: '#fff' }}>Web Notifications</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>
                {isSubscribed ? `Active on ${activeSubs.length} device(s)` : 'Enable real-time browser push alerts'}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Refresh">
              <IconButton size="small" onClick={() => { qc.invalidateQueries({ queryKey: ['pushSubs'] }); qc.invalidateQueries({ queryKey: ['pushLogs'] }); }}
                sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.18)', '&:hover': { bgcolor: 'rgba(255,255,255,0.32)' } }}>
                <RefreshIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
            {isSubscribed && (
              <>
                <Button size="small" variant="contained" startIcon={<TestIcon sx={{ fontSize: 16 }} />}
                  onClick={() => testMutation.mutate()} disabled={testMutation.isPending}
                  sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' } }}>
                  {testMutation.isPending ? <CircularProgress size={14} color="inherit" /> : 'Send Test'}
                </Button>
                <Button size="small" variant="contained" startIcon={<SendIcon sx={{ fontSize: 16 }} />}
                  onClick={() => setSendDialogOpen(true)}
                  sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' } }}>
                  Send Push
                </Button>
              </>
            )}
          </Box>
        </Box>
      </Paper>

      {/* ── NOT SUPPORTED ── */}
      {!supported && (
        <Alert severity="warning" sx={{ borderRadius: 2, mb: 3, fontSize: 13 }}>
          <strong>Browser not supported</strong> — Your browser doesn't support the Web Push API.
          Please use a modern browser (Chrome, Firefox, Edge) to enable push notifications.
        </Alert>
      )}

      {supported && (
        <Stack spacing={3}>

          {/* ── SUBSCRIPTION STATUS CARD ── */}
          <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <Box sx={{ px: 2.5, py: 1.75, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1 }}>
              <BellIcon sx={{ fontSize: 18, color: TEAL }} />
              <Typography fontWeight={700} fontSize={13} color="text.primary">SUBSCRIPTION STATUS</Typography>
            </Box>
            <Box sx={{ p: 3 }}>
              {/* Status banner */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, borderRadius: 2.5, mb: 2.5, bgcolor: isSubscribed ? '#f0fdf4' : permState === 'denied' ? '#fef2f2' : 'action.hover', border: '1.5px solid', borderColor: isSubscribed ? '#86efac' : permState === 'denied' ? '#fca5a5' : 'divider' }}>
                <Box sx={{ width: 44, height: 44, borderRadius: '12px', bgcolor: isSubscribed ? '#dcfce7' : permState === 'denied' ? '#fee2e2' : 'action.hover', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {isSubscribed
                    ? <CheckIcon sx={{ fontSize: 24, color: '#16a34a' }} />
                    : permState === 'denied'
                    ? <ErrorIcon sx={{ fontSize: 24, color: '#dc2626' }} />
                    : <BellOffIcon sx={{ fontSize: 24, color: 'text.secondary' }} />
                  }
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography fontWeight={700} fontSize={14} color={isSubscribed ? '#15803d' : permState === 'denied' ? '#dc2626' : 'text.primary'}>
                    {isSubscribed ? 'Notifications Enabled' : permState === 'denied' ? 'Notifications Blocked' : 'Notifications Disabled'}
                  </Typography>
                  <Typography fontSize={12.5} color="text.secondary">
                    {isSubscribed
                      ? `You'll receive real-time alerts on ${activeSubs.length} device(s) when new WhatsApp messages arrive.`
                      : permState === 'denied'
                      ? 'You blocked notifications in your browser. Reset permissions in your browser settings to re-enable.'
                      : 'Click "Enable Notifications" to receive browser push alerts for new messages.'}
                  </Typography>
                </Box>
                {permState !== 'denied' && (
                  <Button variant={isSubscribed ? 'outlined' : 'contained'} size="small"
                    onClick={isSubscribed ? handleUnsubscribe : handleSubscribe}
                    disabled={subscribing || !vapidKey}
                    sx={{
                      textTransform: 'none', fontWeight: 700, borderRadius: 2, px: 2.5, flexShrink: 0,
                      ...(isSubscribed
                        ? { borderColor: '#fca5a5', color: '#dc2626', '&:hover': { bgcolor: '#fee2e2', borderColor: '#ef4444' } }
                        : { bgcolor: TEAL, '&:hover': { bgcolor: '#006854' }, color: '#fff', boxShadow: 'none' }
                      )
                    }}>
                    {subscribing ? <CircularProgress size={16} color="inherit" />
                      : isSubscribed ? 'Disable' : 'Enable Notifications'}
                  </Button>
                )}
              </Box>

              {/* Permission state info */}
              {permState === 'denied' && (
                <Alert severity="error" icon={<WarningIcon />} sx={{ borderRadius: 2, fontSize: 12.5 }}>
                  Browser permission is blocked. Go to your browser's site settings and allow notifications for this site, then refresh the page.
                </Alert>
              )}

              {/* Stats row */}
              {activeSubs.length > 0 && (
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Active Devices', value: activeSubs.length, color: TEAL },
                    { label: 'Total Subscriptions', value: subs.length, color: 'text.secondary' },
                  ].map(s => (
                    <Paper key={s.label} variant="outlined" sx={{ px: 2.5, py: 1.5, borderRadius: 2, flex: '1 1 140px' }}>
                      <Typography sx={{ fontSize: 22, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</Typography>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>{s.label}</Typography>
                    </Paper>
                  ))}
                </Box>
              )}
            </Box>
          </Paper>

          {/* ── NOTIFICATION PREFERENCES (only if subscribed) ── */}
          {isSubscribed && currentSub && (
            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
              <Box sx={{ px: 2.5, py: 1.75, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1 }}>
                <SettingsIcon sx={{ fontSize: 18, color: TEAL }} />
                <Typography fontWeight={700} fontSize={13} color="text.primary">NOTIFICATION PREFERENCES</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>(for this device)</Typography>
              </Box>
              <Box sx={{ p: 3 }}>
                <Stack spacing={0} divider={<Divider />}>
                  {[
                    { key: 'notify_messages',   label: 'New WhatsApp Messages',    desc: 'Get notified when a new message arrives in your inbox',        value: currentSub.notify_messages },
                    { key: 'notify_broadcasts', label: 'Broadcast Campaign Updates', desc: 'Notify when a campaign completes or has an important update', value: currentSub.notify_broadcasts },
                    { key: 'notify_system',     label: 'System Alerts',             desc: 'Platform alerts, connection status, and important notices',   value: currentSub.notify_system },
                  ].map(pref => (
                    <Box key={pref.key} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 2, gap: 2 }}>
                      <Box>
                        <Typography fontSize={13.5} fontWeight={600}>{pref.label}</Typography>
                        <Typography variant="caption" color="text.secondary">{pref.desc}</Typography>
                      </Box>
                      <Switch
                        size="small"
                        checked={pref.value === 1}
                        onChange={(e) => {
                          const updated = {
                            notify_messages:   currentSub.notify_messages === 1,
                            notify_broadcasts: currentSub.notify_broadcasts === 1,
                            notify_system:     currentSub.notify_system === 1,
                            [pref.key]: e.target.checked,
                          };
                          prefMutation.mutate({ sub_id: currentSub.sub_id, prefs: updated });
                        }}
                        sx={{
                          '& .MuiSwitch-thumb': { bgcolor: pref.value === 1 ? TEAL : 'text.disabled' },
                          '& .MuiSwitch-track': { bgcolor: pref.value === 1 ? '#c8e6c9' : 'divider' },
                        }}
                      />
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Paper>
          )}

          {/* ── ACTIVE DEVICES ── */}
          {subs.length > 0 && (
            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
              <Box sx={{ px: 2.5, py: 1.75, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1 }}>
                <DeviceIcon sx={{ fontSize: 18, color: TEAL }} />
                <Typography fontWeight={700} fontSize={13} color="text.primary">SUBSCRIBED DEVICES</Typography>
              </Box>
              <Box>
                {subs.map((sub, i) => (
                  <Box key={sub.id} sx={{ display: 'flex', alignItems: 'center', gap: 2, px: 2.5, py: 1.75, borderBottom: i < subs.length - 1 ? '1px solid' : 'none', borderColor: 'divider' }}>
                    <Typography sx={{ fontSize: 22 }}>{browserEmoji(sub.browser)}</Typography>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                        <Typography fontSize={13.5} fontWeight={600}>{sub.browser || 'Unknown Browser'}</Typography>
                        <Chip label={sub.active === 1 ? 'Active' : 'Inactive'} size="small"
                          sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: sub.active === 1 ? '#dcfce7' : 'action.hover', color: sub.active === 1 ? '#15803d' : 'text.secondary' }} />
                        {currentSub?.sub_id === sub.sub_id && (
                          <Chip label="This device" size="small" sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#e0f2fe', color: '#0284c7' }} />
                        )}
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace', fontSize: 10 }}>
                        Subscribed {new Date(sub.createdAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={0.5}>
                      {[
                        { key: 'notify_messages',   label: 'Messages',   val: sub.notify_messages },
                        { key: 'notify_broadcasts', label: 'Broadcasts', val: sub.notify_broadcasts },
                        { key: 'notify_system',     label: 'System',     val: sub.notify_system },
                      ].map(p => (
                        <Chip key={p.key} label={p.label} size="small"
                          sx={{ height: 18, fontSize: 9, bgcolor: p.val === 1 ? '#dcfce7' : 'action.hover', color: p.val === 1 ? '#15803d' : 'text.disabled' }} />
                      ))}
                    </Stack>
                  </Box>
                ))}
              </Box>
            </Paper>
          )}

          {/* ── HOW IT WORKS ── */}
          {!isSubscribed && (
            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
              <Box sx={{ px: 2.5, py: 1.75, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1 }}>
                <InfoIcon sx={{ fontSize: 18, color: TEAL }} />
                <Typography fontWeight={700} fontSize={13} color="text.primary">HOW IT WORKS</Typography>
              </Box>
              <Box sx={{ p: 3 }}>
                <Stack spacing={2}>
                  {[
                    { n: '1', title: 'Allow notifications',    desc: 'Click "Enable Notifications" and allow when your browser asks for permission.' },
                    { n: '2', title: 'Receive instant alerts', desc: 'Get push notifications even when the browser tab is closed or minimised.' },
                    { n: '3', title: 'Control your alerts',    desc: 'Choose which events trigger notifications — messages, campaigns, or system alerts.' },
                    { n: '4', title: 'Click to open',          desc: 'Clicking any notification opens the relevant page directly.' },
                  ].map(s => (
                    <Box key={s.n} sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                      <Box sx={{ width: 26, height: 26, borderRadius: '50%', bgcolor: TEAL, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.1 }}>
                        <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>{s.n}</Typography>
                      </Box>
                      <Box>
                        <Typography fontSize={13.5} fontWeight={600}>{s.title}</Typography>
                        <Typography variant="caption" color="text.secondary">{s.desc}</Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Paper>
          )}

          {/* ── NOTIFICATION HISTORY ── */}
          <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <Box sx={{ px: 2.5, py: 1.75, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1 }}>
              <HistoryIcon sx={{ fontSize: 18, color: TEAL }} />
              <Typography fontWeight={700} fontSize={13} color="text.primary">NOTIFICATION HISTORY</Typography>
            </Box>
            {logsQuery.isLoading ? (
              <PageLoader inline subtitle="Loading history…" />
            ) : logs.length === 0 ? (
              <Box sx={{ p: 4, textAlign: 'center' }}>
                <HistoryIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                <Typography color="text.secondary" fontSize={13}>No notifications sent yet.</Typography>
              </Box>
            ) : (
              <>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: 'action.hover' }}>
                        {['Title', 'Body', 'Sent', 'OK', 'Failed', 'Time'].map(h => (
                          <TableCell key={h} sx={{ fontWeight: 700, fontSize: 11, color: 'text.primary', textTransform: 'uppercase', py: 1.5 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {logs.map(log => (
                        <TableRow key={log.id} hover sx={{ '&:hover': { bgcolor: 'action.hover' } }}>
                          <TableCell sx={{ py: 1.25, fontWeight: 600, fontSize: 13 }}>{log.title}</TableCell>
                          <TableCell sx={{ py: 1.25, fontSize: 12, color: 'text.secondary', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.body || '—'}</TableCell>
                          <TableCell sx={{ py: 1.25 }}><Chip label={log.total_sent} size="small" sx={{ height: 20, fontSize: 11, bgcolor: '#f0f9ff', color: '#0369a1', fontWeight: 700 }} /></TableCell>
                          <TableCell sx={{ py: 1.25 }}><Chip label={log.succeeded} size="small" sx={{ height: 20, fontSize: 11, bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700 }} /></TableCell>
                          <TableCell sx={{ py: 1.25 }}><Chip label={log.failed} size="small" sx={{ height: 20, fontSize: 11, bgcolor: log.failed > 0 ? '#fee2e2' : 'action.hover', color: log.failed > 0 ? '#dc2626' : 'text.disabled', fontWeight: 700 }} /></TableCell>
                          <TableCell sx={{ py: 1.25, fontSize: 12, color: 'text.secondary', whiteSpace: 'nowrap' }}>{new Date(log.createdAt).toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
                {logPagination.totalPages > 1 && (
                  <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                    <Pagination count={logPagination.totalPages} page={logPage}
                      onChange={(_, v) => setLogPage(v)} size="small" shape="rounded"
                      sx={{ '& .MuiPaginationItem-root.Mui-selected': { bgcolor: TEAL, color: '#fff' } }} />
                  </Box>
                )}
              </>
            )}
          </Paper>

        </Stack>
      )}

      {/* ════ DIALOG: Send Push Notification ════ */}
      <Dialog open={sendDialogOpen} onClose={() => setSendDialogOpen(false)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2.25, background: TEAL_GRAD }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <SendIcon sx={{ color: '#fff', fontSize: 22 }} />
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Send Push Notification</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Sent to all your active devices</Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => setSendDialogOpen(false)} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pt: 3, pb: 1 }}>
          <Stack spacing={2.5}>
            <TextField label="Title *" size="small" fullWidth
              placeholder="e.g. New message from John"
              value={sendForm.title}
              onChange={e => setSendForm(f => ({ ...f, title: e.target.value }))}
              inputProps={{ maxLength: 100 }}
              helperText={`${sendForm.title.length}/100`}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: TEAL } }} />
            <TextField label="Body" size="small" fullWidth multiline rows={3}
              placeholder="Notification message body..."
              value={sendForm.body}
              onChange={e => setSendForm(f => ({ ...f, body: e.target.value }))} />
            <TextField label="Click URL (optional)" size="small" fullWidth
              placeholder="/user/inbox"
              value={sendForm.url}
              onChange={e => setSendForm(f => ({ ...f, url: e.target.value }))}
              helperText="Where to navigate when the notification is clicked" />
            <Alert severity="info" sx={{ fontSize: 12, borderRadius: 2 }}>
              This will send to <strong>{activeSubs.length}</strong> active device(s) with "System Alerts" enabled.
            </Alert>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2.5, borderTop: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button onClick={() => setSendDialogOpen(false)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" disabled={sendMutation.isPending || !sendForm.title}
            onClick={() => sendMutation.mutate()}
            sx={{ textTransform: 'none', fontWeight: 700, bgcolor: TEAL, '&:hover': { bgcolor: '#006854' }, boxShadow: 'none', borderRadius: 2, px: 3 }}>
            {sendMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Send Now'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default WebNotification;
