import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Close as CloseIcon,
  RocketLaunch as PublishIcon,
  LinkOff as UnlinkIcon,
  ErrorOutlined as ErrorIcon,
  WarningAmber as WarnIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { client } from '../../../api/client';
import type { Issue } from './flowUtils';

type Chatbot = { id: number; title: string; flow_id: string; origin: string; active: number; source: string };
type Origin = { title: string; code: string; data: any };

const SOURCES = ['wa_chatbot', 'instagram_chatbot', 'instagram_comment'];

const originLabel = (raw: string) => {
  try {
    const o = JSON.parse(raw);
    const code = { META: 'WhatsApp Cloud API', QR: 'WhatsApp QR', TELEGRAM: 'Telegram', INSTAGRAM: 'Instagram DM', INSTAGRAM_COMMENT: 'Instagram comments' }[o?.code as string] || o?.code;
    return o?.title && o.title !== 'Meta' ? `${code} · ${o.title}` : code;
  } catch {
    return 'Unknown channel';
  }
};

export const PublishPanel = ({
  flowId,
  flowDbId,
  flowName,
  flowSource = 'wa_chatbot',
  flowActive,
  dirty,
  issues,
  onSave,
  onSetFlowActive,
  onFocusNode,
  onClose,
}: {
  flowId: string | null;
  flowDbId: number | null;
  flowName: string;
  flowSource?: string;
  flowActive: boolean;
  dirty: boolean;
  issues: Issue[];
  onSave: () => Promise<boolean>;
  onSetFlowActive: (active: boolean) => Promise<void>;
  onFocusNode: (id: string) => void;
  onClose: () => void;
}) => {
  const [bots, setBots] = useState<Chatbot[]>([]);
  const [origins, setOrigins] = useState<Origin[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [originIdx, setOriginIdx] = useState<number | ''>('');
  const [title, setTitle] = useState(flowName || 'My chatbot');

  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');

  const load = useCallback(async () => {
    if (!flowId) return;
    setLoading(true);
    try {
      const [botRes, originRes] = await Promise.all([
        Promise.all(SOURCES.map((s) => client.get('/api/chatbot/get_beta_chatbots', { params: { type: s } }))),
        client.get('/api/chat_flow/get_origians'),
      ]);
      const all: Chatbot[] = botRes.flatMap((r) => r.data?.data || []);
      setBots(all.filter((b) => b.flow_id === flowId));
      // Only channels that can run this flow's source.
      const allowed = flowSource === 'instagram_chatbot' ? ['INSTAGRAM'] : flowSource === 'instagram_comment' ? ['INSTAGRAM_COMMENT', 'INSTAGRAM'] : ['META', 'QR', 'TELEGRAM'];
      setOrigins(
        (originRes.data?.data || [])
          .filter((o: Origin) => allowed.includes(o.code))
          .map((o: Origin) => (flowSource === 'instagram_comment' && o.code === 'INSTAGRAM' ? { ...o, code: 'INSTAGRAM_COMMENT' } : o)),
      );
    } catch {
      toast.error('Could not load channels');
    } finally {
      setLoading(false);
    }
  }, [flowId, flowSource]);

  useEffect(() => {
    load();
  }, [load]);

  const ensureSaved = async () => {
    if (!dirty && flowId) return true;
    const ok = await onSave();
    if (!ok) toast.error('Save the flow first');
    return ok;
  };

  const toggleBot = async (bot: Chatbot, on: boolean) => {
    if (on && errors.length) {
      toast.error('Fix the errors below before going live');
      return;
    }
    if (on && !(await ensureSaved())) return;
    setBusy(`bot-${bot.id}`);
    try {
      const res = await client.post('/api/chatbot/change_beta_bot_status', { id: bot.id, status: on });
      if (res.data?.success) {
        toast.success(on ? 'Chatbot is live' : 'Chatbot turned off');
        await load();
      } else toast.error(res.data?.msg || 'Could not change status');
    } catch {
      toast.error('Could not change status');
    } finally {
      setBusy(null);
    }
  };

  const disconnect = async (bot: Chatbot) => {
    if (!window.confirm(`Disconnect “${bot.title}” from this flow? The chatbot is deleted; the flow stays.`)) return;
    setBusy(`del-${bot.id}`);
    try {
      const res = await client.post('/api/chatbot/del_beta_chatbot', { id: bot.id });
      if (res.data?.success) {
        toast.success('Disconnected');
        await load();
      } else toast.error(res.data?.msg || 'Could not disconnect');
    } finally {
      setBusy(null);
    }
  };

  const connect = async () => {
    if (originIdx === '') return;
    if (errors.length) {
      toast.error('Fix the errors below before connecting');
      return;
    }
    if (!(await ensureSaved())) return;
    setBusy('connect');
    try {
      const res = await client.post('/api/chatbot/add_beta_chatbot', {
        title: title.trim() || flowName || 'Chatbot',
        origin: origins[originIdx as number],
        flow: { id: flowDbId ?? flowId, flow_id: flowId },
      });
      if (res.data?.success) {
        toast.success('Connected — the chatbot is live');
        setOriginIdx('');
        await load();
      } else toast.error(res.data?.msg || 'Could not connect');
    } catch {
      toast.error('Could not connect');
    } finally {
      setBusy(null);
    }
  };

  const toggleFlow = async (on: boolean) => {
    if (on && errors.length) {
      toast.error('Fix the errors below before activating');
      return;
    }
    setBusy('flow');
    try {
      await onSetFlowActive(on);
    } finally {
      setBusy(null);
    }
  };

  const liveBots = bots.filter((b) => Number(b.active) === 1);
  const status = !flowId ? 'Draft' : !flowActive ? 'Paused' : liveBots.length ? 'Live' : 'Not connected';
  const statusColor = { Draft: '#64748b', Paused: '#d97706', Live: '#16a34a', 'Not connected': '#0284c7' }[status];

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        <PublishIcon sx={{ color: '#008069' }} />
        <Box sx={{ flex: 1 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 14 }}>Publish & activate</Typography>
          <Typography sx={{ fontSize: 11.5, color: statusColor, fontWeight: 700 }}>● {status}</Typography>
        </Box>
        <Tooltip title="Refresh">
          <IconButton size="small" onClick={load} disabled={!flowId}>
            <RefreshIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </Tooltip>
        <IconButton size="small" onClick={onClose}>
          <CloseIcon sx={{ fontSize: 19 }} />
        </IconButton>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
        {!flowId ? (
          <Alert severity="info" action={<Button size="small" onClick={() => onSave()}>Save</Button>}>
            Save this flow once to publish it.
          </Alert>
        ) : (
          <>
            {dirty && (
              <Alert severity="warning" sx={{ mb: 2 }} action={<Button size="small" onClick={() => onSave()}>Save</Button>}>
                You have unsaved changes. Live chats use the last saved version.
              </Alert>
            )}

            {/* Checks */}
            <Typography sx={{ fontSize: 11, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '.5px', mb: 1 }}>
              Pre-publish check
            </Typography>
            {issues.length === 0 ? (
              <Alert severity="success" sx={{ mb: 2 }}>No problems found.</Alert>
            ) : (
              <Box sx={{ mb: 2, border: '1px solid', borderColor: 'divider', borderRadius: '10px', overflow: 'hidden' }}>
                {[...errors, ...warnings].slice(0, 12).map((i) => (
                  <Box
                    key={i.id}
                    onClick={() => i.nodeId && onFocusNode(i.nodeId)}
                    sx={{ display: 'flex', gap: 1, px: 1.25, py: 0.85, fontSize: 12, cursor: i.nodeId ? 'pointer' : 'default', borderTop: '1px solid', borderColor: 'divider', '&:first-of-type': { borderTop: 'none' }, '&:hover': { bgcolor: 'action.hover' } }}
                  >
                    {i.level === 'error' ? <ErrorIcon sx={{ fontSize: 16, color: '#dc2626', mt: '1px' }} /> : <WarnIcon sx={{ fontSize: 16, color: '#d97706', mt: '1px' }} />}
                    <span>{i.text}</span>
                  </Box>
                ))}
                {issues.length > 12 && <Typography sx={{ fontSize: 11.5, color: 'text.secondary', px: 1.25, py: 0.75 }}>+{issues.length - 12} more</Typography>}
              </Box>
            )}

            {/* Flow on/off */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: '12px', mb: 2 }}>
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontWeight: 700, fontSize: 13 }}>Flow active</Typography>
                <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
                  {flowActive ? 'Chatbots connected below run this flow.' : 'Paused: no chatbot runs this flow until you turn it back on.'}
                </Typography>
              </Box>
              {busy === 'flow' ? <CircularProgress size={20} /> : <Switch checked={flowActive} onChange={(e) => toggleFlow(e.target.checked)} color="success" />}
            </Box>

            {/* Channels */}
            <Typography sx={{ fontSize: 11, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '.5px', mb: 1 }}>
              Channels using this flow
            </Typography>
            {loading ? (
              <Box sx={{ textAlign: 'center', py: 2 }}>
                <CircularProgress size={22} />
              </Box>
            ) : bots.length === 0 ? (
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2 }}>Not connected to any channel yet.</Typography>
            ) : (
              <Box sx={{ mb: 1 }}>
                {bots.map((b) => (
                  <Box key={b.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.25, mb: 1, border: '1px solid', borderColor: Number(b.active) ? '#86efac' : 'divider', bgcolor: Number(b.active) ? '#f0fdf4' : 'transparent', borderRadius: '10px' }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 600, fontSize: 13 }} noWrap>{b.title}</Typography>
                      <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }} noWrap>{originLabel(b.origin)}</Typography>
                    </Box>
                    {busy === `bot-${b.id}` ? <CircularProgress size={20} /> : <Switch size="small" checked={Number(b.active) === 1} onChange={(e) => toggleBot(b, e.target.checked)} color="success" />}
                    <Tooltip title="Disconnect">
                      <span>
                        <IconButton size="small" onClick={() => disconnect(b)} disabled={!!busy}>
                          <UnlinkIcon sx={{ fontSize: 17 }} />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Box>
                ))}
                <Typography sx={{ fontSize: 11, color: 'text.secondary', mb: 2 }}>
                  Turning a chatbot on turns off your other chatbots on the same channel (one active chatbot per channel).
                </Typography>
              </Box>
            )}

            <Divider sx={{ my: 2 }} />
            <Typography sx={{ fontSize: 11, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '.5px', mb: 1.25 }}>
              Connect to a channel
            </Typography>
            <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
              <InputLabel>Channel</InputLabel>
              <Select label="Channel" value={originIdx} onChange={(e) => setOriginIdx(e.target.value as number)}>
                {origins.map((o, i) => (
                  <MenuItem key={`${o.code}-${i}`} value={i}>
                    {originLabel(JSON.stringify(o))}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField fullWidth size="small" label="Chatbot name" value={title} onChange={(e) => setTitle(e.target.value)} sx={{ mb: 1.5 }} />
            <Button
              fullWidth
              variant="contained"
              disableElevation
              disabled={originIdx === '' || busy === 'connect'}
              onClick={connect}
              startIcon={busy === 'connect' ? <CircularProgress size={16} color="inherit" /> : <PublishIcon />}
              sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#008069', borderRadius: '10px', '&:hover': { bgcolor: '#006854' } }}
            >
              Connect & go live
            </Button>
            {errors.length > 0 && (
              <Typography sx={{ fontSize: 11.5, color: '#dc2626', mt: 1 }}>Fix {errors.length} error{errors.length > 1 ? 's' : ''} above to publish.</Typography>
            )}
          </>
        )}
      </Box>
    </Box>
  );
};
