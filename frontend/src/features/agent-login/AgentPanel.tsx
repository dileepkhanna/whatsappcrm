import { useState, useEffect } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, Avatar,
  Chip, Stack, Divider, IconButton, Tooltip, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Badge, Alert, InputAdornment, useMediaQuery, useTheme,
} from '@mui/material';
import {
  Chat as ChatIcon,
  Task as TaskIcon,
  Person as PersonIcon,
  Logout as LogoutIcon,
  CheckCircle as CheckIcon,
  HourglassEmpty as PendingIcon,
  Refresh as RefreshIcon,
  WhatsApp as WAIcon,
  Send as SendIcon,
  Phone as PhoneIcon,
  Email as EmailIcon,
  Info as InfoIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

// ─── colours ─────────────────────────────────────────────────────────────────
const GREEN = '#008069';
const GREEN_LIGHT = '#e7f7ee';
const GREEN_GRAD = 'linear-gradient(135deg, #008069 0%, #25d366 100%)';

// ─── Token helper ─────────────────────────────────────────────────────────────
const getAgentToken = () =>
  localStorage.getItem('agent_token') || sessionStorage.getItem('agent_token') || '';

const agentClient = (method: 'get' | 'post', url: string, data?: any) =>
  client.request({
    method,
    url,
    data,
    headers: { Authorization: `Bearer ${getAgentToken()}` },
  });

// ─── API ──────────────────────────────────────────────────────────────────────
const api = {
  getMe:          ()        => agentClient('get',  '/api/agent/get_me'),
  getChats:       ()        => agentClient('get',  '/api/agent/get_my_assigned_chats'),
  getTasks:       ()        => agentClient('get',  '/api/agent/get_my_task'),
  getQuickReplies:()        => agentClient('get',  '/api/agent/get_all_quick_reply'),
  markTaskDone:   (id: number, comment: string) =>
    agentClient('post', '/api/agent/mark_task_complete', { id, comment }),
  logout:         ()        => agentClient('get',  '/api/agent/logout'),
  sendText:       (chatId: string, toNumber: string, toName: string, message: string) =>
    agentClient('post', '/api/agent/send_text', { chatId, toNumber, toName, text: message }),
};

interface AgentMe {
  uid: string; name: string; email: string; mobile: string;
  is_active: number; owner_uid: string; logs: string | null; createdAt: string;
}

interface AgentChat {
  chat_id: string; sender_name: string; sender_mobile: string;
  last_message: any; origin: string;
}

interface AgentTask {
  id: number; title: string; description: string; status: string; createdAt: string;
}

// ─── Tab nav ──────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'chats', label: 'Assigned Chats', icon: <ChatIcon sx={{ fontSize: 18 }} /> },
  { id: 'tasks', label: 'My Tasks',       icon: <TaskIcon sx={{ fontSize: 18 }} /> },
  { id: 'profile', label: 'Profile',      icon: <PersonIcon sx={{ fontSize: 18 }} /> },
] as const;
type TabId = typeof TABS[number]['id'];

