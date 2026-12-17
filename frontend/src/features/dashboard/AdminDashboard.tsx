import { useState, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  IconButton,
  Button,
  Skeleton,
  Alert,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Chip,
  useTheme,
  alpha,
  Paper,
  Grid,
  Stack,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  SmartToy as BotIcon,
  Chat as ChatIcon,
  CheckCircle as TaskIcon,
  Phone as PhoneIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  TrendingUp as TrendIcon,
  People as PeopleIcon,
  AttachMoney as MoneyIcon,
  Work as WorkIcon,
  ShoppingCart as OrderIcon,
  ContactMail as ContactIcon,
  AccountTree as FlowIcon,
  Speed as ServerIcon,
  Memory as MemoryIcon,
  Storage as DiskIcon,
  Wifi as SessionIcon,
  ArrowUpward as ArrowUpIcon,
  ArrowDownward as ArrowDownIcon,
  Remove as MinusIcon,
  NavigateNext as NextIcon,
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import StatSparkline from '../../components/dashboard/Sparkline';
import HorizontalBarChart from '../../components/dashboard/HorizontalBarChart';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { dashboardAPI } from '../../api/dashboard.service';
import { StatCardData } from '../../types/dashboard.types';

const StatCard = ({ title, value, icon, color, sparkData, sub, trend }: StatCardData & { trend?: string }) => {
  const theme = useTheme();

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 3,
        border: `1px solid ${alpha(color, 0.15)}`,
        background: theme.palette.background.paper,
        transition: 'all 0.3s ease',
        height: '100%',
        '&:hover': {
          transform: 'translateY(-3px)',
          boxShadow: `0 8px 24px ${alpha(color, 0.15)}`,
          borderColor: alpha(color, 0.4),
        },
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary" fontWeight={500} sx={{ mb: 0.5, fontSize: '0.8rem' }}>
              {title}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="h3" fontWeight={800} sx={{ color, lineHeight: 1, fontSize: '1.75rem' }}>
                {Number(value).toLocaleString()}
              </Typography>
              {trend && (
                <Chip
                  icon={trend.startsWith('+') ? <ArrowUpIcon sx={{ fontSize: 12 }} /> : trend.startsWith('-') ? <ArrowDownIcon sx={{ fontSize: 12 }} /> : <MinusIcon sx={{ fontSize: 12 }} />}
                  label={trend}
                  size="small"
                  sx={{
                    height: 22,
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    bgcolor: trend.startsWith('+')
                      ? alpha(theme.palette.success.main, 0.12)
                      : trend.startsWith('-')
                        ? alpha(theme.palette.error.main, 0.12)
                        : alpha(theme.palette.text.primary, 0.08),
                    color: trend.startsWith('+')
                      ? theme.palette.success.main
                      : trend.startsWith('-')
                        ? theme.palette.error.main
                        : theme.palette.text.secondary,
                    border: `1px solid ${trend.startsWith('+')
                      ? alpha(theme.palette.success.main, 0.3)
                      : trend.startsWith('-')
                        ? alpha(theme.palette.error.main, 0.3)
                        : theme.palette.divider}`,
                  }}
                />
              )}
            </Box>
            {sub && (
              <Typography variant="caption" color="text.disabled" sx={{ mt: 0.5, display: 'block', fontSize: '0.75rem' }}>
                {sub}
              </Typography>
            )}
          </Box>
          <Avatar
            sx={{
              bgcolor: alpha(color, 0.12),
              color,
              width: 48,
              height: 48,
              flexShrink: 0,
            }}
          >
            {icon}
          </Avatar>
        </Box>
        <Box sx={{ mt: 1.5, height: 48 }}>
          <StatSparkline data={sparkData} color={color} height={48} />
        </Box>
      </CardContent>
    </Card>
  );
};

