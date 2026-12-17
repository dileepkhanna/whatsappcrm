import { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Tabs,
  Tab,
  Card,
  CardContent,
  Grid,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Alert,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Pagination,
  useTheme,
} from '@mui/material';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as ReTooltip, Legend, CartesianGrid } from 'recharts';
import {
  Campaign as CampaignIcon,
  CheckCircle as CheckIcon,
  Email as EmailIcon,
  Visibility as VisibilityIcon,
  Error as ErrorIcon,
  ArrowForward as ArrowForwardIcon,
  Send as SendIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';

interface Campaign {
  campaign_id: string;
  title: string;
  status: string;
  sent_count: number;
  delivered_count: number;
  read_count: number;
  failed_count: number;
  total_contacts: number;
  createdAt: string;
  template_name: string;
  phonebook_name: string;
}

const CampaignDashboard = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [activeTab, setActiveTab] = useState(0);

  // "All Campaigns" tab: search + status filter + pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Fetch dashboard stats
  const { data: dashboardData, isLoading: dashboardLoading, error: dashboardError } = useQuery({
    queryKey: ['campaign-dashboard'],
    queryFn: async () => {
      const response = await client.get('/api/broadcast/dashboard');
      console.log('Dashboard API Response:', response.data);
      return response;
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch full campaign list for the "All Campaigns" tab
  const {
    data: allCampaignsData,
    isLoading: allCampaignsLoading,
    error: allCampaignsError,
  } = useQuery({
    queryKey: ['campaigns-list', page, statusFilter, search],
    enabled: activeTab === 1, // only fetch when the tab is active
    queryFn: async () => {
      const response = await client.get('/api/broadcast/campaigns', {
        params: {
          page,
          limit: pageSize,
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      return response.data;
    },
    refetchInterval: activeTab === 1 ? 30000 : false,
  });

  const allCampaigns: Campaign[] = allCampaignsData?.campaigns || [];
  const totalPages: number = allCampaignsData?.pagination?.totalPages || 1;
  const totalCampaignCount: number = allCampaignsData?.pagination?.totalCampaigns || 0;

  const stats = dashboardData?.data || {
    totalCampaigns: 0,
    messageStats: {
      total: 0,
      sent: 0,
      delivered: 0,
      read: 0,
      failed: 0,
      pending: 0,
    },
    campaignsByStatus: [],
    recentCampaigns: [],
  };

  const campaigns: Campaign[] = stats.recentCampaigns || [];

  // Calculate percentages
  const totalMessages = stats.messageStats?.sent || 0;
  const deliveryRate = totalMessages > 0 ? Math.round((stats.messageStats?.delivered / totalMessages) * 100) : 0;
  const readRate = totalMessages > 0 ? Math.round((stats.messageStats?.read / totalMessages) * 100) : 0;
  const failureRate = totalMessages > 0 ? Math.round((stats.messageStats?.failed / totalMessages) * 100) : 0;

  // Calculate completed campaigns
  const completedCampaigns = stats.campaignsByStatus?.find((s: any) => s.status === 'COMPLETED')?.count || 0;

  // Last 7 days activity chart data (from backend dailyStats)
  const dailyStatsRaw: any[] = Array.isArray(stats.dailyStats) ? stats.dailyStats : [];
  // d.date is a calendar day "YYYY-MM-DD". Compute the weekday from the Y-M-D
  // numbers using a pure algorithm (Sakamoto's) so NO Date parsing / timezone can
  // ever shift it by a day. This guarantees the correct weekday label.
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekdayFromKey = (key: string) => {
    if (!key || typeof key !== 'string') return '';
    const m = key.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '';
    let y = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    const d = parseInt(m[3], 10);
    const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
    if (mo < 3) y -= 1;
    const dow = (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t[mo - 1] + d) % 7;
    return DOW[dow];
  };
  const dailyChartData = dailyStatsRaw.map((d) => ({
    day: weekdayFromKey(d.date),
    Delivered: Number(d.delivered || 0),
    Read: Number(d.read || 0),
    Failed: Number(d.failed || 0),
  }));
  const hasDailyActivity = dailyStatsRaw.some((d) => Number(d.total || 0) > 0);

  const StatCard = ({ icon, label, value, color, percentage }: any) => (
    <Card 
      sx={{ 
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: 'none',
        height: '100%',
        borderRadius: '8px',
        bgcolor: 'background.paper',
      }}
    >
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          {icon}
          {percentage !== undefined && (
            <Typography sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 500, bgcolor: 'action.hover', px: 1, py: 0.5, borderRadius: '4px' }}>
              {percentage}%
            </Typography>
          )}
        </Box>
        <Typography variant="h4" sx={{ fontSize: '32px', fontWeight: 700, mb: 0.5, color, lineHeight: 1 }}>
          {value}
        </Typography>
        <Typography variant="body2" sx={{ fontSize: '12px', color: 'text.secondary' }}>
          {label}
        </Typography>
      </CardContent>
    </Card>
  );

  const ProgressCard = ({ label, value, color }: any) => (
    <Paper sx={{ p: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none', borderRadius: '8px', bgcolor: 'background.paper' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography sx={{ fontSize: '13px', color: 'text.primary', fontWeight: 500 }}>{label}</Typography>
        <Typography sx={{ fontSize: '13px', fontWeight: 600, color }}>{value}%</Typography>
      </Box>
      <LinearProgress 
        variant="determinate" 
        value={value} 
        sx={{
          height: 6,
          borderRadius: 3,
          bgcolor: 'action.hover',
          '& .MuiLinearProgress-bar': {
            bgcolor: color,
            borderRadius: 3,
          }
        }}
      />
    </Paper>
  );

  const statusChipStyle = (status: string) => ({
    fontSize: '11px',
    height: 24,
    bgcolor: status === 'COMPLETED' ? '#e8f5e9' :
             status === 'QUEUE' || status === 'RUNNING' ? '#e3f2fd' :
             status === 'PENDING' ? '#fff3e0' : '#ffebee',
    color: status === 'COMPLETED' ? '#2e7d32' :
           status === 'QUEUE' || status === 'RUNNING' ? '#1976d2' :
           status === 'PENDING' ? '#f57c00' : '#c62828',
    fontWeight: 600,
  });

  // Shared campaign table used by both "Recent Campaigns" and "All Campaigns"
  const renderCampaignTable = (list: Campaign[]) => (
    <TableContainer>
      <Table>
        <TableHead sx={{ bgcolor: 'action.hover' }}>
          <TableRow>
            <TableCell sx={{ fontSize: '11px', fontWeight: 600, color: 'text.secondary', py: 1.5, textTransform: 'uppercase' }}>Campaign</TableCell>
            <TableCell sx={{ fontSize: '11px', fontWeight: 600, color: 'text.secondary', py: 1.5, textTransform: 'uppercase' }}>Status</TableCell>
            <TableCell sx={{ fontSize: '11px', fontWeight: 600, color: 'text.secondary', py: 1.5, textTransform: 'uppercase' }}>Progress</TableCell>
            <TableCell sx={{ fontSize: '11px', fontWeight: 600, color: 'text.secondary', py: 1.5, textTransform: 'uppercase' }}>Sent / Delivered / Read / Failed</TableCell>
            <TableCell sx={{ fontSize: '11px', fontWeight: 600, color: 'text.secondary', py: 1.5, textTransform: 'uppercase' }}>Created</TableCell>
            <TableCell sx={{ fontSize: '11px', fontWeight: 600, color: 'text.secondary', py: 1.5 }}></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {list.map((campaign) => {
            const progress = campaign.total_contacts > 0
              ? Math.round(((campaign.sent_count || 0) / campaign.total_contacts) * 100)
              : 0;
            return (
              <TableRow key={campaign.campaign_id} hover sx={{ '&:hover': { bgcolor: 'action.hover' } }}>
                <TableCell sx={{ py: 2 }}>
                  <Typography sx={{ fontSize: '13px', fontWeight: 500, mb: 0.25 }}>{campaign.title}</Typography>
                  <Typography sx={{ fontSize: '11px', color: 'text.secondary' }}>{campaign.template_name}</Typography>
                </TableCell>
                <TableCell sx={{ py: 2 }}>
                  <Chip label={campaign.status} size="small" sx={statusChipStyle(campaign.status)} />
                </TableCell>
                <TableCell sx={{ py: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 150 }}>
                    <Typography sx={{ fontSize: '11px', color: '#4caf50', fontWeight: 600, minWidth: 35 }}>{progress}%</Typography>
                    <LinearProgress
                      variant="determinate"
                      value={progress}
                      sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: 'action.hover', '& .MuiLinearProgress-bar': { bgcolor: '#4caf50', borderRadius: 3 } }}
                    />
                  </Box>
                </TableCell>
                <TableCell sx={{ fontSize: '13px', py: 2 }}>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Typography sx={{ fontSize: '13px' }}>{campaign.total_contacts || 0}</Typography>
                    <Typography sx={{ fontSize: '13px', color: '#4caf50', fontWeight: 600 }}>{campaign.sent_count || 0}</Typography>
                    <Typography sx={{ fontSize: '13px', color: '#4caf50' }}>{campaign.delivered_count || 0}</Typography>
                    <Typography sx={{ fontSize: '13px', color: '#2196f3' }}>{campaign.read_count || 0}</Typography>
                    <Typography sx={{ fontSize: '13px', color: '#f44336' }}>{campaign.failed_count || 0}</Typography>
                  </Box>
                </TableCell>
                <TableCell sx={{ fontSize: '13px', color: 'text.secondary', py: 2 }}>
                  {campaign.createdAt ? new Date(campaign.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '-'}
                </TableCell>
                <TableCell sx={{ py: 2 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => navigate(`/user/broadcast/campaign/${campaign.campaign_id}`)}
                    sx={{ textTransform: 'none', fontSize: '12px', borderColor: 'divider', color: 'text.secondary', '&:hover': { borderColor: 'text.secondary', bgcolor: 'action.hover' } }}
                  >
                    Details
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', p: { xs: 1.5, sm: 3 } }}>
      <Box sx={{ maxWidth: 1400, margin: '0 auto' }}>
        {/* Header */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <CampaignIcon sx={{ fontSize: 28, color: 'text.primary' }} />
              <Box>
                <Typography 
                  variant="h4" 
                  sx={{ 
                    fontWeight: 600, 
                    fontSize: '22px',
                    color: 'text.primary',
                    lineHeight: 1.2,
                    mb: 0.25
                  }}
                >
                  Campaign Dashboard
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '13px' }}>
                  View and manage sent campaigns
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              startIcon={<SendIcon sx={{ fontSize: 18 }} />}
              onClick={() => navigate('/user/broadcast/send-campaign')}
              sx={{
                textTransform: 'none',
                bgcolor: '#000',
                fontSize: '13px',
                px: 3,
                fontWeight: 500,
                '&:hover': {
                  bgcolor: '#333'
                }
              }}
            >
              Send Campaign
            </Button>
          </Box>
        </Box>

        {/* Error Alert */}
        {dashboardError && (
          <Alert severity="error" sx={{ mb: 2, fontSize: '12px' }}>
            Failed to load dashboard data. Please try refreshing the page.
          </Alert>
        )}

        {/* Loading State */}
        {dashboardLoading ? (
          <PageLoader inline subtitle="Loading dashboard…" />
        ) : (
          <>
            {/* Tabs */}
            <Paper 
              sx={{ 
                mb: 2.5, 
                bgcolor: 'background.paper',
                borderRadius: '8px',
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: 'none'
              }}
            >
              <Tabs 
                value={activeTab} 
                onChange={(_, val) => setActiveTab(val)}
                sx={{
                  minHeight: 48,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  '& .MuiTab-root': {
                    textTransform: 'none',
                    fontSize: '14px',
                    fontWeight: 500,
                    minHeight: 48,
                    px: 3,
                    color: 'text.secondary',
                  },
                  '& .Mui-selected': {
                    color: 'text.primary',
                    fontWeight: 600,
                  },
                  '& .MuiTabs-indicator': {
                    backgroundColor: 'text.primary',
                  }
                }}
              >
                <Tab label="Your dashboard overview" />
                <Tab label="All Campaigns" />
              </Tabs>
            </Paper>

            {activeTab === 0 && (
              <>
                {/* Stats Cards */}
                <Grid container spacing={2} sx={{ mb: 2.5 }}>
                  <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
                    <StatCard
                      icon={<CampaignIcon sx={{ fontSize: 28, color: 'text.secondary' }} />}
                      label="Total Campaigns"
                      value={stats.totalCampaigns || 0}
                      color="text.primary"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
                    <StatCard
                      icon={<SendIcon sx={{ fontSize: 28, color: '#2196f3' }} />}
                      label="Messages Sent"
                      value={stats.messageStats?.sent || 0}
                      color="#2196f3"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
                    <StatCard
                      icon={<CheckIcon sx={{ fontSize: 28, color: '#4caf50' }} />}
                      label="Delivered"
                      value={stats.messageStats?.delivered || 0}
                      color="#4caf50"
                      percentage={deliveryRate}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
                    <StatCard
                      icon={<VisibilityIcon sx={{ fontSize: 28, color: '#2196f3' }} />}
                      label="Read"
                      value={stats.messageStats?.read || 0}
                      color="#2196f3"
                      percentage={readRate}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
                    <StatCard
                      icon={<ErrorIcon sx={{ fontSize: 28, color: '#f44336' }} />}
                      label="Failed"
                      value={stats.messageStats?.failed || 0}
                      color="#f44336"
                      percentage={failureRate}
                    />
                  </Grid>
                </Grid>

                {/* Progress and Charts Row */}
                <Grid container spacing={2} sx={{ mb: 2.5 }}>
                  {/* Progress Cards */}
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <ProgressCard label="Delivery Rate" value={deliveryRate} color="#4caf50" />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <ProgressCard label="Read Rate" value={readRate} color="#2196f3" />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <ProgressCard label="Failure Rate" value={failureRate} color="#f44336" />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Paper sx={{ p: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none', borderRadius: '8px', bgcolor: 'background.paper', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <Typography sx={{ fontSize: '13px', fontWeight: 500, mb: 1, color: 'text.secondary' }}>
                        Pending Messages
                      </Typography>
                      <Typography variant="h5" sx={{ fontSize: '32px', fontWeight: 700, color: '#ff9800', lineHeight: 1 }}>
                        {stats.messageStats?.pending || 0}
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>

                {/* Charts Row */}
                <Grid container spacing={2} sx={{ mb: 2.5 }}>
                  {/* Campaign Status Donut Chart */}
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Paper sx={{ p: 2.5, border: '1px solid', borderColor: 'divider', boxShadow: 'none', borderRadius: '8px', bgcolor: 'background.paper' }}>
                      <Typography sx={{ fontSize: '14px', fontWeight: 600, mb: 2, color: 'text.primary' }}>
                        Campaign Status
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200 }}>
                        <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                          <Box
                            sx={{
                              width: 180,
                              height: 180,
                              borderRadius: '50%',
                              background: `conic-gradient(
                                #4caf50 0% ${(completedCampaigns / (stats.totalCampaigns || 1)) * 100}%,
                                ${isDark ? '#2a2f36' : '#f0f0f0'} ${(completedCampaigns / (stats.totalCampaigns || 1)) * 100}% 100%
                              )`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Box
                              sx={{
                                width: 120,
                                height: 120,
                                borderRadius: '50%',
                                bgcolor: 'background.paper',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Typography sx={{ fontSize: '32px', fontWeight: 700, lineHeight: 1, color: 'text.primary' }}>
                                {stats.totalCampaigns || 0}
                              </Typography>
                              <Typography sx={{ fontSize: '11px', color: 'text.secondary', mt: 0.5 }}>
                                Total
                              </Typography>
                            </Box>
                          </Box>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mt: 2 }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#4caf50', mr: 1 }} />
                        <Typography sx={{ fontSize: '12px', color: 'text.secondary' }}>
                          COMPLETED <strong>{completedCampaigns}</strong>
                        </Typography>
                      </Box>
                    </Paper>
                  </Grid>

                  {/* Last 7 Days Activity */}
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Paper sx={{ p: 2.5, border: '1px solid', borderColor: 'divider', boxShadow: 'none', borderRadius: '8px', bgcolor: 'background.paper', minHeight: 283 }}>
                      <Typography sx={{ fontSize: '14px', fontWeight: 600, mb: 2, color: 'text.primary' }}>
                        Last 7 Days Activity
                      </Typography>
                      {hasDailyActivity ? (
                        <Box sx={{ width: '100%', height: 220 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={dailyChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#2a2f36' : '#f0f0f0'} vertical={false} />
                              <XAxis dataKey="day" tick={{ fontSize: 11, fill: isDark ? '#9aa0a6' : '#666' }} axisLine={false} tickLine={false} />
                              <YAxis tick={{ fontSize: 11, fill: isDark ? '#9aa0a6' : '#666' }} axisLine={false} tickLine={false} allowDecimals={false} />
                              <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8, backgroundColor: isDark ? '#1a1d21' : '#fff', border: isDark ? '1px solid #2a2f36' : '1px solid #e0e0e0', color: isDark ? '#e4e6eb' : '#111' }} />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Bar dataKey="Delivered" stackId="a" fill="#4caf50" radius={[0, 0, 0, 0]} />
                              <Bar dataKey="Read" stackId="a" fill="#2196f3" />
                              <Bar dataKey="Failed" stackId="a" fill="#f44336" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </Box>
                      ) : (
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200, color: 'text.disabled' }}>
                          <Typography sx={{ fontSize: '13px' }}>No activity in the last 7 days</Typography>
                        </Box>
                      )}
                    </Paper>
                  </Grid>
                </Grid>
              </>
            )}

            {/* Overview tab: Recent Campaigns */}
            {activeTab === 0 && (
              <Paper sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', borderRadius: '8px', overflow: 'hidden', bgcolor: 'background.paper' }}>
                <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid', borderColor: 'divider' }}>
                  <Typography sx={{ fontSize: '14px', fontWeight: 600, color: 'text.primary' }}>Recent Campaigns</Typography>
                  <Button
                    endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
                    sx={{ textTransform: 'none', fontSize: '13px', color: 'text.secondary', fontWeight: 400, '&:hover': { color: 'text.primary' } }}
                    onClick={() => setActiveTab(1)}
                  >
                    View All
                  </Button>
                </Box>

                {campaigns.length === 0 ? (
                  <Box sx={{ p: 6, textAlign: 'center' }}>
                    <CampaignIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1.5 }} />
                    <Typography sx={{ fontSize: '14px', color: 'text.secondary', mb: 0.5, fontWeight: 500 }}>No campaigns yet</Typography>
                    <Typography sx={{ fontSize: '13px', color: 'text.secondary', mb: 2.5 }}>Create your first campaign to start sending messages</Typography>
                    <Button
                      variant="contained"
                      onClick={() => navigate('/user/broadcast/send-campaign')}
                      sx={{ textTransform: 'none', bgcolor: '#000', fontSize: '13px', px: 3, fontWeight: 500, '&:hover': { bgcolor: '#333' } }}
                    >
                      Create Campaign
                    </Button>
                  </Box>
                ) : (
                  renderCampaignTable(campaigns)
                )}
              </Paper>
            )}

            {/* All Campaigns tab: full paginated list with search + status filter */}
            {activeTab === 1 && (
              <Paper sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', borderRadius: '8px', overflow: 'hidden', bgcolor: 'background.paper' }}>
                <Box sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '14px', fontWeight: 600, color: 'text.primary' }}>
                    All Campaigns{totalCampaignCount > 0 ? ` (${totalCampaignCount})` : ''}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                    <TextField
                      size="small"
                      placeholder="Search title or template"
                      value={search}
                      onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                      sx={{ minWidth: 220, '& .MuiInputBase-root': { fontSize: '13px' } }}
                    />
                    <FormControl size="small" sx={{ minWidth: 150 }}>
                      <InputLabel sx={{ fontSize: '13px' }}>Status</InputLabel>
                      <Select
                        label="Status"
                        value={statusFilter}
                        onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                        sx={{ fontSize: '13px' }}
                      >
                        <MenuItem value="" sx={{ fontSize: '13px' }}>All</MenuItem>
                        <MenuItem value="PENDING" sx={{ fontSize: '13px' }}>Pending</MenuItem>
                        <MenuItem value="QUEUE" sx={{ fontSize: '13px' }}>Queue</MenuItem>
                        <MenuItem value="RUNNING" sx={{ fontSize: '13px' }}>Running</MenuItem>
                        <MenuItem value="COMPLETED" sx={{ fontSize: '13px' }}>Completed</MenuItem>
                        <MenuItem value="FAILED" sx={{ fontSize: '13px' }}>Failed</MenuItem>
                      </Select>
                    </FormControl>
                  </Box>
                </Box>

                {allCampaignsError ? (
                  <Alert severity="error" sx={{ m: 2, fontSize: '12px' }}>Failed to load campaigns. Please try again.</Alert>
                ) : allCampaignsLoading ? (
                  <PageLoader inline subtitle="Loading campaigns…" />
                ) : allCampaigns.length === 0 ? (
                  <Box sx={{ p: 6, textAlign: 'center' }}>
                    <CampaignIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1.5 }} />
                    <Typography sx={{ fontSize: '14px', color: 'text.secondary', mb: 0.5, fontWeight: 500 }}>
                      {search || statusFilter ? 'No campaigns match your filters' : 'No campaigns yet'}
                    </Typography>
                    <Typography sx={{ fontSize: '13px', color: 'text.secondary' }}>
                      {search || statusFilter ? 'Try adjusting your search or status filter' : 'Create your first campaign to start sending messages'}
                    </Typography>
                  </Box>
                ) : (
                  <>
                    {renderCampaignTable(allCampaigns)}
                    {totalPages > 1 && (
                      <Box sx={{ p: 2, display: 'flex', justifyContent: 'center' }}>
                        <Pagination
                          count={totalPages}
                          page={page}
                          onChange={(_, val) => setPage(val)}
                          size="small"
                          shape="rounded"
                        />
                      </Box>
                    )}
                  </>
                )}
              </Paper>
            )}
          </>
        )}
      </Box>
    </Box>
  );
};

export default CampaignDashboard;
