import { useState } from 'react';
import {
  Box, Paper, Typography, Button, TextField, MenuItem, IconButton, Chip, Tooltip, Alert, LinearProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, alpha,
  Dialog, DialogTitle, DialogContent, DialogActions, FormControlLabel, Switch, ToggleButton, ToggleButtonGroup,
} from '@mui/material';
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, PlayArrow as StartIcon,
  Pause as PauseIcon, Stop as StopIcon, Refresh as RefreshIcon, ViewModule as CardsIcon,
  TableRows as TableIcon, Campaign as CampaignIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { voiceCallAPI, type VcAgent, type VcCampaign } from '../../api/voiceCall.service';
import {
  PageHeader, NotAllowed, StatusChip, useVcLiveRefresh, EmptyState, ErrorState, CardSkeletons, ConfirmDialog, VC_COLOR,
  PAGE_SX,
} from './shared';

const DAYS = [
  { v: '1', l: 'Mon' }, { v: '2', l: 'Tue' }, { v: '3', l: 'Wed' }, { v: '4', l: 'Thu' },
  { v: '5', l: 'Fri' }, { v: '6', l: 'Sat' }, { v: '7', l: 'Sun' },
];

const emptyForm = {
  campaign_id: '',
  title: '',
  agent_id: '',
  auto_mode: false,
  auto_delay_sec: 60,
  window_days: ['1', '2', '3', '4', '5', '6', '7'],
  window_start: '09:00',
  window_end: '20:00',
  timezone: 'Asia/Kolkata',
  country_code: '91',
  max_concurrent: 1,
  max_attempts: 2,
  retry_gap_min: 60,
  call_gap_sec: 5,
};

type Act = 'start' | 'pause' | 'resume' | 'stop' | 'delete';

const ACT_TEXT: Record<Act, { title: string; verb: string; color: 'primary' | 'error' | 'warning' | 'success'; text: (t: string) => string }> = {
  start: { title: 'Start campaign?', verb: 'Start calling', color: 'success', text: (t) => `"${t}" will begin calling its queued leads now, inside the calling window. Call minutes count against your plan.` },
  resume: { title: 'Resume campaign?', verb: 'Resume', color: 'success', text: (t) => `"${t}" will continue calling its queued leads.` },
  pause: { title: 'Pause campaign?', verb: 'Pause', color: 'warning', text: (t) => `"${t}" will stop placing new calls. Calls already in progress finish normally.` },
  stop: { title: 'Stop campaign?', verb: 'Stop', color: 'error', text: (t) => `"${t}" will stop calling. You can start it again later.` },
  delete: { title: 'Delete campaign?', verb: 'Delete', color: 'error', text: (t) => `"${t}" and all of its leads will be permanently deleted. Call logs are kept.` },
};

const Bar = ({ label, n, total, color }: { label: string; n: number; total: number; color: string }) => (
  <Box>
    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="caption" sx={{ fontWeight: 700 }}>{n}</Typography>
    </Box>
    <LinearProgress variant="determinate" value={total > 0 ? Math.min(100, (n / total) * 100) : 0}
      aria-label={`${label}: ${n} of ${total}`}
      sx={{ height: 6, borderRadius: 3, bgcolor: alpha(color, 0.15), '& .MuiLinearProgress-bar': { bgcolor: color, transition: 'transform .6s ease' } }} />
  </Box>
);

const Progress = ({ c }: { c: VcCampaign }) => {
  const s = c.stats;
  const total = s?.leads ?? 0;
  return (
    <Box sx={{ display: 'grid', gap: 0.75 }}>
      <Bar label="Queued" n={(s?.queued ?? 0) + (s?.retry ?? 0)} total={total} color="#64748b" />
      <Bar label="Called" n={s?.calls ?? 0} total={total} color={VC_COLOR} />
      <Bar label="Answered" n={s?.answered ?? 0} total={total} color="#22c55e" />
      <Bar label="Failed" n={s?.failed ?? 0} total={total} color="#ef4444" />
    </Box>
  );
};

