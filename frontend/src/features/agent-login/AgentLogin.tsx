import { useState } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Chip, Tooltip, Switch, Avatar, Stack, Divider,
  InputAdornment, Alert,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  OpenInNew as LoginIcon,
  SupervisorAccount as AgentIcon,
  Refresh as RefreshIcon,
  Close as CloseIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Lock as LockIcon,
  CheckCircle as CheckIcon,
  Info as InfoIcon,
  Visibility as ShowIcon,
  VisibilityOff as HideIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';

// ─── colours ─────────────────────────────────────────────────────────────────
const GREEN = '#008069';
const GREEN_LIGHT = '#e7f7ee';
const GREEN_GRAD = 'linear-gradient(135deg, #008069 0%, #25d366 100%)';

// ─── inline API (avoids broken agent.service.ts) ──────────────────────────────
const api = {
  getAgents:     ()                              => client.get('/api/agent/get_my_agents'),
  addAgent:      (d: any)                        => client.post('/api/agent/add_agent', d),
  delAgent:      (uid: string)                   => client.post('/api/agent/del_agent', { uid }),
  toggleActive:  (uid: string, active: boolean)  => client.post('/api/agent/change_agent_activeness', { agentUid: uid, activeness: active }),
  updateProfile: (d: any)                        => client.post('/api/user/update_agent_profile', d),
  autoLogin:     (uid: string)                   => client.post('/api/user/auto_agent_login', { uid }),
};

interface Agent {
  id: number;
  uid: string;
  name: string;
  email: string;
  mobile: string;
  comments: string;
  is_active: number;
  logs: string | null;
  createdAt: string;
}

interface AgentForm {
  name: string; email: string; mobile: string;
  password: string; comments: string;
}
const EMPTY: AgentForm = { name: '', email: '', mobile: '', password: '', comments: '' };

// ─── Activity badge helper ────────────────────────────────────────────────────
const getTodayStats = (logsStr: string | null) => {
  try {
    if (!logsStr) return null;
    const logs = JSON.parse(logsStr);
    const today = new Date().toISOString().split('T')[0];
    return logs?.dateTracking?.[today] || null;
  } catch { return null; }
};

