/**
 * Manage Webhooks — /user/manage-webhooks
 * Full-featured webhook management page (standalone, not embedded in tab)
 */
import { useState } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, Stack,
  Chip, IconButton, Tooltip, Divider, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Switch, Collapse,
  Alert, InputAdornment, Autocomplete,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Webhook as WebhookIcon,
  ContentCopy as CopyIcon,
  ExpandMore as ExpandIcon,
  ExpandLess as CollapseIcon,
  Close as CloseIcon,
  Lock as LockIcon,
  Link as LinkIcon,
  Visibility as ViewIcon,
  List as ListIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { webhookAPI } from '../../api/webhook.service';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageLoader from '../../components/common/PageLoader';

const PURPLE      = '#7c3aed';
const PURPLE_LIGHT = '#ede9fe';
const PURPLE_GRAD  = 'linear-gradient(135deg, #7c3aed 0%, #a78bfa 100%)';

const EVENT_OPTIONS = [
  'message', 'button_reply', 'form_submission', 'contact_created',
  'order_placed', 'payment_received', 'flow_completed', 'custom',
];

interface Webhook {
  id: number;
  webhook_id: string;
  name: string;
  description: string;
  events: string[];
  secret: string;
  active: number;
  createdAt: string;
}

const emptyForm = { name: '', description: '', events: [] as string[], secret: '' };

