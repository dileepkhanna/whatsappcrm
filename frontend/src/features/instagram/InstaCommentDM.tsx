import { useState } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, Alert,
  Avatar, Chip, IconButton, Tooltip, Stack, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Select, MenuItem, FormControl, InputLabel,
} from '@mui/material';
import {
  Instagram as InstagramIcon,
  Comment as CommentIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  PlayArrow as ActivateIcon,
  Pause as PauseIcon,
  CheckCircle as CheckIcon,
  Refresh as RefreshIcon,
  AccountTree as FlowIcon,
  Close as CloseIcon,
  Info as InfoIcon,
  SmartToy as BotIcon,
  Forum as DMIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';

// ─── colours ─────────────────────────────────────────────────────────────────
const IG_GRAD = 'linear-gradient(135deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)';
const IG_PINK = '#E1306C';

// ─── API service ──────────────────────────────────────────────────────────────
const api = {
  getAccounts: () => client.get('/api/insta/accounts'),
  // Use type=all so users can pick any automation flow regardless of source
  getFlows: () => client.get('/api/chat_flow/get_flows_beta?type=all'),
  getBots: () => client.get('/api/chatbot/get_beta_chatbots?type=instagram_comment'),
  createBot: (data: any) => client.post('/api/chatbot/add_beta_chatbot', data),
  updateBot: (data: any) => client.post('/api/chatbot/update_beta_chatbot', data),
  toggleStatus: (id: number, status: boolean) =>
    client.post('/api/chatbot/change_beta_bot_status', { id, status }),
  deleteBot: (id: number) => client.post('/api/chatbot/del_beta_chatbot', { id }),
};

interface InstaAccount {
  id: number;
  user_id: string;
  username: string;
  name: string;
  profile_pic: string;
}

interface Flow {
  id: number;
  flow_id: string;
  name: string;
  source: string;
}

interface Bot {
  id: number;
  title: string;
  flow_id: string;
  origin: string;
  origin_id: string;
  source: string;
  active: number;
  createdAt: string;
}

// ─── Bot card ─────────────────────────────────────────────────────────────────
const BotCard = ({
  bot, accounts, flows, onEdit, onDelete, onToggle, toggling,
}: {
  bot: Bot;
  accounts: InstaAccount[];
  flows: Flow[];
  onEdit: (b: Bot) => void;
  onDelete: (b: Bot) => void;
  onToggle: (b: Bot) => void;
  toggling: boolean;
}) => {
  let origin: any = {};
  try { origin = JSON.parse(bot.origin); } catch { /* */ }

  const account = accounts.find((a) => a.user_id === origin?.data?.user_id);
  const flow = flows.find((f) => f.flow_id === bot.flow_id);
  const isActive = bot.active === 1;

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.5,
        borderRadius: 3,
        borderColor: isActive ? '#fbb6ce' : 'divider',
        bgcolor: isActive ? '#fff0f6' : 'background.paper',
        transition: 'all 0.2s',
        '&:hover': { boxShadow: '0 4px 14px rgba(225,48,108,0.1)' },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
        {/* Icon */}
        <Box
          sx={{
            width: 46,
            height: 46,
            borderRadius: '12px',
            background: isActive ? IG_GRAD : (theme) => theme.palette.action.hover,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <CommentIcon sx={{ fontSize: 22, color: isActive ? '#fff' : 'text.secondary' }} />
        </Box>

        {/* Info */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap', mb: 0.5 }}>
            <Typography fontWeight={700} fontSize={14} sx={{ color: 'text.primary' }}>
              {bot.title}
            </Typography>
            <Chip
              label={isActive ? 'Active' : 'Paused'}
              size="small"
              icon={isActive ? <CheckIcon sx={{ fontSize: 12 }} /> : <PauseIcon sx={{ fontSize: 12 }} />}
              sx={{
                height: 20,
                fontSize: 10,
                fontWeight: 700,
                bgcolor: isActive ? '#fce7f3' : 'action.hover',
                color: isActive ? '#9d174d' : 'text.secondary',
              }}
            />
          </Box>

          <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            {account ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Avatar src={account.profile_pic} sx={{ width: 18, height: 18, background: IG_GRAD, fontSize: 10 }}>
                  {account.username?.charAt(0).toUpperCase()}
                </Avatar>
                <Typography variant="caption" sx={{ color: 'text.primary' }}>
                  @{account.username}
                </Typography>
              </Box>
            ) : (
              <Typography variant="caption" color="text.disabled">
                User ID: {origin?.data?.user_id || '—'}
              </Typography>
            )}

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
              <FlowIcon sx={{ fontSize: 13, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">
                {flow?.name || bot.flow_id}
              </Typography>
            </Box>
          </Stack>

          <Typography variant="caption" color="text.disabled" display="block" mt={0.25}>
            Created {new Date(bot.createdAt).toLocaleDateString('en-IN')}
          </Typography>
        </Box>

        {/* Actions */}
        <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
          <Tooltip title={isActive ? 'Pause bot' : 'Activate bot'}>
            <IconButton
              size="small"
              onClick={() => onToggle(bot)}
              disabled={toggling}
              sx={{
                color: isActive ? '#ed6c02' : '#16a34a',
                '&:hover': { bgcolor: isActive ? '#fff3e0' : '#dcfce7' },
              }}
            >
              {toggling
                ? <CircularProgress size={16} />
                : isActive
                  ? <PauseIcon sx={{ fontSize: 17 }} />
                  : <ActivateIcon sx={{ fontSize: 17 }} />}
            </IconButton>
          </Tooltip>
          <Tooltip title="Edit bot">
            <IconButton
              size="small"
              onClick={() => onEdit(bot)}
              sx={{ color: 'text.secondary', '&:hover': { color: IG_PINK } }}
            >
              <EditIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete bot">
            <IconButton
              size="small"
              onClick={() => onDelete(bot)}
              sx={{ color: 'text.secondary', '&:hover': { color: '#ef4444', bgcolor: '#fee2e2' } }}
            >
              <DeleteIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
    </Paper>
  );
};

// ─── Add / Edit dialog ────────────────────────────────────────────────────────
const BotDialog = ({
  open, onClose, accounts, flows, editBot, onSave, saving,
}: {
  open: boolean;
  onClose: () => void;
  accounts: InstaAccount[];
  flows: Flow[];
  editBot: Bot | null;
  onSave: (data: any) => void;
  saving: boolean;
}) => {
  const isEdit = !!editBot;
  let editOrigin: any = {};
  try { editOrigin = editBot ? JSON.parse(editBot.origin) : {}; } catch { /* */ }

  const [title, setTitle] = useState(editBot?.title || '');
  const [selectedAccountId, setSelectedAccountId] = useState<string>(editOrigin?.data?.user_id || '');
  const [selectedFlowId, setSelectedFlowId] = useState(editBot?.flow_id || '');

  const resetForm = () => {
    setTitle(editBot?.title || '');
    setSelectedAccountId(editOrigin?.data?.user_id || '');
    setSelectedFlowId(editBot?.flow_id || '');
  };

  const handleSave = () => {
    if (!title.trim()) { toast.error('Bot name is required'); return; }
    if (!selectedAccountId) { toast.error('Select an Instagram account'); return; }
    if (!selectedFlowId) { toast.error('Select an automation flow'); return; }

    const account = accounts.find((a) => a.user_id === selectedAccountId);
    if (!account) { toast.error('Account not found'); return; }

    const flow = flows.find((f) => f.flow_id === selectedFlowId);
    if (!flow) { toast.error('Flow not found'); return; }

    onSave({
      ...(isEdit ? { id: editBot!.id } : {}),
      title: title.trim(),
      origin: {
        code: 'INSTAGRAM_COMMENT',
        title: account.username,
        data: { user_id: account.user_id },
      },
      flow: { id: flow.flow_id, flow_id: flow.flow_id },
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      TransitionProps={{ onEntering: resetForm }}
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ p: 0 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 3,
            py: 2.25,
            background: IG_GRAD,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: '10px',
                bgcolor: 'rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CommentIcon sx={{ color: '#fff', fontSize: 22 }} />
            </Box>
            <Box>
              <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>
                {isEdit ? 'Edit Comment Bot' : 'Add Comment Bot'}
              </Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>
                {isEdit ? 'Update bot configuration' : 'Auto-reply DMs when someone comments'}
              </Typography>
            </Box>
          </Box>
          <IconButton
            size="small"
            onClick={onClose}
            sx={{ color: '#fff', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' } }}
          >
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ px: 3, py: 3 }}>
        <Stack spacing={2.5}>
          <TextField
            label="Bot Name"
            placeholder="e.g. Comment Auto-DM Bot"
            fullWidth
            size="small"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: IG_PINK } }}
          />

          <FormControl fullWidth size="small">
            <InputLabel>Instagram Account</InputLabel>
            <Select
              value={selectedAccountId}
              label="Instagram Account"
              onChange={(e) => setSelectedAccountId(e.target.value)}
              disabled={isEdit}
            >
              {accounts.length === 0 ? (
                <MenuItem disabled value="">No Instagram accounts connected</MenuItem>
              ) : (
                accounts.map((acc) => (
                  <MenuItem key={acc.user_id} value={acc.user_id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Avatar
                        src={acc.profile_pic}
                        sx={{ width: 24, height: 24, background: IG_GRAD, fontSize: 11 }}
                      >
                        {acc.username?.charAt(0).toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography fontSize={13} fontWeight={600}>@{acc.username}</Typography>
                        {acc.name && (
                          <Typography variant="caption" color="text.secondary">{acc.name}</Typography>
                        )}
                      </Box>
                    </Box>
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Automation Flow</InputLabel>
            <Select
              value={selectedFlowId}
              label="Automation Flow"
              onChange={(e) => setSelectedFlowId(e.target.value)}
            >
              {flows.length === 0 ? (
                <MenuItem disabled value="">
                  No flows — create one in Automation Flows
                </MenuItem>
              ) : (
                flows.map((f) => (
                  <MenuItem key={f.flow_id} value={f.flow_id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <FlowIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography fontSize={13}>{f.name}</Typography>
                    </Box>
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>

          {accounts.length === 0 && (
            <Alert severity="warning" icon={<InfoIcon />} sx={{ borderRadius: 2 }}>
              No Instagram accounts connected. Go to{' '}
              <strong>Link Instagram</strong> first.
            </Alert>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, borderTop: '1px solid', borderColor: 'divider' }}>
        <Button onClick={onClose} sx={{ textTransform: 'none', color: 'text.secondary' }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={saving || !title || !selectedAccountId || !selectedFlowId}
          onClick={handleSave}
          sx={{
            textTransform: 'none',
            fontWeight: 700,
            background: IG_GRAD,
            boxShadow: 'none',
            borderRadius: 2,
            px: 3,
            '&:hover': { background: IG_GRAD, opacity: 0.9 },
            '&:disabled': { opacity: 0.5 },
          }}
        >
          {saving
            ? <CircularProgress size={16} color="inherit" />
            : isEdit ? 'Update Bot' : 'Create Bot'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────
const InstaCommentDM = () => {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [editBot, setEditBot] = useState<Bot | null>(null);
  const [deleteBot, setDeleteBot] = useState<Bot | null>(null);

  // ── Queries ──
  const accountsQuery = useQuery({ queryKey: ['instaAccounts'], queryFn: api.getAccounts });
  const flowsQuery = useQuery({ queryKey: ['allFlows'], queryFn: api.getFlows });
  const botsQuery = useQuery({ queryKey: ['instaCommentBots'], queryFn: api.getBots });

  const accounts: InstaAccount[] = accountsQuery.data?.data?.accounts || [];
  const flows: Flow[] = flowsQuery.data?.data?.data || [];
  const bots: Bot[] = botsQuery.data?.data?.data || [];
  const isLoading = botsQuery.isLoading;

  // ── Mutations ──
  const createMutation = useMutation({
    mutationFn: api.createBot,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Comment bot created!');
        setAddOpen(false);
        qc.invalidateQueries({ queryKey: ['instaCommentBots'] });
      } else {
        toast.error(res.data?.msg || 'Failed to create bot');
      }
    },
    onError: () => toast.error('Something went wrong'),
  });

  const updateMutation = useMutation({
    mutationFn: api.updateBot,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Bot updated!');
        setEditBot(null);
        qc.invalidateQueries({ queryKey: ['instaCommentBots'] });
      } else {
        toast.error(res.data?.msg || 'Failed to update bot');
      }
    },
    onError: () => toast.error('Something went wrong'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: number; active: number }) =>
      api.toggleStatus(id, active !== 1),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Status updated');
        qc.invalidateQueries({ queryKey: ['instaCommentBots'] });
      } else {
        toast.error(res.data?.msg || 'Failed');
      }
    },
    onError: () => toast.error('Something went wrong'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteBot(id),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Bot deleted');
        setDeleteBot(null);
        qc.invalidateQueries({ queryKey: ['instaCommentBots'] });
      } else {
        toast.error(res.data?.msg || 'Failed to delete');
      }
    },
    onError: () => toast.error('Something went wrong'),
  });

  const handleSaveBot = (data: any) => {
    if (editBot) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const savingBot = createMutation.isPending || updateMutation.isPending;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ maxWidth: 800, mx: 'auto' }}>

      {/* ── PAGE HEADER ── */}
      <Paper
        elevation={0}
        sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            px: 3,
            py: 2.5,
            background: IG_GRAD,
            flexWrap: 'wrap',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: '14px',
                bgcolor: 'rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <CommentIcon sx={{ color: '#fff', fontSize: 28 }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '1.2rem', color: '#fff' }}>
                Insta Comment DM
              </Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>
                Automatically send a DM when someone comments on your post
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Refresh">
              <IconButton
                size="small"
                onClick={() => qc.invalidateQueries({ queryKey: ['instaCommentBots'] })}
                sx={{
                  color: '#fff',
                  bgcolor: 'rgba(255,255,255,0.18)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.32)' },
                }}
              >
                <RefreshIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => setAddOpen(true)}
              sx={{
                bgcolor: 'rgba(255,255,255,0.22)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.4)',
                textTransform: 'none',
                fontWeight: 700,
                borderRadius: 2,
                boxShadow: 'none',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' },
              }}
            >
              Add Bot
            </Button>
          </Box>
        </Box>

        {/* How it works */}
        <Box sx={{ px: 3, py: 1.75, bgcolor: '#fff0f6', borderTop: '1px solid #fce7f3' }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
            <InfoIcon sx={{ fontSize: 16, color: '#9d174d', mt: 0.15, flexShrink: 0 }} />
            <Typography variant="body2" sx={{ color: '#9d174d', fontSize: 13 }}>
              When someone comments on your Instagram post, the bot automatically sends them
              a DM using the linked automation flow. Requires a connected Instagram Business
              account with webhook events subscribed to <strong>comments</strong>.
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* ── How it's different from DM Bot ── */}
      <Paper
        variant="outlined"
        sx={{ borderRadius: 3, p: 2.5, mb: 3, borderColor: '#e0e7ff', bgcolor: '#eef2ff' }}
      >
        <Typography fontWeight={700} fontSize={13} mb={1.25} sx={{ color: '#3730a3' }}>
          How Comment DM works
        </Typography>
        <Stack spacing={1}>
          {[
            { n: '1', text: 'A user comments on any of your Instagram posts.' },
            { n: '2', text: 'The bot detects the comment via Instagram webhook.' },
            { n: '3', text: 'It automatically sends the commenter a DM using your automation flow.' },
            { n: '4', text: 'The conversation continues in your inbox.' },
          ].map(({ n, text }) => (
            <Box key={n} sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start' }}>
              <Box
                sx={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  bgcolor: '#6366f1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  mt: 0.1,
                }}
              >
                <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>{n}</Typography>
              </Box>
              <Typography variant="body2" sx={{ fontSize: 13, color: 'text.primary' }}>
                {text}
              </Typography>
            </Box>
          ))}
        </Stack>
      </Paper>

      {/* ── Prerequisites ── */}
      {!accountsQuery.isLoading && accounts.length === 0 && (
        <Alert
          severity="warning"
          icon={<InstagramIcon />}
          sx={{ mb: 3, borderRadius: 2 }}
          action={
            <Button
              size="small"
              href="/user/link-instagram"
              sx={{ textTransform: 'none', fontWeight: 600, color: '#92400e' }}
            >
              Link Account →
            </Button>
          }
        >
          No Instagram account connected. Link one first to use the Comment DM bot.
        </Alert>
      )}

      {!flowsQuery.isLoading && flows.length === 0 && accounts.length > 0 && (
        <Alert
          severity="info"
          icon={<FlowIcon />}
          sx={{ mb: 3, borderRadius: 2 }}
          action={
            <Button
              size="small"
              href="/user/automation-flows"
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              Create Flow →
            </Button>
          }
        >
          No automation flows found. Create one in Automation Flows.
        </Alert>
      )}

      {/* ── Loading ── */}
      {isLoading && (
        <PageLoader inline subtitle="Loading bots…" />
      )}

      {/* ── Bots list ── */}
      {!isLoading && (
        <>
          {bots.length > 0 ? (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.75 }}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ color: 'text.primary' }}>
                  Comment Bots ({bots.length})
                </Typography>
                <Chip
                  label={`${bots.filter((b) => b.active === 1).length} active`}
                  size="small"
                  sx={{ bgcolor: '#fce7f3', color: '#9d174d', fontWeight: 700, fontSize: 11, height: 22 }}
                />
              </Box>
              <Stack spacing={1.5}>
                {bots.map((bot) => (
                  <BotCard
                    key={bot.id}
                    bot={bot}
                    accounts={accounts}
                    flows={flows}
                    onEdit={(b) => setEditBot(b)}
                    onDelete={(b) => setDeleteBot(b)}
                    onToggle={(b) =>
                      toggleMutation.mutate({ id: b.id, active: b.active })
                    }
                    toggling={
                      toggleMutation.isPending &&
                      (toggleMutation.variables as any)?.id === bot.id
                    }
                  />
                ))}
              </Stack>
            </>
          ) : (
            /* Empty state */
            <Paper
              variant="outlined"
              sx={{
                borderRadius: 3,
                borderStyle: 'dashed',
                borderColor: '#fbb6ce',
                p: 5,
                textAlign: 'center',
                bgcolor: 'background.paper',
              }}
            >
              <Box
                sx={{
                  width: 72,
                  height: 72,
                  borderRadius: '18px',
                  mx: 'auto',
                  mb: 2,
                  background: IG_GRAD,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CommentIcon sx={{ color: '#fff', fontSize: 36 }} />
              </Box>
              <Typography variant="h6" fontWeight={700} gutterBottom sx={{ color: 'text.primary' }}>
                No Comment Bots Yet
              </Typography>
              <Typography color="text.secondary" mb={3} sx={{ maxWidth: 400, mx: 'auto', fontSize: 14 }}>
                Create a bot to automatically send a DM to anyone who comments on your
                Instagram posts.
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<AddIcon />}
                  onClick={() => setAddOpen(true)}
                  sx={{
                    background: IG_GRAD,
                    textTransform: 'none',
                    fontWeight: 700,
                    px: 4,
                    py: 1.25,
                    borderRadius: '10px',
                    boxShadow: '0 4px 14px rgba(225,48,108,0.3)',
                    '&:hover': { background: IG_GRAD, opacity: 0.9 },
                  }}
                >
                  Create Comment Bot
                </Button>
              </Box>
            </Paper>
          )}
        </>
      )}

      {/* ── Add / Edit dialog ── */}
      <BotDialog
        key={editBot ? `edit-${editBot.id}` : 'add-comment'}
        open={addOpen || !!editBot}
        onClose={() => { setAddOpen(false); setEditBot(null); }}
        accounts={accounts}
        flows={flows}
        editBot={editBot}
        onSave={handleSaveBot}
        saving={savingBot}
      />

      {/* ── Delete confirm dialog ── */}
      <Dialog
        open={!!deleteBot}
        onClose={() => setDeleteBot(null)}
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle fontWeight={700}>Delete Comment Bot?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete{' '}
            <strong>{deleteBot?.title}</strong>? The bot will stop sending DMs to
            commenters.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setDeleteBot(null)}
            sx={{ textTransform: 'none', color: 'text.secondary' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={() => deleteBot && deleteMutation.mutate(deleteBot.id)}
            disabled={deleteMutation.isPending}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: 2,
              boxShadow: 'none',
              bgcolor: '#ef4444',
              '&:hover': { bgcolor: '#dc2626' },
            }}
          >
            {deleteMutation.isPending
              ? <CircularProgress size={16} color="inherit" />
              : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default InstaCommentDM;