// ─── Main component ───────────────────────────────────────────────────────────
const AgentLogin = () => {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [editAgent, setEditAgent] = useState<Agent | null>(null);
  const [deleteAgent, setDeleteAgent] = useState<Agent | null>(null);
  const [loginLoading, setLoginLoading] = useState<string | null>(null);
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState<AgentForm>(EMPTY);
  const [editForm, setEditForm] = useState({ name: '', email: '', mobile: '', newPas: '' });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['myAgents'],
    queryFn: api.getAgents,
  });
  const agents: Agent[] = data?.data?.data || data?.data || [];

  // ── Mutations ──
  const addMutation = useMutation({
    mutationFn: api.addAgent,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Agent account created');
        qc.invalidateQueries({ queryKey: ['myAgents'] });
        setAddOpen(false); setForm(EMPTY);
      } else toast.error(res.data?.msg || 'Failed to create agent');
    },
    onError: () => toast.error('Something went wrong'),
  });

  const delMutation = useMutation({
    mutationFn: (uid: string) => api.delAgent(uid),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Agent deleted');
        qc.invalidateQueries({ queryKey: ['myAgents'] });
        setDeleteAgent(null);
      } else toast.error(res.data?.msg || 'Failed');
    },
    onError: () => toast.error('Something went wrong'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ uid, active }: { uid: string; active: boolean }) =>
      api.toggleActive(uid, active),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['myAgents'] }),
    onError: () => toast.error('Failed to update status'),
  });

  const editMutation = useMutation({
    mutationFn: (d: any) => api.updateProfile(d),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Agent profile updated');
        qc.invalidateQueries({ queryKey: ['myAgents'] });
        setEditAgent(null);
      } else toast.error(res.data?.msg || 'Failed to update');
    },
    onError: () => toast.error('Something went wrong'),
  });

  // ── Auto Login ──
  const handleAutoLogin = async (uid: string) => {
    setLoginLoading(uid);
    try {
      const res = await api.autoLogin(uid);
      if (res.data?.success && res.data?.token) {
        const url = `/agent?token=${res.data.token}`;
        window.open(url, '_blank', 'noopener,noreferrer');
        toast.success('Opening agent panel…');
      } else {
        toast.error(res.data?.msg || 'Auto-login failed');
      }
    } catch {
      toast.error('Auto-login failed');
    } finally {
      setLoginLoading(null);
    }
  };

  const openEdit = (a: Agent) => {
    setEditAgent(a);
    setEditForm({ name: a.name, email: a.email, mobile: a.mobile, newPas: '' });
  };

  const field = (label: string, key: keyof AgentForm, type = 'text', icon?: React.ReactNode) => (
    <TextField
      label={label} type={type === 'password' && showPass ? 'text' : type}
      size="small" fullWidth value={form[key]}
      onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
      sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
      slotProps={{
        input: {
          startAdornment: icon ? <InputAdornment position="start">{icon}</InputAdornment> : undefined,
          endAdornment: type === 'password' ? (
            <InputAdornment position="end">
              <IconButton size="small" onClick={() => setShowPass(!showPass)} edge="end">
                {showPass ? <HideIcon sx={{ fontSize: 17 }} /> : <ShowIcon sx={{ fontSize: 17 }} />}
              </IconButton>
            </InputAdornment>
          ) : undefined,
        },
      }}
    />
  );

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ maxWidth: 960, mx: 'auto' }}>

      {/* ── PAGE HEADER ── */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}>
        <Box
          sx={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: 2, px: 3, py: 2.5, background: GREEN_GRAD, flexWrap: 'wrap',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 52, height: 52, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <AgentIcon sx={{ fontSize: 28, color: '#fff' }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '1.2rem', color: '#fff' }}>Agent Login</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>
                Manage sub-agents and grant them access to your inbox
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Refresh">
              <IconButton size="small" onClick={() => refetch()} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.18)', '&:hover': { bgcolor: 'rgba(255,255,255,0.32)' } }}>
                <RefreshIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
            <Button
              variant="contained" size="small" startIcon={<AddIcon />}
              onClick={() => setAddOpen(true)}
              sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' } }}
            >
              Add Agent
            </Button>
          </Box>
        </Box>

        {/* How it works strip */}
        <Box sx={{ px: 3, py: 1.75, bgcolor: GREEN_LIGHT, borderTop: '1px solid #c8e6c9', display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
          <InfoIcon sx={{ fontSize: 16, color: GREEN, mt: 0.15, flexShrink: 0 }} />
          <Typography variant="body2" sx={{ color: '#1b5e20', fontSize: 13 }}>
            Agents can handle chats on your behalf. Use <strong>Auto Login</strong> to open their session in a new tab, or share their credentials for independent access via <strong>/agent</strong>.
          </Typography>
        </Box>
      </Paper>

      {/* ── Stats row ── */}
      {agents.length > 0 && (
        <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
          {[
            { label: 'Total Agents', value: agents.length, color: GREEN },
            { label: 'Active', value: agents.filter(a => a.is_active).length, color: '#16a34a' },
            { label: 'Inactive', value: agents.filter(a => !a.is_active).length, color: 'text.secondary' },
          ].map((s) => (
            <Paper key={s.label} variant="outlined" sx={{ px: 2.5, py: 1.75, borderRadius: 2.5, flex: '1 1 120px', borderColor: 'divider', bgcolor: 'background.paper' }}>
              <Typography variant="h5" fontWeight={800} sx={{ color: s.color, lineHeight: 1 }}>{s.value}</Typography>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>{s.label}</Typography>
            </Paper>
          ))}
        </Box>
      )}

      {/* ── Loading ── */}
      {isLoading && (
        <PageLoader inline subtitle="Loading agents…" />
      )}

      {/* ── Empty state ── */}
      {!isLoading && agents.length === 0 && (
        <Paper variant="outlined" sx={{ borderRadius: 3, borderStyle: 'dashed', borderColor: '#c8e6c9', p: 5, textAlign: 'center', bgcolor: 'background.paper' }}>
          <Box sx={{ width: 72, height: 72, borderRadius: '18px', mx: 'auto', mb: 2, background: GREEN_GRAD, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AgentIcon sx={{ color: '#fff', fontSize: 36 }} />
          </Box>
          <Typography variant="h6" fontWeight={700} gutterBottom color="text.primary">No agents yet</Typography>
          <Typography color="text.secondary" mb={3} sx={{ maxWidth: 380, mx: 'auto', fontSize: 14 }}>
            Add sub-agents so they can handle incoming chats on your behalf.
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Button variant="contained" size="large" startIcon={<AddIcon />} onClick={() => setAddOpen(true)}
              sx={{ background: GREEN_GRAD, textTransform: 'none', fontWeight: 700, px: 4, py: 1.25, borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,128,105,0.3)', '&:hover': { background: GREEN_GRAD, opacity: 0.9 } }}>
              Add Agent
            </Button>
          </Box>
        </Paper>
      )}

      {/* ── Agent table ── */}
      {!isLoading && agents.length > 0 && (
        <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                {['Agent', 'Email', 'Mobile', 'Today Activity', 'Active', 'Actions'].map((h) => (
                  <TableCell key={h} sx={{ fontWeight: 700, fontSize: 12, color: 'text.primary', py: 1.5 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {agents.map((a) => {
                const stats = getTodayStats(a.logs);
                return (
                  <TableRow key={a.id} sx={{ '&:hover': { bgcolor: 'action.hover' } }}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                        <Avatar sx={{ width: 34, height: 34, background: GREEN_GRAD, fontSize: 14, fontWeight: 700 }}>
                          {a.name?.charAt(0).toUpperCase()}
                        </Avatar>
                        <Box>
                          <Typography fontWeight={700} fontSize={13} color="text.primary">{a.name}</Typography>
                          <Typography variant="caption" color="text.disabled">
                            Added {new Date(a.createdAt).toLocaleDateString('en-IN')}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ fontSize: 13, color: 'text.primary' }}>{a.email}</TableCell>
                    <TableCell sx={{ fontSize: 13, color: 'text.primary' }}>{a.mobile || '—'}</TableCell>
                    <TableCell>
                      {stats ? (
                        <Stack direction="row" spacing={0.75} flexWrap="wrap">
                          <Chip label={`↑ ${stats.logins ?? 0} logins`} size="small" sx={{ height: 20, fontSize: 10, bgcolor: '#dcfce7', color: '#15803d', fontWeight: 600 }} />
                          <Chip label={`↓ ${stats.logouts ?? 0} logouts`} size="small" sx={{ height: 20, fontSize: 10, bgcolor: 'action.hover', color: 'text.secondary', fontWeight: 600 }} />
                        </Stack>
                      ) : (
                        <Typography variant="caption" color="text.disabled">No activity today</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Switch
                        size="small"
                        checked={!!a.is_active}
                        onChange={(e) => toggleMutation.mutate({ uid: a.uid, active: e.target.checked })}
                        sx={{ '& .MuiSwitch-switchBase.Mui-checked': { color: GREEN }, '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: GREEN } }}
                      />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.25}>
                        <Tooltip title="Auto Login as this agent">
                          <IconButton size="small" onClick={() => handleAutoLogin(a.uid)} disabled={loginLoading === a.uid}
                            sx={{ color: GREEN, '&:hover': { bgcolor: GREEN_LIGHT } }}>
                            {loginLoading === a.uid ? <CircularProgress size={15} /> : <LoginIcon sx={{ fontSize: 17 }} />}
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit agent">
                          <IconButton size="small" onClick={() => openEdit(a)} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary' } }}>
                            <EditIcon sx={{ fontSize: 17 }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete agent">
                          <IconButton size="small" onClick={() => setDeleteAgent(a)} sx={{ color: 'text.secondary', '&:hover': { color: '#ef4444', bgcolor: '#fee2e2' } }}>
                            <DeleteIcon sx={{ fontSize: 17 }} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* ══ ADD AGENT DIALOG ══ */}
      <Dialog open={addOpen} onClose={() => { setAddOpen(false); setForm(EMPTY); }} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2.25, background: GREEN_GRAD }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 40, height: 40, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AddIcon sx={{ color: '#fff', fontSize: 22 }} />
              </Box>
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Add New Agent</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Create a sub-agent account</Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => { setAddOpen(false); setForm(EMPTY); }} sx={{ color: '#fff', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' } }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ px: 3, py: 3 }}>
          <Stack spacing={2}>
            {field('Full Name', 'name', 'text', <PersonIcon sx={{ fontSize: 17, color: 'text.secondary' }} />)}
            {field('Email Address', 'email', 'email', <EmailIcon sx={{ fontSize: 17, color: 'text.secondary' }} />)}
            {field('Mobile Number', 'mobile', 'text', <PhoneIcon sx={{ fontSize: 17, color: 'text.secondary' }} />)}
            {field('Password', 'password', 'password', <LockIcon sx={{ fontSize: 17, color: 'text.secondary' }} />)}
            <TextField
              label="Comments (optional)" value={form.comments} multiline rows={2} size="small" fullWidth
              onChange={(e) => setForm((p) => ({ ...p, comments: e.target.value }))}
              placeholder="Notes about this agent"
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, borderTop: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button onClick={() => { setAddOpen(false); setForm(EMPTY); }} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button
            variant="contained"
            disabled={addMutation.isPending || !form.name || !form.email || !form.password || !form.mobile}
            onClick={() => addMutation.mutate(form)}
            sx={{ textTransform: 'none', fontWeight: 700, background: GREEN_GRAD, boxShadow: 'none', borderRadius: 2, px: 3, '&:hover': { background: GREEN_GRAD, opacity: 0.9 }, '&:disabled': { opacity: 0.5 } }}
          >
            {addMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Create Agent'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ══ EDIT AGENT DIALOG ══ */}
      <Dialog open={!!editAgent} onClose={() => setEditAgent(null)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2.25, background: GREEN_GRAD }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 40, height: 40, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <EditIcon sx={{ color: '#fff', fontSize: 20 }} />
              </Box>
              <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Edit Agent — {editAgent?.name}</Typography>
            </Box>
            <IconButton size="small" onClick={() => setEditAgent(null)} sx={{ color: '#fff', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' } }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ px: 3, py: 3 }}>
          <Stack spacing={2}>
            <TextField label="Full Name" size="small" fullWidth value={editForm.name}
              onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><PersonIcon sx={{ fontSize: 17, color: 'text.secondary' }} /></InputAdornment> } }}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }} />
            <TextField label="Email Address" size="small" fullWidth value={editForm.email}
              onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><EmailIcon sx={{ fontSize: 17, color: 'text.secondary' }} /></InputAdornment> } }}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }} />
            <TextField label="Mobile Number" size="small" fullWidth value={editForm.mobile}
              onChange={(e) => setEditForm((p) => ({ ...p, mobile: e.target.value }))}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><PhoneIcon sx={{ fontSize: 17, color: 'text.secondary' }} /></InputAdornment> } }}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }} />
            <TextField label="New Password (leave blank to keep current)" type="password" size="small" fullWidth
              value={editForm.newPas} onChange={(e) => setEditForm((p) => ({ ...p, newPas: e.target.value }))} placeholder="Optional — only fill to change"
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><LockIcon sx={{ fontSize: 17, color: 'text.secondary' }} /></InputAdornment> } }}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, borderTop: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button onClick={() => setEditAgent(null)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button
            variant="contained"
            disabled={editMutation.isPending || !editForm.name || !editForm.email || !editForm.mobile}
            onClick={() => editMutation.mutate({ uid: editAgent?.uid, ...editForm })}
            sx={{ textTransform: 'none', fontWeight: 700, background: GREEN_GRAD, boxShadow: 'none', borderRadius: 2, px: 3, '&:hover': { background: GREEN_GRAD, opacity: 0.9 } }}
          >
            {editMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ══ DELETE CONFIRM ══ */}
      <Dialog open={!!deleteAgent} onClose={() => setDeleteAgent(null)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Delete Agent?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete <strong>{deleteAgent?.name}</strong> ({deleteAgent?.email})?
            This cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteAgent(null)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" color="error" disabled={delMutation.isPending}
            onClick={() => deleteAgent && delMutation.mutate(deleteAgent.uid)}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, boxShadow: 'none' }}>
            {delMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AgentLogin;
