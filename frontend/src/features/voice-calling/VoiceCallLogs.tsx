import { useState } from 'react';
import {
  Box, Paper, Typography, Button, TextField, MenuItem, IconButton, Chip, Tooltip, Divider, Drawer, alpha,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TablePagination, Alert,
} from '@mui/material';
import {
  Article as TranscriptIcon, Download as DownloadIcon, Refresh as RefreshIcon, Close as CloseIcon,
  PhoneDisabled as NoCallsIcon,
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { voiceCallAPI, type VcCall, type VcCampaign, type VcTranscriptLine } from '../../api/voiceCall.service';
import {
  PageHeader, NotAllowed, StatusChip, useVcLiveRefresh, LANG_LABEL, OUTCOME_LABEL, outcomeColor, fmtDuration, fmtDate,
  EmptyState, ErrorState, TableSkeleton, VC_COLOR, PAGE_SX, chipContrastSx,
} from './shared';

const VoiceCallLogs = () => {
  const [f, setF] = useState({ campaign_id: '', status: '', outcome: '', language: '', is_test: '', from: '', to: '' });
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(25);
  const [viewId, setViewId] = useState<string | null>(null);

  const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['vc-calls', f, page, limit],
    queryFn: () => voiceCallAPI.getCalls({ ...params, page: page + 1, limit }),
  });
  const { data: campData } = useQuery({ queryKey: ['vc-campaigns'], queryFn: voiceCallAPI.getCampaigns });
  const { data: detail, isLoading: detailLoading, isError: detailError, refetch: refetchDetail } = useQuery({
    queryKey: ['vc-call', viewId],
    queryFn: () => voiceCallAPI.getCall(viewId!),
    enabled: !!viewId,
    // keep the transcript updating while the call is still running
    refetchInterval: (q) => {
      const s = (q.state.data as any)?.data?.data?.status;
      return s && ['completed', 'failed', 'no-answer', 'busy', 'canceled'].includes(s) ? false : 3000;
    },
  });
  useVcLiveRefresh([['vc-calls'], ['vc-call']]);

  const rows: VcCall[] = data?.data?.data || [];
  const total: number = data?.data?.total || 0;
  const campaigns: VcCampaign[] = campData?.data?.data || [];
  const blocked = data?.data && data.data.success === false ? data.data.msg : null;
  const call = detail?.data?.data;

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setF((p) => ({ ...p, [k]: e.target.value }));
    setPage(0);
  };

  const exportCsv = async () => {
    try {
      const res = await voiceCallAPI.exportCalls(params);
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ai-phone-calls.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed');
    }
  };

  if (blocked) return <NotAllowed msg={blocked} />;
  const filtered = Object.keys(params).length > 0;

  return (
    <Box sx={PAGE_SX}>
      <PageHeader
        title="Call Logs"
        subtitle="Every AI call with transcript, summary and outcome"
        actions={
          <>
            <Button startIcon={<RefreshIcon />} onClick={() => refetch()}>Refresh</Button>
            <Button startIcon={<DownloadIcon />} onClick={exportCsv}>Export CSV</Button>
          </>
        }
      />

      <Box sx={{ display: 'flex', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
        <TextField select size="small" label="Campaign" value={f.campaign_id} onChange={set('campaign_id')} sx={{ minWidth: 180 }}>
          <MenuItem value="">All</MenuItem>
          {campaigns.map((c) => <MenuItem key={c.campaign_id} value={c.campaign_id}>{c.title}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Status" value={f.status} onChange={set('status')} sx={{ minWidth: 130 }}>
          <MenuItem value="">All</MenuItem>
          {['completed', 'in-progress', 'no-answer', 'busy', 'failed', 'canceled'].map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Outcome" value={f.outcome} onChange={set('outcome')} sx={{ minWidth: 170 }}>
          <MenuItem value="">All</MenuItem>
          {Object.entries(OUTCOME_LABEL).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Language" value={f.language} onChange={set('language')} sx={{ minWidth: 140 }}>
          <MenuItem value="">All</MenuItem>
          <MenuItem value="en">English</MenuItem>
          <MenuItem value="te">Telugu</MenuItem>
        </TextField>
        <TextField select size="small" label="Type" value={f.is_test} onChange={set('is_test')} sx={{ minWidth: 120 }}>
          <MenuItem value="">All</MenuItem>
          <MenuItem value="0">Campaign calls</MenuItem>
          <MenuItem value="1">Test calls</MenuItem>
        </TextField>
        <TextField size="small" type="date" label="From" value={f.from} onChange={set('from')} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField size="small" type="date" label="To" value={f.to} onChange={set('to')} slotProps={{ inputLabel: { shrink: true } }} />
      </Box>

      <Paper variant="outlined" sx={{ borderRadius: 3 }}>
        {isLoading ? <TableSkeleton rows={6} cols={6} />
          : isError ? <ErrorState onRetry={() => refetch()} />
          : rows.length === 0 ? (
            <EmptyState icon={<NoCallsIcon />} title={filtered ? 'No calls match these filters' : 'No calls yet'}
              text={filtered ? 'Try widening the date range or clearing a filter.' : 'Calls appear here as soon as a campaign starts dialling.'}
              actionLabel={filtered ? 'Clear filters' : 'Go to campaigns'}
              onAction={() => (filtered ? (setF({ campaign_id: '', status: '', outcome: '', language: '', is_test: '', from: '', to: '' }), setPage(0)) : navigate('/user/voice-campaigns'))} />
          ) : (
        <TableContainer>
          <Table size="small" aria-label="Call logs">
            <TableHead>
              <TableRow>
                <TableCell>Time</TableCell><TableCell>Lead</TableCell><TableCell>Phone</TableCell>
                <TableCell>Status</TableCell><TableCell>Language</TableCell><TableCell>Duration</TableCell>
                <TableCell>Outcome</TableCell><TableCell>Summary</TableCell><TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.call_id} hover sx={{ cursor: 'pointer' }} onClick={() => setViewId(r.call_id)}>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{fmtDate(r.startedAt)}</TableCell>
                  <TableCell>{r.lead_name || (r.is_test ? 'Test call' : '—')}</TableCell>
                  <TableCell>{r.to_number}</TableCell>
                  <TableCell><StatusChip value={r.status} /></TableCell>
                  <TableCell>{r.language ? LANG_LABEL[r.language] : '—'}</TableCell>
                  <TableCell>{fmtDuration(r.duration_sec)}</TableCell>
                  <TableCell>
                    {r.outcome ? <Chip size="small" label={OUTCOME_LABEL[r.outcome] || r.outcome} color={outcomeColor(r.outcome)} sx={chipContrastSx(outcomeColor(r.outcome))} /> : '—'}
                  </TableCell>
                  <TableCell sx={{ maxWidth: 280 }}>
                    <Typography variant="body2" noWrap title={r.summary || r.error || ''}>{r.summary || r.error || '—'}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="View transcript">
                      <IconButton size="small" aria-label={`View call with ${r.lead_name || r.to_number}`}
                        onClick={(e) => { e.stopPropagation(); setViewId(r.call_id); }}><TranscriptIcon /></IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
          )}
        {rows.length > 0 && (
          <TablePagination component="div" count={total} page={page} rowsPerPage={limit} rowsPerPageOptions={[25, 50, 100]}
            onPageChange={(_, p) => setPage(p)} onRowsPerPageChange={(e) => { setLimit(Number(e.target.value)); setPage(0); }} />
        )}
      </Paper>

      <Drawer anchor="right" open={!!viewId} onClose={() => setViewId(null)}
        slotProps={{ paper: { sx: { width: { xs: '100%', sm: 460 } }, 'aria-label': 'Call details' } as any }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Call details</Typography>
          <IconButton aria-label="Close call details" onClick={() => setViewId(null)}><CloseIcon /></IconButton>
        </Box>
        <Box sx={{ p: 2, overflowY: 'auto', flex: 1 }}>
          {detailError ? <ErrorState onRetry={() => refetchDetail()} /> : detailLoading || !call ? <TableSkeleton rows={6} cols={1} /> : (
            <Box sx={{ display: 'grid', gap: 2 }}>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <StatusChip value={call.status} />
                {call.outcome && <Chip size="small" label={OUTCOME_LABEL[call.outcome] || call.outcome} color={outcomeColor(call.outcome)} sx={chipContrastSx(outcomeColor(call.outcome))} />}
                {call.language && <Chip size="small" variant="outlined" label={LANG_LABEL[call.language]} />}
                <Chip size="small" variant="outlined" label={fmtDuration(call.duration_sec)} />
              </Box>
              {call.error && <Alert severity="error" sx={{ borderRadius: 2 }}>{call.error}</Alert>}
              {call.summary && (
                <Box>
                  <Typography variant="subtitle2">Summary</Typography>
                  <Typography variant="body2">{call.summary}</Typography>
                </Box>
              )}
              {call.answers && Object.keys(call.answers).length > 0 && (
                <Box>
                  <Typography variant="subtitle2">Answers</Typography>
                  {Object.entries(call.answers).map(([q, a]) => (
                    <Typography key={q} variant="body2"><b>{q}</b>: {a == null ? 'Not answered' : String(a)}</Typography>
                  ))}
                </Box>
              )}
              <Divider />
              <Typography variant="subtitle2">Transcript</Typography>
              {(call.transcript as VcTranscriptLine[]).length === 0 && (
                <Typography variant="body2" color="text.secondary">No conversation was recorded.</Typography>
              )}
              <Box role="log" aria-label="Call transcript" sx={{ display: 'grid', gap: 1 }}>
                {(call.transcript as VcTranscriptLine[]).map((t, i) => {
                  const ai = t.role !== 'user';
                  return (
                    <Box key={i} sx={{ display: 'flex', justifyContent: ai ? 'flex-start' : 'flex-end' }}>
                      <Box sx={{ maxWidth: '85%' }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: ai ? 'left' : 'right' }}>
                          {ai ? 'AI agent' : 'Caller'}
                        </Typography>
                        <Box sx={{
                          px: 1.5, py: 0.75, borderRadius: 2.5, borderTopLeftRadius: ai ? 4 : undefined, borderTopRightRadius: ai ? undefined : 4,
                          bgcolor: ai ? alpha(VC_COLOR, 0.16) : 'action.selected', color: 'text.primary',
                        }}>
                          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{t.text}</Typography>
                        </Box>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          )}
        </Box>
      </Drawer>
    </Box>
  );
};

export default VoiceCallLogs;
