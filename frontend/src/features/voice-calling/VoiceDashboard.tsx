import {
  Box, Paper, Typography, Button, Skeleton, alpha, useTheme,
} from '@mui/material';
import {
  Phone as PhoneIcon, CheckCircleOutlined as AnsweredIcon, Timer as TimerIcon,
  Campaign as CampaignIcon, Add as AddIcon, Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as RTooltip, CartesianGrid, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { voiceCallAPI } from '../../api/voiceCall.service';
import {
  NotAllowed, ErrorState, EmptyState, ProgressRing, useVcLiveRefresh, fmtDuration, OUTCOME_LABEL, VC_COLOR, PAGE_SX,
} from './shared';

const OUTCOME_COLORS: Record<string, string> = {
  interested: '#22c55e',
  callback_requested: '#0ea5e9',
  not_interested: '#94a3b8',
  no_answer: '#f59e0b',
  wrong_number: '#ef4444',
  do_not_call: '#dc2626',
  failed: '#b91c1c',
  no_outcome: '#64748b',
};

const Kpi = ({
  icon, label, value, hint, loading,
}: { icon: React.ReactNode; label: string; value: React.ReactNode; hint?: string; loading?: boolean }) => (
  <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, display: 'flex', gap: 1.5, alignItems: 'center',
    transition: 'box-shadow .2s, transform .2s', '&:hover': { boxShadow: 3, transform: 'translateY(-2px)' } }}>
    <Box aria-hidden sx={{ width: 44, height: 44, borderRadius: 2, display: 'flex', alignItems: 'center',
      justifyContent: 'center', color: VC_COLOR, bgcolor: alpha(VC_COLOR, 0.14), flexShrink: 0 }}>
      {icon}
    </Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      {loading ? <Skeleton width={70} height={34} /> : <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1.2 }}>{value}</Typography>}
      {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
    </Box>
  </Paper>
);