const AdminDashboard = () => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const navigate = useNavigate();
  const theme = useTheme();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['adminDashboard'],
    queryFn: () => dashboardAPI.getAdminDashboard(),
    staleTime: 30 * 1000,
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setIsRefreshing(false);
  };

  const dashboardData = data?.data?.data;

  const stats: StatCardData[] = useMemo(() => {
    if (!dashboardData) return [];

    return [
      {
        title: 'Total Users',
        value: dashboardData.userLength || 0,
        icon: <PeopleIcon fontSize="small" />,
        color: theme.palette.primary.main,
        sparkData: [12, 18, 15, 22, 28, 35, dashboardData.userLength || 0],
        sub: 'registered users',
        trend: `+${((dashboardData.userLength || 0) / Math.max((dashboardData.userLength || 1), 1) * 100).toFixed(0)}%`,
      },
      {
        title: 'Active Chats',
        value: dashboardData.chatLength || 0,
        icon: <ChatIcon fontSize="small" />,
        color: theme.palette.success.main,
        sparkData: [8, 12, 10, 15, 18, 14, dashboardData.chatLength || 0],
        sub: 'open conversations',
        trend: '+12%',
      },
      {
        title: 'Total Orders',
        value: dashboardData.orderLength || 0,
        icon: <OrderIcon fontSize="small" />,
        color: theme.palette.warning.main,
        sparkData: [5, 8, 12, 10, 15, 18, dashboardData.orderLength || 0],
        sub: 'all time',
        trend: '+24%',
      },
      {
        title: 'WA Accounts',
        value: dashboardData.activeInstances || 0,
        icon: <PhoneIcon fontSize="small" />,
        color: theme.palette.info.main,
        sparkData: [2, 4, 3, 5, 4, 6, dashboardData.activeInstances || 0],
        sub: 'connected numbers',
        trend: dashboardData.activeInstances > 0 ? '+1' : '0',
      },
    ];
  }, [dashboardData, theme]);

  const secondaryStats: StatCardData[] = useMemo(() => {
    if (!dashboardData) return [];

    return [
      {
        title: 'Chatbots',
        value: dashboardData.flowsLength || 0,
        icon: <BotIcon fontSize="small" />,
        color: '#9c27b0',
        sparkData: [1, 2, 3, 2, 4, 3, dashboardData.flowsLength || 0],
        sub: 'active flows',
      },
      {
        title: 'Contacts',
        value: dashboardData.contactLength || 0,
        icon: <ContactIcon fontSize="small" />,
        color: '#009688',
        sparkData: [10, 20, 15, 30, 25, 40, dashboardData.contactLength || 0],
        sub: 'total contacts',
      },
      {
        title: 'AI Agents',
        value: dashboardData.agentLength || 0,
        icon: <TaskIcon fontSize="small" />,
        color: theme.palette.secondary.main,
        sparkData: [2, 4, 3, 5, 4, 6, dashboardData.agentLength || 0],
        sub: 'active agents',
      },
      {
        title: 'Tasks Done',
        value: dashboardData.agentPerformance?.reduce((acc, agent) => acc + (agent.data?.[1] || 0), 0) || 0,
        icon: <CheckCircleIcon fontSize="small" />,
        color: '#10b981',
        sparkData: [3, 5, 4, 6, 5, 7, 8],
        sub: 'resolved',
      },
    ];
  }, [dashboardData, theme]);

  const recentUsers = dashboardData?.recentUsers || [];
  const recentTransactions = dashboardData?.recentTransactions || [];
  const systemMetrics = dashboardData?.systemMetrics;

  const paidData = useMemo(() => {
    if (!dashboardData?.paid) return [];
    return dashboardData.paid.map((value, index) => ({
      month: new Date(0, index).toLocaleString('en-US', { month: 'short' }),
      paid: value,
    }));
  }, [dashboardData?.paid]);

  const unpaidData = useMemo(() => {
    if (!dashboardData?.unpaid) return [];
    return dashboardData.unpaid.map((value, index) => ({
      month: new Date(0, index).toLocaleString('en-US', { month: 'short' }),
      unpaid: value,
    }));
  }, [dashboardData?.unpaid]);

  const messageTypesData = useMemo(() => {
    if (!dashboardData?.messageTypes) return [];
    const labels = ['Text', 'Image', 'Video', 'Document', 'Location', 'Contact', 'Other'];
    const total = dashboardData.messageTypes.reduce((a, b) => a + b, 0);
    return dashboardData.messageTypes.map((value, index) => ({
      label: labels[index] || `Type ${index}`,
      value,
      max: total,
      color: [theme.palette.primary.main, theme.palette.success.main, theme.palette.warning.main, theme.palette.info.main, theme.palette.secondary.main, '#9c27b0', '#d32f2f'][index % 7],
    }));
  }, [dashboardData?.messageTypes, theme]);

  const agentPerformanceData = useMemo(() => {
    if (!dashboardData?.agentPerformance) return [];
    const maxCompletion = Math.max(
      ...dashboardData.agentPerformance.map((a) => a.data?.[1] || 0),
      1
    );
    return dashboardData.agentPerformance.map((agent, index) => ({
      label: agent.name || 'Unknown',
      value: agent.data?.[1] || 0,
      max: maxCompletion,
      color: [theme.palette.primary.main, theme.palette.success.main, theme.palette.warning.main, theme.palette.info.main][index % 4],
    }));
  }, [dashboardData?.agentPerformance, theme]);

  const messagesByMonthData = useMemo(() => {
    if (!dashboardData?.messagesByMonth) return [];
    return dashboardData.messagesByMonth.map((value, index) => ({
      month: new Date(0, index).toLocaleString('en-US', { month: 'short' }),
      messages: value,
    }));
  }, [dashboardData?.messagesByMonth]);

  const chatsByMonthData = useMemo(() => {
    if (!dashboardData?.chatsByMonth) return [];
    return dashboardData.chatsByMonth.map((value, index) => ({
      month: new Date(0, index).toLocaleString('en-US', { month: 'short' }),
      chats: value,
    }));
  }, [dashboardData?.chatsByMonth]);

  const getSystemMetricColor = (value: number) => {
    if (value > 90) return theme.palette.error.main;
    if (value > 70) return theme.palette.warning.main;
    return theme.palette.success.main;
  };

  if (error) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={handleRefresh}>
            Retry
          </Button>
        }
        sx={{ borderRadius: 3 }}
      >
        Failed to load dashboard
      </Alert>
    );
  }

  return (
    <Box width="100%">
      {/* Header */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 3,
          border: `1px solid ${theme.palette.divider}`,
          background: `linear-gradient(135deg, ${theme.palette.primary.main}08 0%, ${theme.palette.primary.main}02 100%)`,
          mb: 3,
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h5" fontWeight={800} sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' }, mb: 0.5 }}>
                Admin Dashboard
              </Typography>
              <Typography variant="body2" color="text.secondary" fontWeight={400}>
                Platform overview, analytics, and system health
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                size="small"
                startIcon={<RefreshIcon sx={{ fontSize: 16 }} />}
                onClick={handleRefresh}
                disabled={isRefreshing}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  borderColor: theme.palette.divider,
                  color: 'text.secondary',
                  '&:hover': {
                    borderColor: theme.palette.primary.main,
                    bgcolor: alpha(theme.palette.primary.main, 0.05),
                  },
                }}
              >
                Refresh
              </Button>
              <Button
                variant="contained"
                size="small"
                onClick={() => navigate('/admin/users')}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  bgcolor: theme.palette.primary.main,
                  '&:hover': { bgcolor: theme.palette.primary.dark },
                }}
              >
                View Users
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Primary Stats */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
          gap: 2.5,
          mb: 3,
        }}
      >
        {isLoading
          ? [...Array(4)].map((_, i) => (
              <Card key={i} elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Skeleton variant="text" width={120} height={24} />
                  <Skeleton variant="text" width={80} height={48} sx={{ mt: 1 }} />
                  <Skeleton variant="rectangular" height={48} sx={{ mt: 1.5, borderRadius: 1 }} />
                </CardContent>
              </Card>
            ))
          : stats.map((stat, index) => <StatCard key={index} {...stat} />)}
      </Box>

      {/* Secondary Stats */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
          gap: 2.5,
          mb: 3,
        }}
      >
        {isLoading
          ? [...Array(4)].map((_, i) => (
              <Card key={i} elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Skeleton variant="text" width={120} height={24} />
                  <Skeleton variant="text" width={80} height={48} sx={{ mt: 1 }} />
                  <Skeleton variant="rectangular" height={48} sx={{ mt: 1.5, borderRadius: 1 }} />
                </CardContent>
              </Card>
            ))
          : secondaryStats.map((stat, index) => <StatCard key={`sec-${index}`} {...stat} />)}
      </Box>

      {/* Main Charts Grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
          gap: 3,
          mb: 3,
        }}
      >
        {/* User Growth */}
        <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <PeopleIcon sx={{ fontSize: '1.1rem', color: theme.palette.primary.main }} />
                  <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1rem' }}>
                    User Growth
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  Paid vs Free monthly signups
                </Typography>
              </Box>
              <Chip label="12 months" size="small" sx={{ height: 24, fontSize: '0.75rem', bgcolor: 'action.hover', color: 'text.secondary' }} />
            </Box>
            {(paidData.length > 0 || unpaidData.length > 0) ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={paidData.map((p, i) => ({ ...p, unpaid: unpaidData[i]?.unpaid || 0 }))}>
                  <defs>
                    <linearGradient id="colorPaid" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={theme.palette.primary.main} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={theme.palette.primary.main} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorUnpaid" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={theme.palette.warning.main} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={theme.palette.warning.main} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                  <XAxis dataKey="month" stroke={theme.palette.text.secondary} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={theme.palette.text.secondary} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme.palette.background.paper,
                      border: `1px solid ${theme.palette.divider}`,
                      borderRadius: 8,
                      fontSize: '0.85rem',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '0.85rem' }} />
                  <Area type="monotone" dataKey="paid" stroke={theme.palette.primary.main} fillOpacity={1} fill="url(#colorPaid)" name="Paid" strokeWidth={2} />
                  <Area type="monotone" dataKey="unpaid" stroke={theme.palette.warning.main} fillOpacity={1} fill="url(#colorUnpaid)" name="Free" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ textAlign: 'center', py: 6, bgcolor: alpha(theme.palette.background.default, 0.5), borderRadius: 3 }}>
                <PeopleIcon sx={{ fontSize: 44, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" color="text.secondary" fontWeight={500}>
                  No data yet
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>

        {/* Revenue / Orders */}
        <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <TrendIcon sx={{ fontSize: '1.1rem', color: theme.palette.success.main }} />
                  <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1rem' }}>
                    Orders & Revenue
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  Monthly order volume
                </Typography>
              </Box>
              <Chip label="12 months" size="small" sx={{ height: 24, fontSize: '0.75rem', bgcolor: 'action.hover', color: 'text.secondary' }} />
            </Box>
            {dashboardData?.orders && dashboardData.orders.some((o) => o > 0) ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={dashboardData.orders.map((value, index) => ({ month: new Date(0, index).toLocaleString('en-US', { month: 'short' }), orders: value }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                  <XAxis dataKey="month" stroke={theme.palette.text.secondary} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={theme.palette.text.secondary} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme.palette.background.paper,
                      border: `1px solid ${theme.palette.divider}`,
                      borderRadius: 8,
                      fontSize: '0.85rem',
                    }}
                  />
                  <Bar dataKey="orders" radius={[4, 4, 0, 0]} barSize={28}>
                    {dashboardData.orders.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={theme.palette.primary.main} fillOpacity={0.8 + (index % 3) * 0.05} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ textAlign: 'center', py: 6, bgcolor: alpha(theme.palette.background.default, 0.5), borderRadius: 3 }}>
                <OrderIcon sx={{ fontSize: 44, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" color="text.secondary" fontWeight={500}>
                  No orders yet
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      </Box>

      {/* Secondary Charts */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
          gap: 3,
          mb: 3,
        }}
      >
        {/* Message Activity */}
        <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <ChatIcon sx={{ fontSize: '1.1rem', color: theme.palette.warning.main }} />
                  <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1rem' }}>
                    Message Activity
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  Monthly message volume
                </Typography>
              </Box>
            </Box>
            {messagesByMonthData.length > 0 && messagesByMonthData.some((m) => m.messages > 0) ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={messagesByMonthData}>
                  <defs>
                    <linearGradient id="colorMessages" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={theme.palette.warning.main} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={theme.palette.warning.main} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                  <XAxis dataKey="month" stroke={theme.palette.text.secondary} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={theme.palette.text.secondary} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme.palette.background.paper,
                      border: `1px solid ${theme.palette.divider}`,
                      borderRadius: 8,
                      fontSize: '0.85rem',
                    }}
                  />
                  <Area type="monotone" dataKey="messages" stroke={theme.palette.warning.main} fillOpacity={1} fill="url(#colorMessages)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ textAlign: 'center', py: 5, bgcolor: alpha(theme.palette.background.default, 0.5), borderRadius: 3 }}>
                <ChatIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  No activity yet
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>

        {/* Chat Volume */}
        <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <ChatIcon sx={{ fontSize: '1.1rem', color: theme.palette.info.main }} />
                  <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1rem' }}>
                    Chat Volume
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  Monthly chat conversations
                </Typography>
              </Box>
            </Box>
            {chatsByMonthData.length > 0 && chatsByMonthData.some((m) => m.chats > 0) ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chatsByMonthData}>
                  <defs>
                    <linearGradient id="colorChats" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={theme.palette.info.main} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={theme.palette.info.main} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                  <XAxis dataKey="month" stroke={theme.palette.text.secondary} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={theme.palette.text.secondary} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme.palette.background.paper,
                      border: `1px solid ${theme.palette.divider}`,
                      borderRadius: 8,
                      fontSize: '0.85rem',
                    }}
                  />
                  <Area type="monotone" dataKey="chats" stroke={theme.palette.info.main} fillOpacity={1} fill="url(#colorChats)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ textAlign: 'center', py: 5, bgcolor: alpha(theme.palette.background.default, 0.5), borderRadius: 3 }}>
                <ChatIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  No chat data yet
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      </Box>

      {/* Bottom Section: Message Types, Agent Performance, System Health */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' },
          gap: 3,
          mb: 3,
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Message Types + Agent Performance Row */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 3,
            }}
          >
            {/* Message Types */}
            <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
              <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <ChatIcon sx={{ fontSize: '1.1rem', color: theme.palette.info.main }} />
                  <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1rem' }}>
                    Message Types
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
                  Distribution by type
                </Typography>
                {messageTypesData.length > 0 && messageTypesData.some((m) => m.value > 0) ? (
                  <HorizontalBarChart data={messageTypesData} height={200} />
                ) : (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Typography variant="caption" color="text.disabled">
                      No data yet
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>

            {/* Agent Performance */}
            <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
              <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <TrendIcon sx={{ fontSize: '1.1rem', color: theme.palette.secondary.main }} />
                  <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1rem' }}>
                    Agent Performance
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
                  Tasks completed by agent
                </Typography>
                {agentPerformanceData.length > 0 ? (
                  <HorizontalBarChart data={agentPerformanceData} height={200} />
                ) : (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Typography variant="caption" color="text.disabled">
                      No agent data
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Box>

          {/* System Health */}
          {systemMetrics && (
            <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
              <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <ServerIcon sx={{ fontSize: '1.1rem', color: theme.palette.primary.main }} />
                  <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1rem' }}>
                    System Health
                  </Typography>
                  <Chip label="Live" size="small" sx={{ height: 20, fontSize: '0.7rem', bgcolor: alpha(theme.palette.success.main, 0.12), color: theme.palette.success.main, fontWeight: 700, border: `1px solid ${alpha(theme.palette.success.main, 0.3)}` }} />
                </Box>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
                    gap: 2,
                  }}
                >
                  {[
                    { label: 'Server Load', value: systemMetrics.serverLoad, unit: '%', icon: <ServerIcon sx={{ fontSize: 18 }} />, color: theme.palette.primary.main },
                    { label: 'Memory Usage', value: systemMetrics.memoryUsage, unit: '%', icon: <MemoryIcon sx={{ fontSize: 18 }} />, color: theme.palette.warning.main },
                    { label: 'Disk Space', value: systemMetrics.diskSpace, unit: '%', icon: <DiskIcon sx={{ fontSize: 18 }} />, color: theme.palette.info.main },
                    { label: 'Active Sessions', value: systemMetrics.activeSessions, unit: '', icon: <SessionIcon sx={{ fontSize: 18 }} />, color: theme.palette.success.main },
                  ].map((metric, idx) => (
                    <Paper
                      key={idx}
                      elevation={0}
                      sx={{
                        p: 2,
                        borderRadius: 2,
                        border: '1px solid',
                        borderColor: 'divider',
                        textAlign: 'center',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 1, color: metric.color }}>
                        {metric.icon}
                      </Box>
                      <Typography variant="h4" fontWeight={800} sx={{ fontSize: '1.5rem', color: getSystemMetricColor(metric.value), mb: 0.5 }}>
                        {metric.value}{metric.unit}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" fontWeight={500}>
                        {metric.label}
                      </Typography>
                      <Box sx={{ mt: 1.5, height: 6, bgcolor: 'action.hover', borderRadius: 3, overflow: 'hidden' }}>
                        <Box
                          sx={{
                            height: '100%',
                            width: `${Math.min(metric.value, 100)}%`,
                            bgcolor: getSystemMetricColor(metric.value),
                            borderRadius: 3,
                            transition: 'width 0.5s ease',
                          }}
                        />
                      </Box>
                    </Paper>
                  ))}
                </Box>
              </CardContent>
            </Card>
          )}
        </Box>

        {/* Right Column: Recent Users & Transactions */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Recent Users */}
          <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}`, flex: 1 }}>
            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PeopleIcon sx={{ fontSize: '1.1rem', color: theme.palette.primary.main }} />
                  <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1rem' }}>
                    Recent Users
                  </Typography>
                </Box>
                <Button
                  size="small"
                  endIcon={<NextIcon sx={{ fontSize: 14 }} />}
                  onClick={() => navigate('/admin/users')}
                  sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8rem', color: theme.palette.primary.main }}
                >
                  View All
                </Button>
              </Box>

              {recentUsers.length > 0 ? (
                <List sx={{ p: 0 }} disablePadding>
                  {recentUsers.slice(0, 6).map((user, index) => (
                    <ListItem
                      key={index}
                      sx={{
                        px: 1,
                        py: 1.25,
                        borderRadius: 2,
                        transition: 'all 0.15s ease',
                        '&:hover': {
                          bgcolor: alpha(theme.palette.primary.main, 0.05),
                        },
                      }}
                    >
                      <ListItemAvatar>
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            bgcolor: alpha(theme.palette.primary.main, 0.12),
                            color: theme.palette.primary.main,
                            fontSize: '0.85rem',
                            fontWeight: 700,
                          }}
                        >
                          {user.name?.charAt(0)?.toUpperCase() || 'U'}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Typography variant="body2" fontWeight={600} noWrap sx={{ fontSize: '0.85rem' }}>
                            {user.name}
                          </Typography>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ fontSize: '0.75rem' }}>
                            {user.email}
                          </Typography>
                        }
                      />
                      <Chip
                        label={user.plan}
                        size="small"
                        variant="outlined"
                        sx={{ fontSize: '0.7rem', height: 22, borderColor: theme.palette.divider }}
                      />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <PeopleIcon sx={{ fontSize: 36, color: 'text.disabled', mb: 1 }} />
                  <Typography variant="caption" color="text.disabled">
                    No recent users
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Recent Transactions */}
          <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}`, flex: 1 }}>
            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <MoneyIcon sx={{ fontSize: '1.1rem', color: theme.palette.success.main }} />
                  <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1rem' }}>
                    Recent Transactions
                  </Typography>
                </Box>
                <Button
                  size="small"
                  endIcon={<NextIcon sx={{ fontSize: 14 }} />}
                  onClick={() => navigate('/admin/orders')}
                  sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8rem', color: theme.palette.primary.main }}
                >
                  View All
                </Button>
              </Box>

              {recentTransactions.length > 0 ? (
                <List sx={{ p: 0 }} disablePadding>
                  {recentTransactions.slice(0, 6).map((tx, index) => (
                    <ListItem
                      key={index}
                      sx={{
                        px: 1,
                        py: 1.25,
                        borderRadius: 2,
                        transition: 'all 0.15s ease',
                        '&:hover': {
                          bgcolor: alpha(theme.palette.primary.main, 0.05),
                        },
                      }}
                    >
                      <ListItemAvatar>
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            bgcolor: alpha(theme.palette.success.main, 0.12),
                            color: theme.palette.success.main,
                            fontSize: '0.85rem',
                            fontWeight: 700,
                          }}
                        >
                          {tx.user?.charAt(0)?.toUpperCase() || 'U'}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Typography variant="body2" fontWeight={600} noWrap sx={{ fontSize: '0.85rem' }}>
                            {tx.user}
                          </Typography>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ fontSize: '0.75rem' }}>
                            {tx.plan} · {tx.date}
                          </Typography>
                        }
                      />
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="body2" fontWeight={700} color="success.main" sx={{ fontSize: '0.85rem' }}>
                          {tx.amount}
                        </Typography>
                        <Chip
                          label={tx.status}
                          size="small"
                          color="success"
                          sx={{ fontSize: '0.65rem', height: 18, '& .MuiChip-label': { px: 0.5 } }}
                        />
                      </Box>
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <MoneyIcon sx={{ fontSize: 36, color: 'text.disabled', mb: 1 }} />
                  <Typography variant="caption" color="text.disabled">
                    No transactions yet
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Box>
      </Box>
    </Box>
  );
};

export default AdminDashboard;