const VoiceCampaigns = () => {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [view, setView] = useState<'cards' | 'table'>(() => (localStorage.getItem('vc-camp-view') as 'cards' | 'table') || 'cards');
  const [confirm, setConfirm] = useState<{ a: Act; c: VcCampaign } | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['vc-campaigns'],
    queryFn: voiceCallAPI.getCampaigns,
    refetchInterval: 15000,
  });
  const { data: agentData } = useQuery({ queryKey: ['vc-agents'], queryFn: voiceCallAPI.getAgents });
  useVcLiveRefresh([['vc-campaigns']]);

  const campaigns: VcCampaign[] = data?.data?.data || [];
  const agents: VcAgent[] = agentData?.data?.data || [];
  const blocked = data?.data && data.data.success === false ? data.data.msg : null;

  const done = (res: any, ok?: string) => {
    if (res.data?.success) {
      toast.success(ok || res.data.msg);
      qc.invalidateQueries({ queryKey: ['vc-campaigns'] });
      return true;
    }
    toast.error(res.data?.msg || 'Failed');
    return false;
  };

  const save = useMutation({
    mutationFn: () => (form.campaign_id ? voiceCallAPI.updateCampaign(form) : voiceCallAPI.createCampaign(form)),
    onSuccess: (res) => done(res) && setOpen(false),
    onError: () => toast.error('Something went wrong'),
  });

  const act = useMutation({
    mutationFn: (v: { a: Act; id: string }) => voiceCallAPI.campaignAction(v.a, v.id),
    onSuccess: (res) => { done(res); setConfirm(null); },
    onError: () => { toast.error('Something went wrong'); setConfirm(null); },
  });

  const switchView = (_: unknown, v: 'cards' | 'table' | null) => {
    if (!v) return;
    setView(v);
    localStorage.setItem('vc-camp-view', v);
  };

  const openNew = () => {
    setForm({ ...emptyForm, agent_id: agents[0]?.agent_id || '' });
    setOpen(true);
  };
  const openEdit = (c: VcCampaign) => {
    setForm({
      campaign_id: c.campaign_id,
      title: c.title,
      agent_id: c.agent_id,
      auto_mode: !!c.auto_mode,
      auto_delay_sec: c.auto_delay_sec,
      window_days: String(c.window_days).split(','),
      window_start: c.window_start,
      window_end: c.window_end,
      timezone: c.timezone,
      country_code: c.country_code,
      max_concurrent: c.max_concurrent,
      max_attempts: c.max_attempts,
      retry_gap_min: c.retry_gap_min,
      call_gap_sec: c.call_gap_sec,
    });
    setOpen(true);
  };
  const num = (k: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [k]: Number(e.target.value) }));
  const txt = (k: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  if (blocked) return <NotAllowed msg={blocked} />;

  const controls = (c: VcCampaign) => (
    <Box sx={{ display: 'flex', flexWrap: 'nowrap', justifyContent: 'flex-end' }}>
      {['draft', 'stopped', 'done'].includes(c.status) && (
        <Tooltip title="Start"><IconButton aria-label={`Start ${c.title}`} color="success" onClick={() => setConfirm({ a: 'start', c })}><StartIcon /></IconButton></Tooltip>
      )}
      {c.status === 'paused' && (
        <Tooltip title="Resume"><IconButton aria-label={`Resume ${c.title}`} color="success" onClick={() => setConfirm({ a: 'resume', c })}><StartIcon /></IconButton></Tooltip>
      )}
      {c.status === 'running' && (
        <Tooltip title="Pause"><IconButton aria-label={`Pause ${c.title}`} color="warning" onClick={() => setConfirm({ a: 'pause', c })}><PauseIcon /></IconButton></Tooltip>
      )}
      {['running', 'paused'].includes(c.status) && (
        <Tooltip title="Stop"><IconButton aria-label={`Stop ${c.title}`} onClick={() => setConfirm({ a: 'stop', c })}><StopIcon /></IconButton></Tooltip>
      )}
      <Tooltip title="Edit"><span><IconButton aria-label={`Edit ${c.title}`} disabled={c.status === 'running'} onClick={() => openEdit(c)}><EditIcon /></IconButton></span></Tooltip>
      <Tooltip title="Delete"><span>
        <IconButton aria-label={`Delete ${c.title}`} color="error" disabled={c.status === 'running'} onClick={() => setConfirm({ a: 'delete', c })}>
          <DeleteIcon />
        </IconButton>
      </span></Tooltip>
    </Box>
  );

  const agentName = (c: VcCampaign) => agents.find((a) => a.agent_id === c.agent_id)?.name || 'Agent removed';

  return (
    <Box sx={PAGE_SX}>
      <PageHeader
        title="Call Campaigns"
        subtitle="Group leads, pick an agent and let the AI dial automatically"
        actions={
          <>
            <ToggleButtonGroup size="small" exclusive value={view} onChange={switchView} aria-label="Campaign view">
              <ToggleButton value="cards" aria-label="Card view"><CardsIcon fontSize="small" /></ToggleButton>
              <ToggleButton value="table" aria-label="Table view"><TableIcon fontSize="small" /></ToggleButton>
            </ToggleButtonGroup>
            <Button startIcon={<RefreshIcon />} onClick={() => refetch()}>Refresh</Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={openNew} disabled={!agents.length}>
              New campaign
            </Button>
          </>
        }
      />

      {!agents.length && !isLoading && (
        <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}
          action={<Button color="inherit" size="small" onClick={() => navigate('/user/voice-agents')}>Create agent</Button>}>
          Create a Voice Agent first, then you can make a campaign.
        </Alert>
      )}

      {isLoading ? <CardSkeletons count={3} height={260} />
        : isError ? <Paper variant="outlined" sx={{ borderRadius: 3 }}><ErrorState onRetry={() => refetch()} /></Paper>
        : campaigns.length === 0 ? (
          <Paper variant="outlined" sx={{ borderRadius: 3 }}>
            <EmptyState icon={<CampaignIcon />} title="No campaigns yet"
              text="A campaign groups your leads, picks the AI agent and sets the calling hours."
              actionLabel={agents.length ? 'Create your first campaign' : undefined} onAction={openNew} />
          </Paper>
        ) : view === 'cards' ? (
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', xl: 'repeat(3, 1fr)' } }}>
            {campaigns.map((c) => (
              <Paper key={c.campaign_id} variant="outlined"
                sx={{ p: 2, borderRadius: 3, display: 'flex', flexDirection: 'column', gap: 1.5, transition: 'box-shadow .2s', '&:hover': { boxShadow: 3 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, alignItems: 'flex-start' }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap title={c.title}>{c.title}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {agentName(c)} · {c.window_start}–{c.window_end}
                    </Typography>
                  </Box>
                  <StatusChip value={c.status} />
                </Box>
                {(!!c.auto_mode || c.pause_reason) && (
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                    {!!c.auto_mode && <Chip size="small" label="Auto-call" color="primary" variant="outlined" />}
                    {c.pause_reason && <Typography variant="caption" color="warning.main">{c.pause_reason}</Typography>}
                  </Box>
                )}
                <Progress c={c} />
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 'auto' }}>
                  <Typography variant="caption" color="text.secondary">
                    {c.stats?.leads ?? 0} leads · {c.stats?.interested ?? 0} interested · {c.stats?.minutes ?? 0} min
                  </Typography>
                  {controls(c)}
                </Box>
              </Paper>
            ))}
          </Box>
        ) : (
          <Paper variant="outlined" sx={{ borderRadius: 3 }}>
            <TableContainer>
              <Table size="small" aria-label="Campaigns">
                <TableHead>
                  <TableRow>
                    <TableCell>Campaign</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell sx={{ minWidth: 180 }}>Progress</TableCell>
                    <TableCell align="right">Leads</TableCell>
                    <TableCell align="right">Interested</TableCell>
                    <TableCell align="right">Minutes</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {campaigns.map((c) => (
                    <TableRow key={c.campaign_id} hover>
                      <TableCell>
                        <Typography sx={{ fontWeight: 600 }}>{c.title}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {agentName(c)} · {c.window_start}–{c.window_end} {c.timezone}
                        </Typography>
                        {!!c.auto_mode && <Chip size="small" label="Auto-call" sx={{ ml: 1 }} color="primary" variant="outlined" />}
                        {c.pause_reason && <Typography variant="caption" color="warning.main" sx={{ display: 'block' }}>{c.pause_reason}</Typography>}
                      </TableCell>
                      <TableCell><StatusChip value={c.status} /></TableCell>
                      <TableCell><Progress c={c} /></TableCell>
                      <TableCell align="right">{c.stats?.leads ?? 0}</TableCell>
                      <TableCell align="right">{c.stats?.interested ?? 0}</TableCell>
                      <TableCell align="right">{c.stats?.minutes ?? 0}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{controls(c)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}

      <ConfirmDialog
        open={!!confirm}
        title={confirm ? ACT_TEXT[confirm.a].title : ''}
        text={confirm ? ACT_TEXT[confirm.a].text(confirm.c.title) : ''}
        confirmLabel={confirm ? ACT_TEXT[confirm.a].verb : ''}
        color={confirm ? ACT_TEXT[confirm.a].color : 'primary'}
        busy={act.isPending}
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && act.mutate({ a: confirm.a, id: confirm.c.campaign_id })}
      />

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md" aria-labelledby="vc-camp-title">
        <DialogTitle id="vc-camp-title">{form.campaign_id ? 'Edit campaign' : 'New campaign'}</DialogTitle>
        <DialogContent dividers sx={{ display: 'grid', gap: 2 }}>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField label="Title" size="small" value={form.title} onChange={txt('title')} required />
            <TextField select label="Voice agent" size="small" value={form.agent_id} onChange={txt('agent_id')}>
              {agents.map((a) => <MenuItem key={a.agent_id} value={a.agent_id}>{a.name}</MenuItem>)}
            </TextField>
          </Box>

          <Box>
            <FormControlLabel
              control={<Switch checked={form.auto_mode} onChange={(e) => setForm((p) => ({ ...p, auto_mode: e.target.checked }))} />}
              label="Auto-call new leads (keeps running and calls leads from ads as they arrive)"
            />
            {form.auto_mode && (
              <TextField label="Wait before calling a new lead (seconds)" type="number" size="small" sx={{ mt: 1, width: { xs: '100%', sm: 320 } }}
                value={form.auto_delay_sec} onChange={num('auto_delay_sec')} />
            )}
          </Box>

          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.75 }} id="vc-days-label">Calling days</Typography>
            <Box role="group" aria-labelledby="vc-days-label" sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
              {DAYS.map((d) => {
                const on = form.window_days.includes(d.v);
                return (
                  <Chip key={d.v} label={d.l} clickable aria-pressed={on}
                    color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'}
                    onClick={() => setForm((p) => {
                      const next = on ? p.window_days.filter((x) => x !== d.v) : [...p.window_days, d.v].sort();
                      return next.length ? { ...p, window_days: next } : p;
                    })} />
                );
              })}
            </Box>
          </Box>

          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' } }}>
            <TextField label="From" type="time" size="small" value={form.window_start} onChange={txt('window_start')} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField label="Until" type="time" size="small" value={form.window_end} onChange={txt('window_end')} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField label="Timezone" size="small" value={form.timezone} onChange={txt('timezone')} helperText="e.g. Asia/Kolkata" />
            <TextField label="Default country code" size="small" value={form.country_code} onChange={txt('country_code')} helperText="For numbers without +" />
          </Box>

          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' } }}>
            <TextField label="Calls at the same time" type="number" size="small" value={form.max_concurrent} onChange={num('max_concurrent')} helperText="1 to 10" />
            <TextField label="Max attempts per lead" type="number" size="small" value={form.max_attempts} onChange={num('max_attempts')} helperText="1 to 5" />
            <TextField label="Retry after (minutes)" type="number" size="small" value={form.retry_gap_min} onChange={num('retry_gap_min')} />
            <TextField label="Gap between calls (sec)" type="number" size="small" value={form.call_gap_sec} onChange={num('call_gap_sec')} />
          </Box>

          <Alert severity="info" sx={{ borderRadius: 2 }}>
            Leads are only called inside this window, only if they gave consent, and never if they are on your
            Do-Not-Call list.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => save.mutate()} disabled={save.isPending || !form.title.trim() || !form.agent_id}>
            {save.isPending ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default VoiceCampaigns;