const VoiceDashboard = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const daily = useQuery({ queryKey: ['vc-daily'], queryFn: voiceCallAPI.getCallsDaily });
  const usageQ = useQuery({ queryKey: ['vc-usage'], queryFn: voiceCallAPI.getUsage });
  const dash = useQuery({ queryKey: ['vc-dashboard'], queryFn: () => voiceCallAPI.getDashboard() });
  useVcLiveRefresh([['vc-daily'], ['vc-dashboard'], ['vc-usage']]);

  const blocked = [daily, usageQ].map((q) => q.data?.data).find((d) => d && d.success === false)?.msg;
  if (blocked) return <NotAllowed msg={blocked} />;

  const loading = daily.isLoading || usageQ.isLoading;
  if (daily.isError || usageQ.isError) {
    return <ErrorState onRetry={() => { daily.refetch(); usageQ.refetch(); dash.refetch(); }} />;
  }

  const d = daily.data?.data?.data;
  const usage = usageQ.data?.data?.data;
  const counts = dash.data?.data?.data;
  const today = d?.today;
  const answerRate = today && today.calls > 0 ? Math.round((today.answered / today.calls) * 100) : 0;
  const cap: number = usage?.cap || 0;
  const used: number = usage?.used || 0;
  const pct = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0;

  const perDay = (d?.per_day || []).map((r: any) => ({
    ...r,
    label: new Date(`${r.day}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
  }));
  const outcomes = (d?.outcomes || []).map((o: any) => ({
    key: o.outcome, name: OUTCOME_LABEL[o.outcome] || 'No outcome yet', value: o.n,
  }));
  const hasCalls = perDay.length > 0;
  const axis = theme.palette.text.secondary;
  const tip = { backgroundColor: theme.palette.background.paper, border: `1px solid ${theme.palette.divider}`, borderRadius: 8 };

  return (
    <Box sx={PAGE_SX}>
      {/* hero */}
      <Box
        sx={{
          mb: 3, p: { xs: 2.5, sm: 4 }, borderRadius: 4, color: '#fff', position: 'relative', overflow: 'hidden',
          background: 'linear-gradient(135deg, #0369a1 0%, #0ea5e9 55%, #6366f1 100%)',
          display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between',
        }}
      >
        <Box sx={{ position: 'absolute', right: -40, top: -40, width: 200, height: 200, borderRadius: '50%',
          bgcolor: 'rgba(255,255,255,0.10)' }} aria-hidden />
        <Box sx={{ position: 'relative', maxWidth: 560 }}>
          <Typography variant="h5" component="h1" sx={{ fontWeight: 800 }}>AI Phone Calling</Typography>
          <Typography sx={{ opacity: 0.95, mt: 0.5 }}>
            Your AI agent calls new leads in English and Telugu, qualifies them and reports back.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', position: 'relative' }}>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/user/voice-campaigns')}
            sx={{ bgcolor: '#fff', color: '#0369a1', '&:hover': { bgcolor: '#e0f2fe' } }}>
            New campaign
          </Button>
          <Button variant="outlined" startIcon={<RefreshIcon />}
            onClick={() => { daily.refetch(); usageQ.refetch(); dash.refetch(); }}
            sx={{ color: '#fff', borderColor: 'rgba(255,255,255,.7)', '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,.12)' } }}>
            Refresh
          </Button>
        </Box>
      </Box>

      {/* KPIs */}
      <Box sx={{ display: 'grid', gap: 2, mb: 3, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' } }}>
        <Kpi loading={loading} icon={<PhoneIcon />} label="Calls today" value={today?.calls ?? 0}
          hint={counts ? `${counts.queued} waiting in queue` : undefined} />
        <Kpi loading={loading} icon={<AnsweredIcon />} label="Answer rate today" value={`${answerRate}%`}
          hint={`${today?.answered ?? 0} answered`} />
        <Kpi loading={loading} icon={<TimerIcon />} label="Avg call duration" value={fmtDuration(today?.avg_duration)} hint="Answered calls today" />
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, display: 'flex', gap: 2, alignItems: 'center' }}>
          {loading ? <Skeleton variant="circular" width={84} height={84} /> : (
            <ProgressRing size={84} value={pct} label={cap > 0 ? `${pct}%` : used} sub={cap > 0 ? 'used' : 'min'} />
          )}
          <Box>
            <Typography variant="caption" color="text.secondary">Minutes this month</Typography>
            <Typography sx={{ fontWeight: 800 }}>{used}{cap > 0 ? ` / ${cap}` : ''} min</Typography>
            <Button size="small" sx={{ px: 0 }} onClick={() => navigate('/user/voice-usage')}>View usage</Button>
          </Box>
        </Paper>
      </Box>

      {/* charts */}
      {!loading && !hasCalls ? (
        <Paper variant="outlined" sx={{ borderRadius: 3 }}>
          <EmptyState icon={<CampaignIcon />} title="No calls yet"
            text="Create an agent, add leads and start a campaign. Your call activity will show up here."
            actionLabel="Set up a campaign" onAction={() => navigate('/user/voice-campaigns')} />
        </Paper>
      ) : (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '3fr 2fr' } }}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
            <Typography sx={{ fontWeight: 700, mb: 1 }}>Calls per day (last 14 days)</Typography>
            {loading ? <Skeleton variant="rounded" height={260} /> : (
              <Box sx={{ height: 260 }} role="img" aria-label="Bar chart of calls and answered calls per day">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={perDay} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: axis, fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fill: axis, fontSize: 12 }} />
                    <RTooltip contentStyle={tip} cursor={{ fill: alpha(VC_COLOR, 0.08) }} />
                    <Legend />
                    <Bar dataKey="calls" name="Calls" fill={VC_COLOR} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="answered" name="Answered" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            )}
          </Paper>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
            <Typography sx={{ fontWeight: 700, mb: 1 }}>Outcomes (last 30 days)</Typography>
            {loading ? <Skeleton variant="rounded" height={260} /> : outcomes.length === 0 ? (
              <EmptyState title="No outcomes yet" text="Outcomes appear once calls finish." />
            ) : (
              <Box sx={{ height: 260 }} role="img" aria-label="Donut chart of call outcomes">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={outcomes} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2} stroke="none">
                      {outcomes.map((o: any) => <Cell key={o.key} fill={OUTCOME_COLORS[o.key] || '#64748b'} />)}
                    </Pie>
                    <RTooltip contentStyle={tip} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
            )}
          </Paper>
        </Box>
      )}
    </Box>
  );
};

export default VoiceDashboard;
