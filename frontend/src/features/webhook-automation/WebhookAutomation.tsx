/**
 * Webhook Automation — /user/webhook-automation
 * Tabs: My Automations | Manage Webhooks | Webhook Logs | How to Use
 */
import { useState, useCallback } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, Alert,
  Chip, Stack, IconButton, Tooltip, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Select, MenuItem, FormControl, InputLabel,
  Tabs, Tab, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Switch, Pagination, InputAdornment,
  Collapse, Autocomplete,
} from '@mui/material';
import {
  Webhook as WebhookIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  ContentCopy as CopyIcon,
  Info as InfoIcon,
  Code as CodeIcon,
  CheckCircle as CheckIcon,
  AccountTree as FlowIcon,
  Refresh as RefreshIcon,
  PlayArrow as ActiveIcon,
  Pause as PauseIcon,
  Close as CloseIcon,
  Key as KeyIcon,
  Edit as EditIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  ExpandMore as ExpandIcon,
  ExpandLess as CollapseIcon,
  Circle as DotIcon,
  Visibility as ViewIcon,
  DeleteSweep as ClearIcon,
  ContentPaste as PayloadIcon,
  Timer as TimerIcon,
  Link as LinkIcon,
  Lock as LockIcon,
  EventNote as EventIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import toast from 'react-hot-toast';
import PageLoader from '../../components/common/PageLoader';

// ─── Palette ──────────────────────────────────────────────────────────────────
const PURPLE       = '#7c3aed';
const PURPLE_LIGHT = '#ede9fe';
const PURPLE_GRAD  = 'linear-gradient(135deg, #7c3aed 0%, #a78bfa 100%)';

// ─── Event options ────────────────────────────────────────────────────────────
const EVENT_OPTIONS = [
  'message', 'button_reply', 'form_submission', 'contact_created',
  'order_placed', 'payment_received', 'flow_completed', 'custom',
];

// ─── API layer ────────────────────────────────────────────────────────────────
const api = {
  getMe:       () => client.get('/api/user/get_me?userOnly=true'),
  generateKey: () => client.get('/api/user/generate_api_keys'),
  getFlows:    () => client.get('/api/chat_flow/get_flows_beta?type=all'),
  getBots:     () => client.get('/api/chatbot/get_beta_chatbots?type=webhook_automation'),
  createBot:   (d: any) => client.post('/api/chatbot/add_beta_chatbot', d),
  toggleBot:   (id: number, status: boolean) =>
    client.post('/api/chatbot/change_beta_bot_status', { id, status }),
  deleteBot:   (id: number) => client.post('/api/chatbot/del_beta_chatbot', { id }),

  // Webhooks
  getWebhooks: () => client.get('/api/webhook/get_webhooks'),
  addWebhook:  (d: any) => client.post('/api/webhook/add_webhook', d),
  updateWebhook: (d: any) => client.post('/api/webhook/update_webhook', d),
  toggleWebhook: (webhook_id: string) =>
    client.post('/api/webhook/toggle_webhook', { webhook_id }),
  deleteWebhook: (webhook_id: string) =>
    client.post('/api/webhook/delete_webhook', { webhook_id }),

  // Logs
  getLogs: (params: Record<string, any>) =>
    client.get('/api/webhook/get_webhook_logs', { params }),
  getLog:  (id: number) => client.get(`/api/webhook/get_webhook_log/${id}`),
  deleteLogs: (d: any) => client.post('/api/webhook/delete_webhook_logs', d),
};

// ─── Types ────────────────────────────────────────────────────────────────────
interface Flow    { id: number; flow_id: string; name: string; source: string; }
interface Bot     { id: number; title: string; flow_id: string; active: number; origin: string; createdAt: string; }
interface Webhook { id: number; webhook_id: string; name: string; description: string; events: string[]; secret: string; active: number; createdAt: string; }
interface LogRow  { id: number; webhook_id: string; method: string; status_code: number; status: 'success'|'error'|'pending'; source_ip: string; duration_ms: number; error_msg: string; createdAt: string; }

// ─── Helpers ──────────────────────────────────────────────────────────────────
const TabPanel = ({ value, idx, children }: { value: number; idx: number; children: React.ReactNode }) =>
  value === idx ? <Box sx={{ pt: 3 }}>{children}</Box> : null;

const Code = ({ code, onCopy }: { code: string; onCopy?: () => void }) => (
  <Paper variant="outlined" sx={{ borderRadius: 2, bgcolor: '#1e1e2e', borderColor: '#333', position: 'relative', mt: 1 }}>
    {onCopy && (
      <Tooltip title="Copy">
        <IconButton size="small" onClick={onCopy}
          sx={{ position: 'absolute', top: 6, right: 6, color: '#9ca3af' }}>
          <CopyIcon sx={{ fontSize: 14 }} />
        </IconButton>
      </Tooltip>
    )}
    <Box sx={{ p: 2, overflowX: 'auto' }}>
      <Typography component="pre"
        sx={{ fontFamily: 'monospace', fontSize: 13, color: '#e5e7eb', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
        {code}
      </Typography>
    </Box>
  </Paper>
);

const StatusChip = ({ status }: { status: string }) => {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    success: { bg: '#dcfce7', color: '#15803d', label: 'Success' },
    error:   { bg: '#fee2e2', color: '#dc2626', label: 'Error' },
    pending: { bg: '#fef9c3', color: '#a16207', label: 'Pending' },
  };
  const s = map[status] || map['pending'];
  return (
    <Chip label={s.label} size="small"
      sx={{ height: 20, fontSize: 10, fontWeight: 700, bgcolor: s.bg, color: s.color }} />
  );
};

// ─── Main ─────────────────────────────────────────────────────────────────────
const WebhookAutomation = () => {
  const qc = useQueryClient();
  const [tab, setTab] = useState(0);
  const copy = (text: string, label = 'Copied!') => { navigator.clipboard.writeText(text); toast.success(label); };

  // ── Shared queries ──
  const meQuery       = useQuery({ queryKey: ['user'],      queryFn: api.getMe });
  const allFlowsQuery = useQuery({ queryKey: ['allFlows'],  queryFn: api.getFlows });
  const apiKey: string = meQuery.data?.data?.data?.api_key || meQuery.data?.data?.api_key || '';
  const allFlows: Flow[] = allFlowsQuery.data?.data?.data || [];
  const baseUrl = `${window.location.protocol}//${window.location.host}`;

  // ════════════════════════════════════════════════════════════════
  // TAB 0 — MY AUTOMATIONS
  // ════════════════════════════════════════════════════════════════
  const [addBotOpen,    setAddBotOpen]    = useState(false);
  const [deleteBotItem, setDeleteBotItem] = useState<Bot | null>(null);
  const [selectedFlowId, setSelectedFlowId] = useState('');
  const [botTitle,       setBotTitle]       = useState('');

  const botsQuery = useQuery({ queryKey: ['webhookBots'], queryFn: api.getBots });
  const bots: Bot[] = botsQuery.data?.data?.data || botsQuery.data?.data || [];

  const genKeyMutation = useMutation({
    mutationFn: api.generateKey,
    onSuccess: (res) => {
      if (res.data?.success) { toast.success('API key generated'); qc.invalidateQueries({ queryKey: ['user'] }); }
      else toast.error(res.data?.msg || 'Failed');
    },
  });
  const createBotMutation = useMutation({
    mutationFn: api.createBot,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Automation created!');
        setAddBotOpen(false); setBotTitle(''); setSelectedFlowId('');
        qc.invalidateQueries({ queryKey: ['webhookBots'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
    onError: () => toast.error('Something went wrong'),
  });
  const toggleBotMutation = useMutation({
    mutationFn: ({ id, active }: { id: number; active: number }) => api.toggleBot(id, active !== 1),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['webhookBots'] }),
  });
  const deleteBotMutation = useMutation({
    mutationFn: (id: number) => api.deleteBot(id),
    onSuccess: (res) => {
      if (res.data?.success) { toast.success('Deleted'); setDeleteBotItem(null); qc.invalidateQueries({ queryKey: ['webhookBots'] }); }
      else toast.error(res.data?.msg || 'Failed');
    },
  });
  const handleCreateBot = () => {
    if (!botTitle.trim())  { toast.error('Enter a name'); return; }
    if (!selectedFlowId)   { toast.error('Select a flow'); return; }
    createBotMutation.mutate({
      title: botTitle.trim(),
      origin: { code: 'WEBHOOK_AUTOMATION', title: 'Webhook', data: {} },
      flow: { id: selectedFlowId, flow_id: selectedFlowId },
    });
  };

  // ════════════════════════════════════════════════════════════════
  // TAB 1 — MANAGE WEBHOOKS
  // ════════════════════════════════════════════════════════════════
  const webhooksQuery = useQuery({ queryKey: ['webhooks'], queryFn: api.getWebhooks });
  const webhooks: Webhook[] = webhooksQuery.data?.data?.data || [];

  // Form state (shared for add + edit)
  const emptyForm = { name: '', description: '', events: [] as string[], secret: '' };
  const [whForm,       setWhForm]       = useState(emptyForm);
  const [whDialogOpen, setWhDialogOpen] = useState<'add'|'edit'|null>(null);
  const [editingWh,    setEditingWh]    = useState<Webhook | null>(null);
  const [deleteWhItem, setDeleteWhItem] = useState<Webhook | null>(null);
  const [expandedWh,   setExpandedWh]   = useState<string | null>(null);

  const openAddWh = () => { setWhForm(emptyForm); setEditingWh(null); setWhDialogOpen('add'); };
  const openEditWh = (wh: Webhook) => {
    setWhForm({ name: wh.name, description: wh.description || '', events: wh.events || [], secret: wh.secret || '' });
    setEditingWh(wh); setWhDialogOpen('edit');
  };

  const addWhMutation = useMutation({
    mutationFn: api.addWebhook,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Webhook created');
        setWhDialogOpen(null);
        qc.invalidateQueries({ queryKey: ['webhooks'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
    onError: () => toast.error('Request failed'),
  });
  const updateWhMutation = useMutation({
    mutationFn: api.updateWebhook,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Webhook updated');
        setWhDialogOpen(null);
        qc.invalidateQueries({ queryKey: ['webhooks'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
  });
  const toggleWhMutation = useMutation({
    mutationFn: (webhook_id: string) => api.toggleWebhook(webhook_id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['webhooks'] }),
  });
  const deleteWhMutation = useMutation({
    mutationFn: (webhook_id: string) => api.deleteWebhook(webhook_id),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Deleted');
        setDeleteWhItem(null);
        qc.invalidateQueries({ queryKey: ['webhooks'] });
        qc.invalidateQueries({ queryKey: ['webhookLogs'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
  });

  const handleSaveWh = () => {
    if (!whForm.name.trim()) { toast.error('Name is required'); return; }
    if (whDialogOpen === 'edit' && editingWh) {
      updateWhMutation.mutate({ ...whForm, webhook_id: editingWh.webhook_id });
    } else {
      addWhMutation.mutate(whForm);
    }
  };

  // ════════════════════════════════════════════════════════════════
  // TAB 2 — WEBHOOK LOGS
  // ════════════════════════════════════════════════════════════════
  const [logPage,       setLogPage]       = useState(1);
  const [logFilter,     setLogFilter]     = useState<{ webhook_id: string; status: string }>({ webhook_id: '', status: '' });
  const [logDetailId,   setLogDetailId]   = useState<number | null>(null);
  const [clearLogsOpen, setClearLogsOpen] = useState(false);
  const [clearTarget,   setClearTarget]   = useState<string>('all'); // webhook_id or 'all'

  const logsQuery = useQuery({
    queryKey: ['webhookLogs', logPage, logFilter],
    queryFn: () => api.getLogs({
      page: logPage,
      limit: 20,
      ...(logFilter.webhook_id ? { webhook_id: logFilter.webhook_id } : {}),
      ...(logFilter.status     ? { status:     logFilter.status }     : {}),
    }),
    refetchInterval: tab === 2 ? 15000 : false,
  });

  const logDetailQuery = useQuery({
    queryKey: ['webhookLog', logDetailId],
    queryFn:  () => api.getLog(logDetailId!),
    enabled:  logDetailId !== null,
  });

  const deleteLogsMutation = useMutation({
    mutationFn: api.deleteLogs,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Logs cleared');
        setClearLogsOpen(false);
        qc.invalidateQueries({ queryKey: ['webhookLogs'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
  });

  const logs: LogRow[] = logsQuery.data?.data?.data || [];
  const logPagination  = logsQuery.data?.data?.pagination || { total: 0, page: 1, totalPages: 1 };

  const handleClearLogs = () => {
    if (clearTarget === 'all') deleteLogsMutation.mutate({});
    else deleteLogsMutation.mutate({ webhook_id: clearTarget });
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════
  return (
    <Box sx={{ maxWidth: 980, mx: 'auto' }}>

      {/* ── PAGE HEADER ── */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, px: 3, py: 2.5, background: PURPLE_GRAD, flexWrap: 'wrap' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 52, height: 52, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <WebhookIcon sx={{ fontSize: 28, color: '#fff' }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '1.2rem', color: '#fff' }}>Webhook Automation</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>
                Trigger flows and send messages from external systems via webhooks
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Refresh">
              <IconButton size="small" onClick={() => { qc.invalidateQueries({ queryKey: ['webhooks'] }); qc.invalidateQueries({ queryKey: ['webhookBots'] }); qc.invalidateQueries({ queryKey: ['webhookLogs'] }); }}
                sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.18)', '&:hover': { bgcolor: 'rgba(255,255,255,0.32)' } }}>
                <RefreshIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
            {tab === 0 && (
              <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setAddBotOpen(true)}
                sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' } }}>
                New Automation
              </Button>
            )}
            {tab === 1 && (
              <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={openAddWh}
                sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' } }}>
                New Webhook
              </Button>
            )}
            {tab === 2 && (
              <Button variant="contained" size="small" startIcon={<ClearIcon />} onClick={() => { setClearTarget('all'); setClearLogsOpen(true); }}
                sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' } }}>
                Clear Logs
              </Button>
            )}
          </Box>
        </Box>

        {/* Tab bar */}
        <Box sx={{ bgcolor: 'background.paper', borderTop: '1px solid', borderColor: 'divider' }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)}
            sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: 13.5, minWidth: 140 }, '& .MuiTabs-indicator': { bgcolor: PURPLE } }}>
            <Tab label="My Automations" />
            <Tab label="Manage Webhooks" />
            <Tab label="Webhook Logs" />
            <Tab label="How to Use" />
          </Tabs>
        </Box>
      </Paper>

      {/* ════ TAB 0 — MY AUTOMATIONS ════ */}
      <TabPanel value={tab} idx={0}>
        {bots.length > 0 && (
          <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
            {[
              { label: 'Total',  value: bots.length,                              color: PURPLE },
              { label: 'Active', value: bots.filter(b => b.active === 1).length,  color: '#16a34a' },
              { label: 'Paused', value: bots.filter(b => b.active !== 1).length,  color: 'text.secondary' },
            ].map(s => (
              <Paper key={s.label} variant="outlined" sx={{ px: 2.5, py: 1.75, borderRadius: 2.5, flex: '1 1 100px', borderColor: 'divider' }}>
                <Typography variant="h5" fontWeight={800} sx={{ color: s.color, lineHeight: 1 }}>{s.value}</Typography>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>{s.label}</Typography>
              </Paper>
            ))}
          </Box>
        )}

        {botsQuery.isLoading ? (
          <PageLoader inline subtitle="Loading automations…" />
        ) : bots.length === 0 ? (
          <Paper variant="outlined" sx={{ borderRadius: 3, borderStyle: 'dashed', borderColor: '#ddd6fe', p: 5, textAlign: 'center' }}>
            <Box sx={{ width: 72, height: 72, borderRadius: '18px', mx: 'auto', mb: 2, background: PURPLE_GRAD, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <WebhookIcon sx={{ color: '#fff', fontSize: 36 }} />
            </Box>
            <Typography variant="h6" fontWeight={700} gutterBottom>No Webhook Automations Yet</Typography>
            <Typography color="text.secondary" mb={3} sx={{ maxWidth: 400, mx: 'auto', fontSize: 14 }}>
              Create an automation to trigger your flow when a webhook fires.
            </Typography>
            <Button variant="contained" size="large" startIcon={<AddIcon />} onClick={() => setAddBotOpen(true)}
              sx={{ background: PURPLE_GRAD, textTransform: 'none', fontWeight: 700, px: 4, py: 1.25, borderRadius: '10px', boxShadow: '0 4px 12px rgba(124,58,237,0.3)' }}>
              Create First Automation
            </Button>
          </Paper>
        ) : (
          <Stack spacing={1.5}>
            {bots.map(bot => {
              const isActive = bot.active === 1;
              const flow = allFlows.find(f => f.flow_id === bot.flow_id);
              return (
                <Paper key={bot.id} variant="outlined" sx={{ p: 2.5, borderRadius: 3, borderColor: isActive ? '#ddd6fe' : 'divider', bgcolor: isActive ? '#faf5ff' : 'background.paper', transition: 'all 0.2s', '&:hover': { boxShadow: '0 4px 12px rgba(124,58,237,0.1)' } }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                    <Box sx={{ width: 44, height: 44, borderRadius: '12px', background: isActive ? PURPLE_GRAD : 'action.hover', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <WebhookIcon sx={{ fontSize: 22, color: isActive ? '#fff' : 'text.secondary' }} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap', mb: 0.5 }}>
                        <Typography fontWeight={700} fontSize={14}>{bot.title}</Typography>
                        <Chip label={isActive ? 'Active' : 'Paused'} size="small"
                          sx={{ height: 20, fontSize: 10, fontWeight: 700, bgcolor: isActive ? PURPLE_LIGHT : 'action.hover', color: isActive ? PURPLE : 'text.secondary' }} />
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <FlowIcon sx={{ fontSize: 13, color: 'text.secondary' }} />
                        <Typography variant="caption" color="text.secondary">{flow?.name || bot.flow_id}</Typography>
                      </Box>
                      <Typography variant="caption" color="text.disabled">
                        Created {new Date(bot.createdAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={0.25} flexShrink={0}>
                      <Tooltip title={isActive ? 'Pause' : 'Activate'}>
                        <IconButton size="small" onClick={() => toggleBotMutation.mutate({ id: bot.id, active: bot.active })}
                          sx={{ color: isActive ? '#ed6c02' : '#16a34a' }}>
                          {isActive ? <PauseIcon sx={{ fontSize: 17 }} /> : <ActiveIcon sx={{ fontSize: 17 }} />}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" onClick={() => setDeleteBotItem(bot)}
                          sx={{ color: 'text.secondary', '&:hover': { color: '#ef4444', bgcolor: '#fee2e2' } }}>
                          <DeleteIcon sx={{ fontSize: 17 }} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Box>
                </Paper>
              );
            })}
          </Stack>
        )}
      </TabPanel>

      {/* ════ TAB 1 — MANAGE WEBHOOKS ════ */}
      <TabPanel value={tab} idx={1}>
        {webhooksQuery.isLoading ? (
          <PageLoader inline subtitle="Loading webhooks…" />
        ) : webhooks.length === 0 ? (
          <Paper variant="outlined" sx={{ borderRadius: 3, borderStyle: 'dashed', borderColor: '#ddd6fe', p: 5, textAlign: 'center' }}>
            <Box sx={{ width: 72, height: 72, borderRadius: '18px', mx: 'auto', mb: 2, background: PURPLE_GRAD, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <LinkIcon sx={{ color: '#fff', fontSize: 36 }} />
            </Box>
            <Typography variant="h6" fontWeight={700} gutterBottom>No Webhooks Yet</Typography>
            <Typography color="text.secondary" mb={3} sx={{ maxWidth: 380, mx: 'auto', fontSize: 14 }}>
              Create a webhook endpoint to receive HTTP requests from external systems like Zapier, Make, or n8n.
            </Typography>
            <Button variant="contained" size="large" startIcon={<AddIcon />} onClick={openAddWh}
              sx={{ background: PURPLE_GRAD, textTransform: 'none', fontWeight: 700, px: 4, py: 1.25, borderRadius: '10px', boxShadow: '0 4px 12px rgba(124,58,237,0.3)' }}>
              Create First Webhook
            </Button>
          </Paper>
        ) : (
          <Stack spacing={1.5}>
            {webhooks.map(wh => {
              const isActive = wh.active === 1;
              const webhookUrl = `${baseUrl}/api/webhook/webhook/${wh.webhook_id}`;
              const expanded = expandedWh === wh.webhook_id;
              return (
                <Paper key={wh.id} variant="outlined" sx={{ borderRadius: 3, borderColor: isActive ? '#ddd6fe' : 'divider', bgcolor: isActive ? '#faf5ff' : 'background.paper', overflow: 'hidden', transition: 'all 0.2s', '&:hover': { boxShadow: '0 4px 12px rgba(124,58,237,0.08)' } }}>
                  {/* Header row */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, px: 2.5, py: 2 }}>
                    <Box sx={{ width: 42, height: 42, borderRadius: '11px', background: isActive ? PURPLE_GRAD : 'action.hover', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <WebhookIcon sx={{ fontSize: 20, color: isActive ? '#fff' : 'text.secondary' }} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                        <Typography fontWeight={700} fontSize={14}>{wh.name}</Typography>
                        <Chip label={isActive ? 'Active' : 'Paused'} size="small"
                          sx={{ height: 20, fontSize: 10, fontWeight: 700, bgcolor: isActive ? PURPLE_LIGHT : 'action.hover', color: isActive ? PURPLE : 'text.secondary' }} />
                        {(wh.events || []).map(e => (
                          <Chip key={e} label={e} size="small"
                            sx={{ height: 18, fontSize: 9, bgcolor: '#f0f9ff', color: '#0369a1' }} />
                        ))}
                      </Box>
                      {wh.description && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>{wh.description}</Typography>
                      )}
                    </Box>
                    <Stack direction="row" spacing={0.25} flexShrink={0} alignItems="center">
                      <Tooltip title={isActive ? 'Pause' : 'Activate'}>
                        <Switch size="small" checked={isActive}
                          onChange={() => toggleWhMutation.mutate(wh.webhook_id)}
                          sx={{ '& .MuiSwitch-thumb': { bgcolor: isActive ? PURPLE : 'text.disabled' }, '& .MuiSwitch-track': { bgcolor: isActive ? PURPLE_LIGHT : 'divider' } }} />
                      </Tooltip>
                      <Tooltip title="View logs">
                        <IconButton size="small" onClick={() => { setLogFilter({ webhook_id: wh.webhook_id, status: '' }); setTab(2); }}
                          sx={{ color: 'text.secondary', '&:hover': { color: PURPLE } }}>
                          <ViewIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEditWh(wh)}
                          sx={{ color: 'text.secondary', '&:hover': { color: '#2563eb', bgcolor: '#eff6ff' } }}>
                          <EditIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" onClick={() => setDeleteWhItem(wh)}
                          sx={{ color: 'text.secondary', '&:hover': { color: '#ef4444', bgcolor: '#fee2e2' } }}>
                          <DeleteIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={expanded ? 'Collapse' : 'Show endpoint'}>
                        <IconButton size="small" onClick={() => setExpandedWh(expanded ? null : wh.webhook_id)}
                          sx={{ color: 'text.secondary' }}>
                          {expanded ? <CollapseIcon sx={{ fontSize: 18 }} /> : <ExpandIcon sx={{ fontSize: 18 }} />}
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Box>

                  {/* Expandable endpoint details */}
                  <Collapse in={expanded}>
                    <Box sx={{ px: 2.5, pb: 2, pt: 0 }}>
                      <Divider sx={{ mb: 1.5 }} />
                      <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.primary', mb: 0.5 }}>WEBHOOK ENDPOINT URL</Typography>
                      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                        <TextField fullWidth size="small" value={webhookUrl}
                          slotProps={{ input: { readOnly: true, style: { fontFamily: 'monospace', fontSize: 12 } } }}
                          sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'action.hover' } }} />
                        <Tooltip title="Copy URL">
                          <IconButton onClick={() => copy(webhookUrl, 'URL copied!')}
                            sx={{ color: PURPLE, border: `1px solid ${PURPLE_LIGHT}`, borderRadius: 2 }}>
                            <CopyIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 3, mt: 1.5, flexWrap: 'wrap' }}>
                        <Box>
                          <Typography sx={{ fontSize: 11, color: 'text.secondary', fontWeight: 600 }}>WEBHOOK ID</Typography>
                          <Typography sx={{ fontFamily: 'monospace', fontSize: 12, color: 'text.primary' }}>{wh.webhook_id}</Typography>
                        </Box>
                        <Box>
                          <Typography sx={{ fontSize: 11, color: 'text.secondary', fontWeight: 600 }}>CREATED</Typography>
                          <Typography sx={{ fontSize: 12, color: 'text.primary' }}>{new Date(wh.createdAt).toLocaleDateString()}</Typography>
                        </Box>
                        <Box>
                          <Typography sx={{ fontSize: 11, color: 'text.secondary', fontWeight: 600 }}>SECRET</Typography>
                          <Typography sx={{ fontSize: 12, color: wh.secret ? 'text.primary' : 'text.secondary' }}>
                            {wh.secret ? '••••••••' : 'None configured'}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  </Collapse>
                </Paper>
              );
            })}
          </Stack>
        )}
      </TabPanel>

      {/* ════ TAB 2 — WEBHOOK LOGS ════ */}
      <TabPanel value={tab} idx={2}>
        {/* Filters */}
        <Paper variant="outlined" sx={{ borderRadius: 2.5, p: 2, mb: 2.5 }}>
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
            <FilterIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel sx={{ fontSize: 13 }}>Webhook</InputLabel>
              <Select value={logFilter.webhook_id} label="Webhook" onChange={(e) => { setLogFilter(f => ({ ...f, webhook_id: e.target.value })); setLogPage(1); }} sx={{ fontSize: 13 }}>
                <MenuItem value="" sx={{ fontSize: 13 }}>All webhooks</MenuItem>
                {webhooks.map(wh => <MenuItem key={wh.webhook_id} value={wh.webhook_id} sx={{ fontSize: 13 }}>{wh.name}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel sx={{ fontSize: 13 }}>Status</InputLabel>
              <Select value={logFilter.status} label="Status" onChange={(e) => { setLogFilter(f => ({ ...f, status: e.target.value })); setLogPage(1); }} sx={{ fontSize: 13 }}>
                <MenuItem value=""        sx={{ fontSize: 13 }}>All statuses</MenuItem>
                <MenuItem value="success" sx={{ fontSize: 13 }}>✅ Success</MenuItem>
                <MenuItem value="error"   sx={{ fontSize: 13 }}>❌ Error</MenuItem>
                <MenuItem value="pending" sx={{ fontSize: 13 }}>⏳ Pending</MenuItem>
              </Select>
            </FormControl>
            <Button size="small" variant="outlined" onClick={() => { setLogFilter({ webhook_id: '', status: '' }); setLogPage(1); }}
              sx={{ textTransform: 'none', fontSize: 12, borderColor: 'divider', color: 'text.secondary' }}>
              Reset
            </Button>
            <Box sx={{ flex: 1 }} />
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
              {logPagination.total} total entries
            </Typography>
            {logFilter.webhook_id && (
              <Tooltip title="Clear logs for this webhook">
                <Button size="small" variant="outlined" color="error" startIcon={<ClearIcon sx={{ fontSize: 14 }} />}
                  onClick={() => { setClearTarget(logFilter.webhook_id); setClearLogsOpen(true); }}
                  sx={{ textTransform: 'none', fontSize: 12 }}>
                  Clear
                </Button>
              </Tooltip>
            )}
          </Box>
        </Paper>

        {logsQuery.isLoading ? (
          <PageLoader inline subtitle="Loading logs…" />
        ) : logs.length === 0 ? (
          <Paper variant="outlined" sx={{ borderRadius: 3, borderStyle: 'dashed', p: 5, textAlign: 'center' }}>
            <EventIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
            <Typography fontWeight={600} color="text.secondary">No logs found</Typography>
            <Typography variant="caption" color="text.disabled">
              {logFilter.webhook_id || logFilter.status ? 'Try adjusting your filters.' : 'Logs will appear here once your webhooks receive requests.'}
            </Typography>
          </Paper>
        ) : (
          <>
            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'action.hover' }}>
                      {['Status', 'Webhook', 'Method', 'Source IP', 'Duration', 'Time', ''].map(h => (
                        <TableCell key={h} sx={{ fontWeight: 700, fontSize: 11, color: 'text.primary', textTransform: 'uppercase', py: 1.25 }}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {logs.map(log => {
                      const wh = webhooks.find(w => w.webhook_id === log.webhook_id);
                      return (
                        <TableRow key={log.id} hover sx={{ '&:hover': { bgcolor: 'action.hover' } }}>
                          <TableCell sx={{ py: 1.25 }}>
                            <StatusChip status={log.status} />
                          </TableCell>
                          <TableCell sx={{ py: 1.25 }}>
                            <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>{wh?.name || '—'}</Typography>
                            <Typography sx={{ fontSize: 10, color: 'text.secondary', fontFamily: 'monospace' }}>{log.webhook_id}</Typography>
                          </TableCell>
                          <TableCell sx={{ py: 1.25 }}>
                            <Chip label={log.method || 'POST'} size="small"
                              sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#f0f9ff', color: '#0369a1' }} />
                          </TableCell>
                          <TableCell sx={{ py: 1.25, fontFamily: 'monospace', fontSize: 12, color: 'text.primary' }}>
                            {log.source_ip || '—'}
                          </TableCell>
                          <TableCell sx={{ py: 1.25 }}>
                            {log.duration_ms != null ? (
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <TimerIcon sx={{ fontSize: 13, color: 'text.secondary' }} />
                                <Typography sx={{ fontSize: 12, color: log.duration_ms > 500 ? '#f59e0b' : 'text.primary' }}>
                                  {log.duration_ms}ms
                                </Typography>
                              </Box>
                            ) : '—'}
                          </TableCell>
                          <TableCell sx={{ py: 1.25, fontSize: 12, color: 'text.secondary', whiteSpace: 'nowrap' }}>
                            {new Date(log.createdAt).toLocaleString()}
                          </TableCell>
                          <TableCell sx={{ py: 1.25 }}>
                            <Tooltip title="View payload">
                              <IconButton size="small" onClick={() => setLogDetailId(log.id)}
                                sx={{ color: 'text.secondary', '&:hover': { color: PURPLE } }}>
                                <PayloadIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>

            {/* Pagination */}
            {logPagination.totalPages > 1 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                <Pagination count={logPagination.totalPages} page={logPage}
                  onChange={(_, v) => setLogPage(v)} size="small" shape="rounded"
                  sx={{ '& .MuiPaginationItem-root.Mui-selected': { bgcolor: PURPLE, color: '#fff' } }} />
              </Box>
            )}
          </>
        )}
      </TabPanel>

      {/* ════ TAB 3 — HOW TO USE ════ */}
      <TabPanel value={tab} idx={3}>
        <Stack spacing={3}>
          {/* API Key */}
          <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 2.5, py: 1.75, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider' }}>
              <KeyIcon sx={{ fontSize: 18, color: PURPLE }} />
              <Typography fontWeight={700} fontSize={13} color="text.primary">YOUR API KEY</Typography>
            </Box>
            <Box sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <TextField fullWidth value={apiKey || ''} size="small" placeholder="No API key — click Generate"
                  slotProps={{ input: { readOnly: true, style: { fontFamily: 'monospace', fontSize: 13 } } }}
                  sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'action.hover' } }} />
                {apiKey && <Tooltip title="Copy"><IconButton onClick={() => copy(apiKey, 'Key copied!')} sx={{ color: PURPLE, border: `1px solid ${PURPLE_LIGHT}`, borderRadius: 2 }}><CopyIcon fontSize="small" /></IconButton></Tooltip>}
                <Button variant="contained" onClick={() => genKeyMutation.mutate()} disabled={genKeyMutation.isPending}
                  sx={{ bgcolor: PURPLE, '&:hover': { bgcolor: '#6d28d9' }, textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap', borderRadius: 2, boxShadow: 'none', px: 2.5 }}>
                  {genKeyMutation.isPending ? <CircularProgress size={14} color="inherit" /> : apiKey ? 'Regenerate' : 'Generate Key'}
                </Button>
              </Box>
            </Box>
          </Paper>

          {/* How to trigger */}
          <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 2.5, py: 1.75, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider' }}>
              <CodeIcon sx={{ fontSize: 18, color: PURPLE }} />
              <Typography fontWeight={700} fontSize={13} color="text.primary">CALLING YOUR WEBHOOK ENDPOINT</Typography>
            </Box>
            <Box sx={{ p: 2.5 }}>
              <Typography variant="body2" color="text.secondary" mb={2}>
                Every webhook you create gets a unique URL. Send a POST request to receive and log the payload.
              </Typography>
              <Code code={`POST ${baseUrl}/api/webhook/webhook/<WEBHOOK_ID>\nContent-Type: application/json\nX-Webhook-Signature: sha256=<HMAC_SIGNATURE>  # optional\n\n{\n  "event":   "message",\n  "contact": "919876543210",\n  "data":    { "key": "value" }\n}`} />
              <Alert severity="info" icon={<InfoIcon sx={{ fontSize: 16 }} />} sx={{ mt: 2, borderRadius: 2, fontSize: 12.5 }}>
                The <code style={{ background: '#e8eaf6', padding: '1px 5px', borderRadius: 3, fontFamily: 'monospace', fontSize: 11 }}>X-Webhook-Signature</code> header is verified only when you configure a secret on the webhook.
              </Alert>
            </Box>
          </Paper>

          {/* Send message API */}
          <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 2.5, py: 1.75, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider' }}>
              <FlowIcon sx={{ fontSize: 18, color: PURPLE }} />
              <Typography fontWeight={700} fontSize={13} color="text.primary">TRIGGER MESSAGE FROM EXTERNAL SYSTEM</Typography>
            </Box>
            <Box sx={{ p: 2.5 }}>
              <Code code={`curl -X POST "${baseUrl}/api/v1/send?token=${apiKey || 'YOUR_API_KEY'}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"to":"919876543210","message":"Hello from Webhook!"}'`}
                onCopy={() => copy(`curl -X POST "${baseUrl}/api/v1/send?token=${apiKey || 'YOUR_API_KEY'}" -H "Content-Type: application/json" -d '{"to":"919876543210","message":"Hello from Webhook!"}'`, 'cURL copied!')} />
            </Box>
          </Paper>
        </Stack>
      </TabPanel>

      {/* ════ DIALOG: Add / Edit Webhook ════ */}
      <Dialog open={!!whDialogOpen} onClose={() => setWhDialogOpen(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2.25, background: PURPLE_GRAD }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 40, height: 40, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {whDialogOpen === 'edit' ? <EditIcon sx={{ color: '#fff', fontSize: 20 }} /> : <AddIcon sx={{ color: '#fff', fontSize: 22 }} />}
              </Box>
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>
                  {whDialogOpen === 'edit' ? 'Edit Webhook' : 'New Webhook Endpoint'}
                </Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>
                  {whDialogOpen === 'edit' ? 'Update webhook configuration' : 'Create a new incoming webhook listener'}
                </Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => setWhDialogOpen(null)} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ px: 3, pt: 3, pb: 1 }}>
          <Stack spacing={2.5}>
            <TextField label="Webhook name *" size="small" fullWidth placeholder="e.g. New Lead from Zapier"
              value={whForm.name} onChange={e => setWhForm(f => ({ ...f, name: e.target.value }))}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: PURPLE } }} />

            <TextField label="Description" size="small" fullWidth multiline rows={2}
              placeholder="What does this webhook receive?"
              value={whForm.description} onChange={e => setWhForm(f => ({ ...f, description: e.target.value }))} />

            <Autocomplete
              multiple freeSolo
              options={EVENT_OPTIONS}
              value={whForm.events}
              onChange={(_, val) => setWhForm(f => ({ ...f, events: val as string[] }))}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip label={option} size="small" {...getTagProps({ index })}
                    sx={{ fontSize: 11, height: 22, bgcolor: PURPLE_LIGHT, color: PURPLE }} />
                ))
              }
              renderInput={(params) => (
                <TextField {...params} label="Events (optional)" size="small"
                  placeholder="Select or type event names"
                  helperText="Tag this webhook with the events it handles" />
              )}
            />

            <TextField label="Secret (optional)" size="small" fullWidth
              placeholder="Used to verify HMAC signatures"
              value={whForm.secret} onChange={e => setWhForm(f => ({ ...f, secret: e.target.value }))}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><LockIcon sx={{ fontSize: 16, color: 'text.secondary' }} /></InputAdornment> } }}
              helperText="Leave blank if you don't need signature verification" />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2.5, borderTop: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button onClick={() => setWhDialogOpen(null)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveWh}
            disabled={addWhMutation.isPending || updateWhMutation.isPending || !whForm.name}
            sx={{ textTransform: 'none', fontWeight: 700, background: PURPLE_GRAD, boxShadow: 'none', borderRadius: 2, px: 3 }}>
            {(addWhMutation.isPending || updateWhMutation.isPending)
              ? <CircularProgress size={16} color="inherit" />
              : whDialogOpen === 'edit' ? 'Save Changes' : 'Create Webhook'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ════ DIALOG: Add Automation Bot ════ */}
      <Dialog open={addBotOpen} onClose={() => setAddBotOpen(false)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2.25, background: PURPLE_GRAD }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 40, height: 40, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AddIcon sx={{ color: '#fff', fontSize: 22 }} />
              </Box>
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>New Webhook Automation</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Link an automation flow to webhook triggers</Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => setAddBotOpen(false)} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ px: 3, pt: 3, pb: 1 }}>
          <Stack spacing={2.5}>
            <TextField label="Automation Name *" size="small" fullWidth placeholder="e.g. New Lead Notification"
              value={botTitle} onChange={e => setBotTitle(e.target.value)}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: PURPLE } }} />

            <FormControl fullWidth size="small">
              <InputLabel>Automation Flow *</InputLabel>
              <Select value={selectedFlowId} label="Automation Flow *" onChange={e => setSelectedFlowId(e.target.value)}>
                {allFlows.length === 0 ? (
                  <MenuItem disabled value="">No flows yet — create one in Automation Flows</MenuItem>
                ) : allFlows.map(f => (
                  <MenuItem key={f.flow_id} value={f.flow_id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <FlowIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography fontSize={13}>{f.name}</Typography>
                      {f.source === 'webhook_automation' && (
                        <Chip label="webhook" size="small" sx={{ height: 16, fontSize: 9, bgcolor: PURPLE_LIGHT, color: PURPLE }} />
                      )}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Alert severity="info" icon={<InfoIcon sx={{ fontSize: 16 }} />} sx={{ borderRadius: 2, fontSize: 12.5, alignItems: 'flex-start' }}>
              <Typography sx={{ fontSize: 12.5, lineHeight: 1.6 }}>
                When triggered via API, this automation will run the selected flow for the specified contact.
                You can trigger it by calling{' '}
                <Box component="code" sx={{ background: '#e8eaf6', px: 0.75, py: 0.25, borderRadius: 0.75, fontFamily: 'monospace', fontSize: 11, color: PURPLE, display: 'inline', whiteSpace: 'nowrap' }}>
                  POST /api/v1/send
                </Box>
                {' '}with your API key.
              </Typography>
            </Alert>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2.5, borderTop: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button onClick={() => setAddBotOpen(false)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" disabled={createBotMutation.isPending || !botTitle || !selectedFlowId}
            onClick={handleCreateBot}
            sx={{ textTransform: 'none', fontWeight: 700, background: PURPLE_GRAD, boxShadow: 'none', borderRadius: 2, px: 3 }}>
            {createBotMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Create Automation'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ════ DIALOG: Log detail / payload viewer ════ */}
      <Dialog open={logDetailId !== null} onClose={() => setLogDetailId(null)} maxWidth="md" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2, background: PURPLE_GRAD }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <PayloadIcon sx={{ color: '#fff', fontSize: 22 }} />
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Request Details</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Full payload and headers</Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => setLogDetailId(null)} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          {logDetailQuery.isLoading ? (
            <PageLoader inline subtitle="Loading…" />
          ) : logDetailQuery.data?.data?.data ? (() => {
            const d = logDetailQuery.data.data.data;
            return (
              <Stack spacing={2.5}>
                {/* Summary row */}
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Status',     value: <StatusChip status={d.status} /> },
                    { label: 'Method',     value: <Chip label={d.method} size="small" sx={{ fontSize: 11, fontWeight: 700, bgcolor: '#f0f9ff', color: '#0369a1', height: 20 }} /> },
                    { label: 'Code',       value: <Typography sx={{ fontSize: 13, fontWeight: 700, color: d.status_code === 200 ? '#16a34a' : '#dc2626' }}>{d.status_code}</Typography> },
                    { label: 'Source IP',  value: <Typography sx={{ fontSize: 13, fontFamily: 'monospace' }}>{d.source_ip || '—'}</Typography> },
                    { label: 'Duration',   value: <Typography sx={{ fontSize: 13 }}>{d.duration_ms != null ? `${d.duration_ms}ms` : '—'}</Typography> },
                    { label: 'Received',   value: <Typography sx={{ fontSize: 13 }}>{new Date(d.createdAt).toLocaleString()}</Typography> },
                  ].map(({ label, value }) => (
                    <Paper key={label} variant="outlined" sx={{ px: 2, py: 1.25, borderRadius: 2, flex: '1 1 120px', minWidth: 0 }}>
                      <Typography sx={{ fontSize: 10, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', mb: 0.5 }}>{label}</Typography>
                      {value}
                    </Paper>
                  ))}
                </Box>

                {d.error_msg && (
                  <Alert severity="error" sx={{ borderRadius: 2, fontSize: 12.5 }}>{d.error_msg}</Alert>
                )}

                <Box>
                  <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.primary', mb: 0.5 }}>REQUEST PAYLOAD</Typography>
                  <Code code={typeof d.payload === 'object' ? JSON.stringify(d.payload, null, 2) : String(d.payload || '{}')}
                    onCopy={() => copy(JSON.stringify(d.payload, null, 2), 'Payload copied!')} />
                </Box>

                <Box>
                  <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.primary', mb: 0.5 }}>REQUEST HEADERS</Typography>
                  <Code code={typeof d.headers_json === 'object' ? JSON.stringify(d.headers_json, null, 2) : String(d.headers_json || '{}')} />
                </Box>
              </Stack>
            );
          })() : (
            <Typography color="text.secondary" textAlign="center" py={4}>Failed to load log details.</Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setLogDetailId(null)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* ════ DIALOG: Delete Webhook confirm ════ */}
      <Dialog open={!!deleteWhItem} onClose={() => setDeleteWhItem(null)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Delete Webhook?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" mb={1}>
            Are you sure you want to delete <strong>{deleteWhItem?.name}</strong>?
          </Typography>
          <Alert severity="warning" sx={{ fontSize: 12.5, borderRadius: 2 }}>
            This will also permanently delete all logs for this webhook.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setDeleteWhItem(null)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" color="error" disabled={deleteWhMutation.isPending}
            onClick={() => deleteWhItem && deleteWhMutation.mutate(deleteWhItem.webhook_id)}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, boxShadow: 'none' }}>
            {deleteWhMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ════ DIALOG: Delete Automation Bot confirm ════ */}
      <Dialog open={!!deleteBotItem} onClose={() => setDeleteBotItem(null)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Delete Automation?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete <strong>{deleteBotItem?.title}</strong>?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setDeleteBotItem(null)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" color="error" disabled={deleteBotMutation.isPending}
            onClick={() => deleteBotItem && deleteBotMutation.mutate(deleteBotItem.id)}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, boxShadow: 'none' }}>
            {deleteBotMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ════ DIALOG: Clear Logs confirm ════ */}
      <Dialog open={clearLogsOpen} onClose={() => setClearLogsOpen(false)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Clear Webhook Logs?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" mb={1}>
            {clearTarget === 'all'
              ? 'This will permanently delete all webhook logs.'
              : `This will delete all logs for webhook: ${webhooks.find(w => w.webhook_id === clearTarget)?.name || clearTarget}.`}
          </Typography>
          <Alert severity="warning" sx={{ fontSize: 12.5, borderRadius: 2 }}>This action cannot be undone.</Alert>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setClearLogsOpen(false)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" color="error" disabled={deleteLogsMutation.isPending}
            onClick={handleClearLogs}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, boxShadow: 'none' }}>
            {deleteLogsMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Clear Logs'}
          </Button>
        </DialogActions>
      </Dialog>

    </Box>
  );
};

export default WebhookAutomation;
