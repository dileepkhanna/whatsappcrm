import { useState } from 'react';
import {
  Box, Card, CardContent, Typography, IconButton, Chip,
  Avatar, List, ListItem, ListItemText, Button, Skeleton,
  Divider, LinearProgress, Tooltip, useTheme,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  SmartToy as BotIcon,
  Chat as ChatIcon,
  CheckCircle as TaskIcon,
  AccountTree as InstanceIcon,
  Notifications as UnreadIcon,
  ArrowForward as ArrowIcon,
  People as AgentIcon,
  BarChart as ChartIcon,
} from '@mui/icons-material';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { dashboardAPI } from '../../api/dashboard.service';
import { useAuth } from '../../hooks/useAuth';

// ─── Color palette matching old bundle ───────────────────────────────────────
const COLORS = {
  teal:   '#00bfa5',
  blue:   '#1e88e5',
  orange: '#fb8c00',
  purple: '#8e24aa',
  green:  '#43a047',
  red:    '#e53935',
};

// ─── Single stat card ─────────────────────────────────────────────────────────
interface StatCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  color: string;
  sub?: string;
  loading?: boolean;
}

const StatCard = ({ title, value, icon, color, sub, loading }: StatCardProps) => (
  <Card
    elevation={0}
    sx={{
      borderRadius: 3,
      border: '1px solid',
      borderColor: 'divider',
      bgcolor: 'background.paper',
      '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.08)', borderColor: color },
      transition: 'all 0.2s',
    }}
  >
    <CardContent sx={{ p: 2.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box
          sx={{
            width: 44, height: 44, borderRadius: 2.5,
            bgcolor: `${color}1a`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color,
          }}
        >
          {icon}
        </Box>
        <Typography variant="caption" color="text.disabled" fontWeight={600}
          sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {sub}
        </Typography>
      </Box>
      {loading ? (
        <>
          <Skeleton variant="text" width={60} height={36} />
          <Skeleton variant="text" width={100} height={20} sx={{ mt: 0.5 }} />
        </>
      ) : (
        <>
          <Typography variant="h4" fontWeight={800} sx={{ color, lineHeight: 1.1, mb: 0.25 }}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </Typography>
          <Typography variant="body2" color="text.secondary" fontWeight={500}>
            {title}
          </Typography>
        </>
      )}
    </CardContent>
  </Card>
);

// ─── Section header ───────────────────────────────────────────────────────────
const SectionHeader = ({ title, icon }: { title: string; icon: React.ReactNode }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
    <Box sx={{ color: COLORS.teal, display: 'flex' }}>{icon}</Box>
    <Typography variant="subtitle1" fontWeight={700}>{title}</Typography>
  </Box>
);

// ─── Main component ───────────────────────────────────────────────────────────
const UserDashboard = () => {
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['userDashboard', range],
    queryFn: () => dashboardAPI.getUserDashboard(range),
    staleTime: 30_000,
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const dash = data?.data?.data;
  const stats = dash?.stats || {};
  const perf: { date: string; incoming: number; outgoing: number }[] = dash?.performanceData || [];
  const chatbots: { title: string; flow_id: string }[] = dash?.activeChatbots || [];
  const unread: { origin: string; count: number }[] = dash?.unreadSummary || [];

  const originIcon = (o: string) => {
    switch (o?.toUpperCase()) {
      case 'META': return '📘';
      case 'QR': return '📱';
      case 'INSTAGRAM': return '📷';
      case 'TELEGRAM': return '✈️';
      default: return '💬';
    }
  };

  const chartData = perf.map(p => ({
    date: new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    'Incoming': p.incoming,
    'Outgoing': p.outgoing,
  }));

  return (
    <Box>
      {/* ── Welcome banner ── */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'divider',
          background: isDark
            ? 'linear-gradient(135deg, #14342e 0%, #0f2622 100%)'
            : 'linear-gradient(135deg, #e6f7f5 0%, #f0fdf9 100%)',
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 0.25 }}>
                👋 Welcome back, {dash?.user?.name?.split(' ')[0] || user?.name?.split(' ')[0] || 'User'}!
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {dash?.lastUpdated
                  ? `Last updated: ${new Date(dash.lastUpdated).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
                  : 'Your dashboard overview'}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {/* Range pills */}
              <Box sx={{ display: 'flex', border: '1px solid', borderColor: 'divider', borderRadius: 2, overflow: 'hidden' }}>
                {(['7d', '30d'] as const).map(r => (
                  <Box
                    key={r}
                    onClick={() => setRange(r)}
                    sx={{
                      px: 2, py: 0.75, cursor: 'pointer',
                      bgcolor: range === r ? COLORS.teal : 'transparent',
                      color: range === r ? '#fff' : 'text.secondary',
                      fontWeight: range === r ? 700 : 500,
                      fontSize: 13,
                      transition: 'all 0.15s',
                      '&:hover': { bgcolor: range === r ? COLORS.teal : 'action.hover' },
                    }}
                  >
                    {r === '7d' ? '7 Days' : '30 Days'}
                  </Box>
                ))}
              </Box>

              <Tooltip title="Refresh">
                <IconButton
                  onClick={handleRefresh}
                  disabled={refreshing}
                  size="small"
                  sx={{ color: COLORS.teal, '&:hover': { bgcolor: 'action.hover' } }}
                >
                  <RefreshIcon sx={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* ── Stat cards ── */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
          gap: 2, mb: 3,
        }}
      >
        <StatCard
          title="AI Agents" value={stats.agents ?? 0}
          icon={<AgentIcon />} color={COLORS.teal} sub="total"
          loading={isLoading}
        />
        <StatCard
          title="Active Chats" value={stats.activeChats ?? 0}
          icon={<ChatIcon />} color={COLORS.blue} sub="unread"
          loading={isLoading}
        />
        <StatCard
          title="Completed Tasks" value={stats.completedTasks ?? 0}
          icon={<TaskIcon />} color={COLORS.green} sub="done"
          loading={isLoading}
        />
        <StatCard
          title="Active Instances" value={stats.activeInstances ?? 0}
          icon={<InstanceIcon />} color={COLORS.orange} sub="online"
          loading={isLoading}
        />
      </Box>

      {/* ── Main grid: chart + two side panels ── */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr 320px' }, gap: 2 }}>

        {/* Message Activity Chart */}
        <Card elevation={0}
          sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', gridColumn: { xs: '1', lg: '1 / 3' } }}>
          <CardContent sx={{ p: 2.5 }}>
            <SectionHeader title="Message Activity" icon={<ChartIcon fontSize="small" />} />
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2, mt: -1.5 }}>
              Track your messaging performance
            </Typography>

            {isLoading ? (
              <Skeleton variant="rectangular" height={220} sx={{ borderRadius: 2 }} />
            ) : chartData.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 6, color: 'text.disabled' }}>
                <ChartIcon sx={{ fontSize: 40, mb: 1, opacity: 0.4 }} />
                <Typography variant="body2">No data available</Typography>
                <Typography variant="caption">Start conversations to see activity</Typography>
              </Box>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorIn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS.teal} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={COLORS.teal} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorOut" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS.blue} stopOpacity={0.2} />
                      <stop offset="95%" stopColor={COLORS.blue} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#2a2f36' : '#f3f4f6'} vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                  <RechartsTooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: `1px solid ${isDark ? '#2a2f36' : '#e5e7eb'}`,
                      fontSize: 12,
                      backgroundColor: isDark ? '#1a1d21' : '#fff',
                      color: isDark ? '#e4e6eb' : '#111',
                    }}
                    cursor={{ stroke: isDark ? '#2a2f36' : '#e5e7eb' }}
                  />
                  <Legend iconType="circle" iconSize={8}
                    formatter={(v) => <span style={{ fontSize: 12, color: isDark ? '#9ca3af' : '#6b7280' }}>{v}</span>} />
                  <Area type="monotone" dataKey="Incoming" stroke={COLORS.teal}
                    strokeWidth={2} fill="url(#colorIn)" dot={false} activeDot={{ r: 4 }} />
                  <Area type="monotone" dataKey="Outgoing" stroke={COLORS.blue}
                    strokeWidth={2} fill="url(#colorOut)" dot={false} activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Right column: Unread + Chatbots */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>

          {/* Unread Messages */}
          <Card elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', flex: 1 }}>
            <CardContent sx={{ p: 2.5 }}>
              <SectionHeader title="Unread Messages" icon={<UnreadIcon fontSize="small" />} />
              {isLoading ? (
                [...Array(3)].map((_, i) => (
                  <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                    <Skeleton variant="circular" width={36} height={36} />
                    <Box sx={{ flex: 1 }}>
                      <Skeleton variant="text" width="60%" height={18} />
                      <Skeleton variant="text" width="40%" height={14} />
                    </Box>
                    <Skeleton variant="circular" width={24} height={24} />
                  </Box>
                ))
              ) : unread.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 3, bgcolor: 'action.hover', borderRadius: 2 }}>
                  <TaskIcon sx={{ fontSize: 32, color: COLORS.green, mb: 0.5 }} />
                  <Typography variant="body2" fontWeight={600} color="text.secondary">All caught up!</Typography>
                  <Typography variant="caption" color="text.disabled">No unread messages</Typography>
                </Box>
              ) : (
                <List disablePadding>
                  {unread.map((u, i) => (
                    <ListItem key={i} disablePadding
                      sx={{ mb: 1, px: 1.25, py: 1, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                      <Avatar sx={{ width: 34, height: 34, bgcolor: isDark ? '#14342e' : '#e0f2f1', fontSize: 18, mr: 1.5 }}>
                        {originIcon(u.origin)}
                      </Avatar>
                      <ListItemText
                        primary={<Typography variant="body2" fontWeight={600} sx={{ textTransform: 'capitalize' }}>{u.origin || 'Unknown'}</Typography>}
                        secondary={<Typography variant="caption" color="text.secondary">{u.count} unread</Typography>}
                      />
                      <Chip label={u.count} size="small"
                        sx={{ bgcolor: COLORS.teal, color: '#fff', fontWeight: 700, height: 20, fontSize: 11 }} />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>

          {/* Active Chatbots */}
          <Card elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', flex: 1 }}>
            <CardContent sx={{ p: 2.5 }}>
              <SectionHeader title="Active Chatbots" icon={<BotIcon fontSize="small" />} />
              {isLoading ? (
                [...Array(2)].map((_, i) => (
                  <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                    <Skeleton variant="circular" width={36} height={36} />
                    <Box sx={{ flex: 1 }}>
                      <Skeleton variant="text" width="70%" height={18} />
                      <Skeleton variant="text" width="50%" height={14} />
                    </Box>
                  </Box>
                ))
              ) : chatbots.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 3, bgcolor: 'action.hover', borderRadius: 2 }}>
                  <BotIcon sx={{ fontSize: 32, color: 'text.disabled', mb: 0.5 }} />
                  <Typography variant="body2" fontWeight={600} color="text.secondary">No active chatbots</Typography>
                  <Button variant="outlined" size="small" startIcon={<ArrowIcon />}
                    onClick={() => navigate('/user/automation-flows')}
                    sx={{ mt: 1.5, borderRadius: 2, textTransform: 'none', borderColor: COLORS.teal, color: COLORS.teal,
                      '&:hover': { bgcolor: 'action.hover', borderColor: COLORS.teal } }}>
                    Create Chatbot
                  </Button>
                </Box>
              ) : (
                <List disablePadding>
                  {chatbots.map((bot, i) => (
                    <ListItem key={i} disablePadding
                      sx={{ mb: 1, px: 1.25, py: 1, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                      <Avatar sx={{ width: 34, height: 34, bgcolor: isDark ? '#14342e' : '#e8f5e9', mr: 1.5 }}>
                        <BotIcon sx={{ fontSize: 18, color: COLORS.green }} />
                      </Avatar>
                      <ListItemText
                        primary={<Typography variant="body2" fontWeight={600} noWrap>{bot.title}</Typography>}
                        secondary={<Typography variant="caption" color="text.secondary">
                          {bot.flow_id?.slice(0, 10)}…
                        </Typography>}
                      />
                      <Chip label="Active" size="small" color="success"
                        sx={{ height: 20, fontSize: 11, fontWeight: 700 }} />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Box>
      </Box>

      {/* ── Quick links row ── */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: 2, mt: 2 }}>
        {[
          { label: 'Inbox', sub: 'View conversations', path: '/user/inbox', color: COLORS.teal, icon: <ChatIcon /> },
          { label: 'Chatbot', sub: 'Manage bots', path: '/user/chatbot', color: COLORS.blue, icon: <BotIcon /> },
          { label: 'Broadcast', sub: 'Send campaigns', path: '/user/broadcast/dashboard', color: COLORS.orange, icon: <ChartIcon /> },
          { label: 'Phonebook', sub: 'Manage contacts', path: '/user/phonebook', color: COLORS.purple, icon: <AgentIcon /> },
        ].map(item => (
          <Card key={item.label} elevation={0} onClick={() => navigate(item.path)}
            sx={{
              borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', cursor: 'pointer', p: 0,
              '&:hover': { borderColor: item.color, boxShadow: '0 4px 12px rgba(0,0,0,0.06)', transform: 'translateY(-2px)' },
              transition: 'all 0.2s',
            }}>
            <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 38, height: 38, borderRadius: 2, bgcolor: `${item.color}1a`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: item.color, flexShrink: 0 }}>
                {item.icon}
              </Box>
              <Box>
                <Typography variant="body2" fontWeight={700}>{item.label}</Typography>
                <Typography variant="caption" color="text.secondary">{item.sub}</Typography>
              </Box>
            </CardContent>
          </Card>
        ))}
      </Box>
    </Box>
  );
};

export default UserDashboard;