const ManageWebhooks = () => {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const baseUrl = `${window.location.protocol}//${window.location.host}`;

  const [dialogMode, setDialogMode]   = useState<'add'|'edit'|null>(null);
  const [editingWh,  setEditingWh]    = useState<Webhook|null>(null);
  const [deleteItem, setDeleteItem]   = useState<Webhook|null>(null);
  const [form,       setForm]         = useState(emptyForm);
  const [expandedId, setExpandedId]   = useState<string|null>(null);

  const copy = (text: string, label = 'Copied!') => {
    navigator.clipboard.writeText(text);
    toast.success(label);
  };

  // ── Query ──
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['webhooks'],
    queryFn: webhookAPI.getWebhooks,
  });
  const webhooks: Webhook[] = data?.data?.data || [];

  // ── Mutations ──
  const addMutation = useMutation({
    mutationFn: webhookAPI.addWebhook,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Webhook created');
        setDialogMode(null);
        qc.invalidateQueries({ queryKey: ['webhooks'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
    onError: () => toast.error('Request failed'),
  });

  const updateMutation = useMutation({
    mutationFn: webhookAPI.updateWebhook,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Webhook updated');
        setDialogMode(null);
        qc.invalidateQueries({ queryKey: ['webhooks'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (webhook_id: string) => webhookAPI.toggleWebhook(webhook_id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['webhooks'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (webhook_id: string) => webhookAPI.deleteWebhook(webhook_id),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Deleted');
        setDeleteItem(null);
        qc.invalidateQueries({ queryKey: ['webhooks'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
  });

  const openAdd = () => { setForm(emptyForm); setEditingWh(null); setDialogMode('add'); };
  const openEdit = (wh: Webhook) => {
    setForm({ name: wh.name, description: wh.description || '', events: wh.events || [], secret: wh.secret || '' });
    setEditingWh(wh);
    setDialogMode('edit');
  };

  const handleSave = () => {
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    if (dialogMode === 'edit' && editingWh) {
      updateMutation.mutate({ ...form, webhook_id: editingWh.webhook_id });
    } else {
      addMutation.mutate(form);
    }
  };

  return (
    <Box sx={{ maxWidth: 960, mx: 'auto' }}>
      {/* Page header */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2.5, background: PURPLE_GRAD, flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 52, height: 52, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <LinkIcon sx={{ fontSize: 28, color: '#fff' }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '1.15rem', color: '#fff' }}>Manage Webhooks</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>
                Create and manage incoming webhook endpoints
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Refresh">
              <IconButton size="small" onClick={() => refetch()}
                sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.18)', '&:hover': { bgcolor: 'rgba(255,255,255,0.32)' } }}>
                <RefreshIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
            <Button variant="contained" size="small" startIcon={<ListIcon />}
              onClick={() => navigate('/user/webhook-logs')}
              sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' } }}>
              View Logs
            </Button>
            <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={openAdd}
              sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' } }}>
              New Webhook
            </Button>
          </Box>
        </Box>

        {/* Stats bar */}
        {webhooks.length > 0 && (
          <Box sx={{ display: 'flex', gap: 0, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }}>
            {[
              { label: 'Total',  value: webhooks.length },
              { label: 'Active', value: webhooks.filter(w => w.active === 1).length },
              { label: 'Paused', value: webhooks.filter(w => w.active !== 1).length },
            ].map((s, i) => (
              <Box key={s.label} sx={{ flex: 1, px: 3, py: 1.5, borderRight: i < 2 ? '1px solid' : 'none', borderColor: 'divider', textAlign: 'center' }}>
                <Typography sx={{ fontSize: 20, fontWeight: 800, color: i === 1 ? '#16a34a' : PURPLE, lineHeight: 1 }}>{s.value}</Typography>
                <Typography sx={{ fontSize: 11, color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', mt: 0.25 }}>{s.label}</Typography>
              </Box>
            ))}
          </Box>
        )}
      </Paper>

      {/* Webhook list */}
      {isLoading ? (
        <PageLoader inline subtitle="Loading webhooks…" />
      ) : webhooks.length === 0 ? (
        <Paper variant="outlined" sx={{ borderRadius: 3, borderStyle: 'dashed', borderColor: '#ddd6fe', p: 6, textAlign: 'center' }}>
          <Box sx={{ width: 72, height: 72, borderRadius: '18px', mx: 'auto', mb: 2, background: PURPLE_GRAD, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <WebhookIcon sx={{ color: '#fff', fontSize: 36 }} />
          </Box>
          <Typography variant="h6" fontWeight={700} gutterBottom>No Webhooks Yet</Typography>
          <Typography color="text.secondary" mb={3} sx={{ maxWidth: 380, mx: 'auto', fontSize: 14 }}>
            Create a webhook endpoint to receive HTTP requests from Zapier, Make, n8n, or any custom system.
          </Typography>
          <Button variant="contained" size="large" startIcon={<AddIcon />} onClick={openAdd}
            sx={{ background: PURPLE_GRAD, textTransform: 'none', fontWeight: 700, px: 4, py: 1.25, borderRadius: '10px', boxShadow: '0 4px 12px rgba(124,58,237,0.3)' }}>
            Create First Webhook
          </Button>
        </Paper>
      ) : (
        <Stack spacing={1.5}>
          {webhooks.map(wh => {
            const isActive = wh.active === 1;
            const webhookUrl = `${baseUrl}/api/webhook/webhook/${wh.webhook_id}`;
            const expanded = expandedId === wh.webhook_id;
            return (
              <Paper key={wh.id} variant="outlined" sx={{ borderRadius: 3, borderColor: isActive ? '#ddd6fe' : 'divider', bgcolor: isActive ? '#faf5ff' : 'background.paper', overflow: 'hidden', transition: 'all 0.2s', '&:hover': { boxShadow: '0 4px 16px rgba(124,58,237,0.1)' } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, px: 2.5, py: 2 }}>
                  <Box sx={{ width: 44, height: 44, borderRadius: '12px', background: isActive ? PURPLE_GRAD : 'action.hover', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <WebhookIcon sx={{ fontSize: 22, color: isActive ? '#fff' : 'text.secondary' }} />
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                      <Typography fontWeight={700} fontSize={14} color="text.primary">{wh.name}</Typography>
                      <Chip label={isActive ? 'Active' : 'Paused'} size="small"
                        sx={{ height: 20, fontSize: 10, fontWeight: 700, bgcolor: isActive ? PURPLE_LIGHT : 'action.hover', color: isActive ? PURPLE : 'text.secondary' }} />
                      {(wh.events || []).map(e => (
                        <Chip key={e} label={e} size="small" sx={{ height: 18, fontSize: 9, bgcolor: '#f0f9ff', color: '#0369a1' }} />
                      ))}
                    </Box>
                    {wh.description ? (
                      <Typography variant="caption" color="text.secondary">{wh.description}</Typography>
                    ) : (
                      <Typography variant="caption" sx={{ fontFamily: 'monospace', fontSize: 11, color: 'text.secondary' }}>{wh.webhook_id}</Typography>
                    )}
                  </Box>
                  <Stack direction="row" spacing={0.25} alignItems="center" flexShrink={0}>
                    <Tooltip title={isActive ? 'Pause' : 'Activate'}>
                      <Switch size="small" checked={isActive}
                        onChange={() => toggleMutation.mutate(wh.webhook_id)}
                        sx={{ '& .MuiSwitch-thumb': { bgcolor: isActive ? PURPLE : 'text.disabled' }, '& .MuiSwitch-track': { bgcolor: isActive ? PURPLE_LIGHT : 'divider' } }} />
                    </Tooltip>
                    <Tooltip title="View logs">
                      <IconButton size="small" onClick={() => navigate('/user/webhook-logs')}
                        sx={{ color: 'text.secondary', '&:hover': { color: PURPLE } }}>
                        <ViewIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Edit">
                      <IconButton size="small" onClick={() => openEdit(wh)}
                        sx={{ color: 'text.secondary', '&:hover': { color: '#2563eb', bgcolor: '#eff6ff' } }}>
                        <EditIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton size="small" onClick={() => setDeleteItem(wh)}
                        sx={{ color: 'text.secondary', '&:hover': { color: '#ef4444', bgcolor: '#fee2e2' } }}>
                        <DeleteIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={expanded ? 'Collapse' : 'Show endpoint URL'}>
                      <IconButton size="small" onClick={() => setExpandedId(expanded ? null : wh.webhook_id)}
                        sx={{ color: 'text.secondary' }}>
                        {expanded ? <CollapseIcon sx={{ fontSize: 18 }} /> : <ExpandIcon sx={{ fontSize: 18 }} />}
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </Box>

                <Collapse in={expanded}>
                  <Box sx={{ px: 2.5, pb: 2 }}>
                    <Divider sx={{ mb: 1.5 }} />
                    <Typography sx={{ fontSize: 11, fontWeight: 700, color: 'text.secondary', mb: 0.75, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      Endpoint URL
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <TextField fullWidth size="small" value={webhookUrl}
                        slotProps={{ input: { readOnly: true, style: { fontFamily: 'monospace', fontSize: 12 } } }}
                        sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'action.hover' } }} />
                      <Tooltip title="Copy URL">
                        <IconButton onClick={() => copy(webhookUrl, 'URL copied!')}
                          sx={{ color: PURPLE, border: `1px solid ${PURPLE_LIGHT}`, borderRadius: 2, flexShrink: 0 }}>
                          <CopyIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 4, mt: 1.5, flexWrap: 'wrap' }}>
                      <Box>
                        <Typography sx={{ fontSize: 10, color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase' }}>Webhook ID</Typography>
                        <Typography sx={{ fontFamily: 'monospace', fontSize: 12, color: 'text.primary' }}>{wh.webhook_id}</Typography>
                      </Box>
                      <Box>
                        <Typography sx={{ fontSize: 10, color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase' }}>Created</Typography>
                        <Typography sx={{ fontSize: 12, color: 'text.primary' }}>{new Date(wh.createdAt).toLocaleDateString()}</Typography>
                      </Box>
                      <Box>
                        <Typography sx={{ fontSize: 10, color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase' }}>HMAC Secret</Typography>
                        <Typography sx={{ fontSize: 12, color: wh.secret ? 'text.primary' : 'text.secondary' }}>
                          {wh.secret ? '••••••••' : 'Not configured'}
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

      {/* ── Add / Edit dialog ── */}
      <Dialog open={!!dialogMode} onClose={() => setDialogMode(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2.25, background: PURPLE_GRAD }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 40, height: 40, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {dialogMode === 'edit' ? <EditIcon sx={{ color: '#fff', fontSize: 20 }} /> : <AddIcon sx={{ color: '#fff', fontSize: 22 }} />}
              </Box>
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>
                  {dialogMode === 'edit' ? 'Edit Webhook' : 'New Webhook Endpoint'}
                </Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>
                  {dialogMode === 'edit' ? 'Update webhook settings' : 'Create a new incoming webhook listener'}
                </Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => setDialogMode(null)} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ px: 3, pt: 3, pb: 1 }}>
          <Stack spacing={2.5}>
            <TextField label="Webhook name *" size="small" fullWidth placeholder="e.g. New Lead from Zapier"
              value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: PURPLE } }} />

            <TextField label="Description" size="small" fullWidth multiline rows={2}
              placeholder="What does this webhook receive?"
              value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />

            <Autocomplete
              multiple freeSolo
              options={EVENT_OPTIONS}
              value={form.events}
              onChange={(_, val) => setForm(f => ({ ...f, events: val as string[] }))}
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
              placeholder="HMAC signing secret"
              value={form.secret} onChange={e => setForm(f => ({ ...f, secret: e.target.value }))}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><LockIcon sx={{ fontSize: 16, color: 'text.secondary' }} /></InputAdornment> } }}
              helperText="Leave blank to skip HMAC signature verification" />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2.5, borderTop: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button onClick={() => setDialogMode(null)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={addMutation.isPending || updateMutation.isPending || !form.name}
            sx={{ textTransform: 'none', fontWeight: 700, background: PURPLE_GRAD, boxShadow: 'none', borderRadius: 2, px: 3 }}>
            {(addMutation.isPending || updateMutation.isPending)
              ? <CircularProgress size={16} color="inherit" />
              : dialogMode === 'edit' ? 'Save Changes' : 'Create Webhook'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Delete confirm ── */}
      <Dialog open={!!deleteItem} onClose={() => setDeleteItem(null)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Delete Webhook?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" mb={1}>
            Delete <strong>{deleteItem?.name}</strong>?
          </Typography>
          <Alert severity="warning" sx={{ fontSize: 12.5, borderRadius: 2 }}>
            All incoming request logs for this webhook will also be deleted.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setDeleteItem(null)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" color="error" disabled={deleteMutation.isPending}
            onClick={() => deleteItem && deleteMutation.mutate(deleteItem.webhook_id)}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, boxShadow: 'none' }}>
            {deleteMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ManageWebhooks;