// ─── Main component ───────────────────────────────────────────────────────────
const AgentPanel = () => {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [activeTab, setActiveTab] = useState<TabId>('chats');
  const [taskComment, setTaskComment] = useState('');
  const [completingTask, setCompletingTask] = useState<number | null>(null);
  const [sendDialog, setSendDialog] = useState<AgentChat | null>(null);
  const [sendMsg, setSendMsg] = useState('');
  const [logoutConfirm, setLogoutConfirm] = useState(false);

  const token = getAgentToken();

  // Redirect if no token
  useEffect(() => {
    if (!token) navigate('/agent', { replace: true });
  }, [token, navigate]);

  // Intercept logout flag from any API response
  useEffect(() => {
    const interceptor = client.interceptors.response.use((res) => {
      if (res.data?.logout === true) {
        localStorage.removeItem('agent_token');
        sessionStorage.removeItem('agent_token');
        toast.error(res.data?.msg || 'Session expired');
        navigate('/agent', { replace: true });
      }
      return res;
    });
    return () => client.interceptors.response.eject(interceptor);
  }, [navigate]);

  // ── Queries ──
  const meQuery   = useQuery({ queryKey: ['agentMe'],    queryFn: api.getMe,    enabled: !!token });
  const chatsQuery = useQuery({ queryKey: ['agentChats'], queryFn: api.getChats, enabled: !!token && activeTab === 'chats', refetchInterval: activeTab === 'chats' ? 15_000 : false });
  // Always fetch tasks (not gated on tab) so the badge count is always current
  const tasksQuery = useQuery({
    queryKey: ['agentTasks'],
    queryFn: api.getTasks,
    enabled: !!token,
    refetchInterval: 20_000,   // poll every 20s so newly assigned tasks appear
    staleTime: 0,              // always consider stale → refetch on mount
  });

  const rawMe = meQuery.data?.data;
  const me: AgentMe | null = rawMe?.data || (rawMe && typeof rawMe === 'object' && !Array.isArray(rawMe) && rawMe.uid ? rawMe : null);
  const rawChatsBody = chatsQuery.data?.data;
  const chats: AgentChat[] = Array.isArray(rawChatsBody)
    ? rawChatsBody
    : (rawChatsBody?.data || []);
  // Handle both { data: [...] } and direct array responses
  const rawTasksBody = tasksQuery.data?.data;
  const tasks: AgentTask[] = Array.isArray(rawTasksBody)
    ? rawTasksBody
    : (rawTasksBody?.data || []);
  const pendingTasks = tasks.filter(t => t.status !== 'COMPLETED');
  const completedTasks = tasks.filter(t => t.status === 'COMPLETED');

  // ── Mutations ──
  const markDoneMutation = useMutation({
    mutationFn: ({ id, comment }: { id: number; comment: string }) =>
      api.markTaskDone(id, comment),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Task marked as complete');
        setCompletingTask(null);
        setTaskComment('');
        qc.invalidateQueries({ queryKey: ['agentTasks'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
    onError: () => toast.error('Something went wrong'),
  });

  const sendMutation = useMutation({
    mutationFn: () =>
      api.sendText(
        sendDialog!.chat_id,
        sendDialog!.sender_mobile,
        sendDialog!.sender_name,
        sendMsg,
      ),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Message sent!');
        setSendDialog(null);
        setSendMsg('');
      } else toast.error(res.data?.msg || 'Failed to send');
    },
    onError: () => toast.error('Send failed'),
  });

  const logoutMutation = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      localStorage.removeItem('agent_token');
      sessionStorage.removeItem('agent_token');
      toast.success('Logged out successfully');
      navigate('/agent', { replace: true });
    },
    onError: () => {
      // Still clear the token locally
      localStorage.removeItem('agent_token');
      sessionStorage.removeItem('agent_token');
      navigate('/agent', { replace: true });
    },
  });

  const lastMessage = (chat: AgentChat) => {
    try {
      const lm = typeof chat.last_message === 'string'
        ? JSON.parse(chat.last_message)
        : chat.last_message;
      return lm?.msgContext?.text?.body || lm?.text?.body || lm?.type || '—';
    } catch { return '—'; }
  };

  if (!token) return null;

  if (meQuery.isLoading) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(160deg, #f0fdf4 0%, #e0f2fe 100%)' }}>
        <CircularProgress sx={{ color: GREEN }} />
      </Box>
    );
  }

  if (!me) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Paper sx={{ p: 4, borderRadius: 3, textAlign: 'center', maxWidth: 380 }}>
          <Typography fontWeight={700} mb={1}>Session Expired</Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>Your agent session is invalid or expired.</Typography>
          <Button variant="contained" onClick={() => navigate('/agent')}
            sx={{ background: GREEN_GRAD, textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none' }}>
            Back to Login
          </Button>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', display: 'flex', flexDirection: 'column' }}>

      {/* ── TOP BAR ── */}
      <Box
        sx={{
          background: GREEN_GRAD,
          px: { xs: 1.5, sm: 3 }, py: { xs: 1.25, sm: 1.75 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          boxShadow: '0 2px 8px rgba(0,128,105,0.25)',
          position: 'sticky', top: 0, zIndex: 100,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 }, minWidth: 0 }}>
          <Box sx={{ width: 38, height: 38, flexShrink: 0, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <WAIcon sx={{ fontSize: 22, color: '#fff' }} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap sx={{ fontWeight: 700, fontSize: { xs: 14, sm: 15 }, color: '#fff', lineHeight: 1.2 }}>
              WhatsCRM Agent
            </Typography>
            <Typography noWrap sx={{ fontSize: 11.5, color: 'rgba(255,255,255,0.8)', maxWidth: { xs: 150, sm: 'none' }, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {me.email}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.75, sm: 1.5 }, flexShrink: 0 }}>
          {/* Pending task badge */}
          {pendingTasks.length > 0 && (
            <Chip
              label={`${pendingTasks.length} task${pendingTasks.length > 1 ? 's' : ''} pending`}
              size="small"
              onClick={() => setActiveTab('tasks')}
              sx={{ display: { xs: 'none', sm: 'flex' }, bgcolor: '#fef9c3', color: '#854d0e', fontWeight: 700, fontSize: 11, height: 24, cursor: 'pointer' }}
            />
          )}
          <Avatar sx={{ width: 34, height: 34, bgcolor: 'rgba(255,255,255,0.25)', fontSize: 15, fontWeight: 700, color: '#fff' }}>
            {me.name?.charAt(0).toUpperCase()}
          </Avatar>
          <Tooltip title="Logout">
            <IconButton size="small" onClick={() => setLogoutConfirm(true)}
              sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.15)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' } }}>
              <LogoutIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* ── TAB STRIP ── */}
      <Box
        sx={{
          bgcolor: 'background.paper',
          borderBottom: '1px solid',
          borderColor: 'divider',
          px: { xs: 1, sm: 2 },
          display: 'flex',
          gap: 0.5,
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          '&::-webkit-scrollbar': { display: 'none' },
          scrollbarWidth: 'none',
        }}
      >
        {TABS.map((t) => (
          <Button
            key={t.id}
            startIcon={t.icon}
            onClick={() => setActiveTab(t.id)}
            sx={{
              flexShrink: 0,
              whiteSpace: 'nowrap',
              textTransform: 'none',
              fontWeight: activeTab === t.id ? 700 : 500,
              fontSize: { xs: 12.5, sm: 13.5 },
              px: { xs: 1.5, sm: 2 },
              py: 1.5,
              borderRadius: 0,
              color: activeTab === t.id ? GREEN : 'text.secondary',
              borderBottom: activeTab === t.id ? `2.5px solid ${GREEN}` : '2.5px solid transparent',
              '&:hover': { bgcolor: GREEN_LIGHT, color: GREEN },
            }}
          >
            {t.label}
            {t.id === 'tasks' && pendingTasks.length > 0 && (
              <Box sx={{ ml: 0.75, width: 18, height: 18, borderRadius: '50%', bgcolor: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Typography sx={{ fontSize: 10, color: '#fff', fontWeight: 700, lineHeight: 1 }}>{pendingTasks.length}</Typography>
              </Box>
            )}
          </Button>
        ))}
      </Box>

      {/* ── BODY ── */}
      <Box sx={{ flex: 1, p: { xs: 2, sm: 3 }, maxWidth: 900, mx: 'auto', width: '100%' }}>

        {/* ══ CHATS TAB ══ */}
        {activeTab === 'chats' && (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography fontWeight={700} fontSize={15} color="text.primary">
                Assigned Chats ({chats.length})
              </Typography>
              <Tooltip title="Refresh">
                <IconButton size="small" onClick={() => qc.invalidateQueries({ queryKey: ['agentChats'] })}
                  sx={{ color: GREEN }}>
                  {chatsQuery.isFetching ? <CircularProgress size={16} /> : <RefreshIcon sx={{ fontSize: 18 }} />}
                </IconButton>
              </Tooltip>
            </Box>

            {chatsQuery.isLoading ? (
              <PageLoader inline subtitle="Loading chats…" />
            ) : chats.length === 0 ? (
              <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', borderRadius: 3, borderColor: 'divider' }}>
                <ChatIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
                <Typography fontWeight={700} color="text.primary" gutterBottom>No chats assigned yet</Typography>
                <Typography variant="body2" color="text.secondary">
                  Your manager will assign conversations to you from the inbox.
                </Typography>
              </Paper>
            ) : (
              <Stack spacing={1.5}>
                {chats.map((chat) => (
                  <Paper key={chat.chat_id} variant="outlined"
                    sx={{ p: 2, borderRadius: 2.5, borderColor: 'divider', bgcolor: 'background.paper', cursor: 'pointer', transition: 'all 0.15s', '&:hover': { borderColor: GREEN, boxShadow: `0 0 0 1.5px ${GREEN}22` } }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar sx={{ width: 44, height: 44, background: GREEN_GRAD, fontWeight: 700, fontSize: 17 }}>
                        {chat.sender_name?.charAt(0)?.toUpperCase() || '?'}
                      </Avatar>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography fontWeight={700} fontSize={14} color="text.primary" noWrap>
                            {chat.sender_name || 'Unknown'}
                          </Typography>
                          <Chip label={chat.origin || 'meta'} size="small"
                            sx={{ height: 18, fontSize: 10, bgcolor: GREEN_LIGHT, color: GREEN, fontWeight: 600 }} />
                        </Box>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace', fontSize: 11.5 }}>
                          {chat.sender_mobile}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap fontSize={12.5} mt={0.25}>
                          {lastMessage(chat)}
                        </Typography>
                      </Box>
                      <Tooltip title="Send message">
                        <IconButton
                          size="small"
                          onClick={() => setSendDialog(chat)}
                          sx={{ color: GREEN, bgcolor: GREEN_LIGHT, '&:hover': { bgcolor: '#c8e6c9' } }}
                        >
                          <SendIcon sx={{ fontSize: 17 }} />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Paper>
                ))}
              </Stack>
            )}
          </>
        )}

        {/* ══ TASKS TAB ══ */}
        {activeTab === 'tasks' && (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography fontWeight={700} fontSize={15} color="text.primary">
                My Tasks
              </Typography>
              <Tooltip title="Refresh">
                <IconButton size="small" onClick={() => qc.invalidateQueries({ queryKey: ['agentTasks'] })} sx={{ color: GREEN }}>
                  {tasksQuery.isFetching ? <CircularProgress size={16} /> : <RefreshIcon sx={{ fontSize: 18 }} />}
                </IconButton>
              </Tooltip>
            </Box>

            {tasksQuery.isLoading ? (
              <PageLoader inline subtitle="Loading tasks…" />
            ) : tasks.length === 0 ? (
              <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', borderRadius: 3, borderColor: 'divider' }}>
                <TaskIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
                <Typography fontWeight={700} color="text.primary" gutterBottom>No tasks assigned</Typography>
                <Typography variant="body2" color="text.secondary">
                  Your manager hasn't assigned any tasks to you yet.
                </Typography>
              </Paper>
            ) : (
              <Stack spacing={1.5}>
                {tasks.map((task) => {
                  const isDone = task.status === 'COMPLETED';
                  const isCompleting = completingTask === task.id;
                  return (
                    <Paper key={task.id} variant="outlined"
                      sx={{ p: 2.5, borderRadius: 2.5, borderColor: isDone ? '#d1fae5' : 'divider', bgcolor: isDone ? '#f0fdf4' : 'background.paper' }}>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                        <Box sx={{ mt: 0.25, flexShrink: 0 }}>
                          {isDone
                            ? <CheckIcon sx={{ fontSize: 22, color: '#16a34a' }} />
                            : <PendingIcon sx={{ fontSize: 22, color: '#f59e0b' }} />}
                        </Box>
                        <Box sx={{ flex: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <Typography fontWeight={700} fontSize={14} color="text.primary">{task.title}</Typography>
                            <Chip
                              label={isDone ? 'Completed' : 'Pending'}
                              size="small"
                              sx={{ height: 20, fontSize: 10, fontWeight: 700, bgcolor: isDone ? '#dcfce7' : '#fef9c3', color: isDone ? '#15803d' : '#854d0e' }}
                            />
                          </Box>
                          <Typography variant="body2" color="text.secondary" fontSize={13} mb={1}>
                            {task.description}
                          </Typography>
                          <Typography variant="caption" color="text.disabled">
                            Assigned {new Date(task.createdAt).toLocaleDateString('en-IN')}
                          </Typography>

                          {!isDone && (
                            <>
                              {isCompleting ? (
                                <Box sx={{ mt: 1.5 }}>
                                  <TextField
                                    label="Your completion comment"
                                    placeholder="Describe what you did…"
                                    size="small"
                                    fullWidth
                                    multiline
                                    rows={2}
                                    value={taskComment}
                                    onChange={(e) => setTaskComment(e.target.value)}
                                    sx={{ mb: 1, '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
                                  />
                                  <Box sx={{ display: 'flex', gap: 1 }}>
                                    <Button
                                      size="small"
                                      variant="contained"
                                      disabled={!taskComment || markDoneMutation.isPending}
                                      onClick={() => markDoneMutation.mutate({ id: task.id, comment: taskComment })}
                                      sx={{ textTransform: 'none', fontWeight: 600, bgcolor: GREEN, '&:hover': { bgcolor: '#006e5a' }, boxShadow: 'none', borderRadius: 2 }}
                                    >
                                      {markDoneMutation.isPending ? <CircularProgress size={14} color="inherit" /> : 'Mark Complete'}
                                    </Button>
                                    <Button size="small" onClick={() => { setCompletingTask(null); setTaskComment(''); }}
                                      sx={{ textTransform: 'none', color: 'text.secondary' }}>
                                      Cancel
                                    </Button>
                                  </Box>
                                </Box>
                              ) : (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  startIcon={<CheckIcon sx={{ fontSize: 14 }} />}
                                  onClick={() => setCompletingTask(task.id)}
                                  sx={{ mt: 1, textTransform: 'none', fontWeight: 600, borderColor: GREEN, color: GREEN, borderRadius: 2, '&:hover': { bgcolor: GREEN_LIGHT } }}
                                >
                                  Mark as Done
                                </Button>
                              )}
                            </>
                          )}
                        </Box>
                      </Box>
                    </Paper>
                  );
                })}
              </Stack>
            )}
          </>
        )}

        {/* ══ PROFILE TAB ══ */}
        {activeTab === 'profile' && (
          <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden', borderColor: 'divider' }}>
            {/* Header */}
            <Box sx={{ background: GREEN_GRAD, px: 3, py: 3, display: 'flex', alignItems: 'center', gap: 2.5 }}>
              <Avatar sx={{ width: 64, height: 64, bgcolor: 'rgba(255,255,255,0.2)', fontSize: '1.75rem', fontWeight: 700, color: '#fff', border: '3px solid rgba(255,255,255,0.3)' }}>
                {me.name?.charAt(0).toUpperCase()}
              </Avatar>
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: '1.2rem', color: '#fff', lineHeight: 1.2 }}>
                  {me.name}
                </Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 13 }}>
                  Agent Account
                </Typography>
                <Chip
                  label={me.is_active ? 'Active' : 'Inactive'}
                  size="small"
                  sx={{ mt: 0.75, height: 20, fontSize: 10, fontWeight: 700, bgcolor: me.is_active ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.35)' }}
                />
              </Box>
            </Box>

            {/* Details */}
            <Box sx={{ p: 3 }}>
              <Typography fontWeight={700} fontSize={13} color="text.secondary" mb={2} sx={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Account Details
              </Typography>
              <Stack spacing={1.75}>
                {[
                  { icon: <EmailIcon sx={{ fontSize: 17, color: 'text.secondary' }} />, label: 'Email', value: me.email },
                  { icon: <PhoneIcon sx={{ fontSize: 17, color: 'text.secondary' }} />, label: 'Mobile', value: me.mobile || '—' },
                  { icon: <PersonIcon sx={{ fontSize: 17, color: 'text.secondary' }} />, label: 'Agent ID', value: me.uid, mono: true },
                  { icon: <InfoIcon sx={{ fontSize: 17, color: 'text.secondary' }} />, label: 'Member Since', value: new Date(me.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) },
                ].map((row) => (
                  <Box key={row.label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{ width: 34, height: 34, borderRadius: '8px', bgcolor: 'action.hover', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {row.icon}
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.disabled" fontWeight={600} display="block" sx={{ lineHeight: 1.1, textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.5px' }}>
                        {row.label}
                      </Typography>
                      <Typography fontSize={13.5} color="text.primary" sx={{ fontFamily: (row as any).mono ? 'monospace' : 'inherit' }}>
                        {row.value}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Stack>

              <Divider sx={{ my: 3 }} />

              {/* Today's activity */}
              {(() => {
                try {
                  const logs = me.logs ? JSON.parse(me.logs) : {};
                  const today = new Date().toISOString().split('T')[0];
                  const stats = logs?.dateTracking?.[today];
                  if (!stats) return null;
                  return (
                    <Box>
                      <Typography fontWeight={700} fontSize={13} color="text.secondary" mb={1.5} sx={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Today's Activity
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                        {[
                          { label: 'Logins', value: stats.logins || 0, color: '#16a34a' },
                          { label: 'Logouts', value: stats.logouts || 0, color: 'text.secondary' },
                        ].map((s) => (
                          <Paper key={s.label} variant="outlined" sx={{ px: 2.5, py: 1.5, borderRadius: 2, flex: '1 1 100px' }}>
                            <Typography variant="h5" fontWeight={800} sx={{ color: s.color, lineHeight: 1 }}>{s.value}</Typography>
                            <Typography variant="caption" color="text.secondary" fontWeight={600}>{s.label}</Typography>
                          </Paper>
                        ))}
                      </Box>
                      {stats.lastLogin && (
                        <Typography variant="caption" color="text.disabled" display="block" mt={1.25}>
                          Last login: {new Date(stats.lastLogin).toLocaleTimeString('en-IN')}
                        </Typography>
                      )}
                    </Box>
                  );
                } catch { return null; }
              })()}

              <Divider sx={{ my: 3 }} />

              <Button
                variant="outlined"
                color="error"
                startIcon={<LogoutIcon />}
                onClick={() => setLogoutConfirm(true)}
                fullWidth
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, py: 1.25 }}
              >
                Sign Out
              </Button>
            </Box>
          </Paper>
        )}
      </Box>

      {/* ══ SEND MESSAGE DIALOG ══ */}
      <Dialog open={!!sendDialog} onClose={() => { setSendDialog(null); setSendMsg(''); }}
        fullScreen={isMobile}
        maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: { xs: 0, sm: 3 } } }}>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2, background: GREEN_GRAD }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <SendIcon sx={{ color: '#fff', fontSize: 20 }} />
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>Send Message</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>
                  To: {sendDialog?.sender_name} ({sendDialog?.sender_mobile})
                </Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => { setSendDialog(null); setSendMsg(''); }}
              sx={{ color: '#fff', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' } }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ px: 3, py: 3 }}>
          <TextField
            label="Message" placeholder="Type your message…"
            fullWidth multiline rows={4} size="small" autoFocus
            value={sendMsg} onChange={(e) => setSendMsg(e.target.value)}
            sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, borderTop: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button onClick={() => { setSendDialog(null); setSendMsg(''); }} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!sendMsg.trim() || sendMutation.isPending}
            onClick={() => sendMutation.mutate()}
            sx={{ textTransform: 'none', fontWeight: 700, background: GREEN_GRAD, boxShadow: 'none', borderRadius: 2, px: 3, '&:hover': { background: GREEN_GRAD, opacity: 0.9 } }}
          >
            {sendMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Send'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ══ LOGOUT CONFIRM ══ */}
      <Dialog open={logoutConfirm} onClose={() => setLogoutConfirm(false)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Sign Out?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to sign out of your agent session?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setLogoutConfirm(false)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" color="error" disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, boxShadow: 'none' }}>
            {logoutMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Sign Out'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AgentPanel;
