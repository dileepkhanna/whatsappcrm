import { useState } from 'react';
import {
  Box, Paper, Typography, Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Chip, Checkbox, Tooltip, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Divider,
} from '@mui/material';
import {
  Delete as DeleteIcon, Phone as PhoneIcon,
  Refresh as RefreshIcon,
  Article as TranscriptIcon, Close as CloseIcon,
  Person as PersonIcon, SmartToy as BotIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';

const logsAPI = {
  getLogs: () => client.get('/api/wa_call/call_logs'),
  bulkDelete: (ids: number[]) => client.post('/api/wa_call/bulk_delete', { ids }),
};

const statusColor = (s: string) => {
  switch (s?.toLowerCase()) {
    case 'completed': return 'success';
    case 'failed': return 'error';
    case 'answered': return 'info';
    case 'rejected': return 'warning';
    default: return 'default';
  }
};

const WACallLogs = () => {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<number[]>([]);
  // The call whose transcript is being viewed (null = dialog closed).
  const [viewLog, setViewLog] = useState<any | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['waCallLogs'],
    queryFn: logsAPI.getLogs,
  });

  const logs: any[] = data?.data?.data || data?.data || [];

  const bulkDelMutation = useMutation({
    mutationFn: logsAPI.bulkDelete,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success(`Deleted ${res.data.deletedCount} log(s)`);
        setSelected([]);
        qc.invalidateQueries({ queryKey: ['waCallLogs'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
    onError: () => toast.error('Something went wrong'),
  });

  const toggleSelect = (id: number) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const toggleAll = () =>
    setSelected(selected.length === logs.length ? [] : logs.map(l => l.id));

  const formatDuration = (sec: number) => {
    if (!sec) return '—';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ width: 42, height: 42, borderRadius: 2, bgcolor: '#fce7f3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <PhoneIcon sx={{ color: '#ec4899', fontSize: 24 }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight={700}>WA Call Logs</Typography>
            <Typography variant="body2" color="text.secondary">History of all WhatsApp AI calls</Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {selected.length > 0 && (
            <Button
              variant="outlined" color="error" startIcon={<DeleteIcon />}
              onClick={() => bulkDelMutation.mutate(selected)}
              disabled={bulkDelMutation.isPending}
              sx={{ textTransform: 'none', fontWeight: 600 }}>
              Delete ({selected.length})
            </Button>
          )}
          <Tooltip title="Refresh">
            <IconButton onClick={() => refetch()} sx={{ color: '#ec4899' }}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {isLoading ? (
        <PageLoader inline subtitle="Loading call logs…" />
      ) : logs.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 6, textAlign: 'center', borderRadius: 3, borderStyle: 'dashed' }}>
          <PhoneIcon sx={{ fontSize: 56, color: '#fbcfe8', mb: 2 }} />
          <Typography variant="h6" fontWeight={600} gutterBottom>No call logs yet</Typography>
          <Typography color="text.secondary">
            Call logs will appear here once your AI call bot handles inbound calls.
          </Typography>
        </Paper>
      ) : (
        <>
          {selected.length > 0 && (
            <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
              {selected.length} log{selected.length > 1 ? 's' : ''} selected
            </Alert>
          )}
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: 'action.hover' }}>
                  <TableCell padding="checkbox">
                    <Checkbox
                      size="small"
                      indeterminate={selected.length > 0 && selected.length < logs.length}
                      checked={logs.length > 0 && selected.length === logs.length}
                      onChange={toggleAll}
                    />
                  </TableCell>
                  {['From', 'To', 'Status', 'Duration', 'Flow', 'Date', 'Actions'].map(h => (
                    <TableCell key={h} sx={{ fontWeight: 600, fontSize: 13 }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {logs.map((log: any) => (
                  <TableRow key={log.id} hover selected={selected.includes(log.id)}>
                    <TableCell padding="checkbox">
                      <Checkbox size="small" checked={selected.includes(log.id)} onChange={() => toggleSelect(log.id)} />
                    </TableCell>
                    <TableCell sx={{ fontSize: 13 }}>{log.from_number || log.caller || '—'}</TableCell>
                    <TableCell sx={{ fontSize: 13 }}>{log.to_number || '—'}</TableCell>
                    <TableCell>
                      <Chip
                        label={log.status || 'unknown'}
                        size="small"
                        color={statusColor(log.status) as any}
                      />
                    </TableCell>
                    <TableCell sx={{ fontSize: 13 }}>{formatDuration(log.duration)}</TableCell>
                    <TableCell sx={{ fontSize: 13 }}>{log.flow_name || log.flow_id?.slice(0, 12) || '—'}</TableCell>
                    <TableCell sx={{ fontSize: 13, color: 'text.secondary' }}>
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
                    </TableCell>
                    <TableCell>
                      <Tooltip title="View conversation">
                        <IconButton size="small"
                          onClick={() => setViewLog(log)}
                          sx={{ color: '#ec4899' }}>
                          <TranscriptIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small"
                          onClick={() => bulkDelMutation.mutate([log.id])}
                          sx={{ color: '#ef5350' }}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}

      {/* ── Conversation / transcript dialog ── */}
      <Dialog
        open={!!viewLog}
        onClose={() => setViewLog(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
          <Box>
            <Typography fontWeight={700}>Call Conversation</Typography>
            <Typography variant="caption" color="text.secondary">
              {viewLog?.from_number || '—'} · {formatDuration(viewLog?.duration)} ·{' '}
              {viewLog?.createdAt ? new Date(viewLog.createdAt).toLocaleString() : ''}
            </Typography>
          </Box>
          <IconButton onClick={() => setViewLog(null)} size="small">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ bgcolor: 'action.hover' }}>
          {/* Recording player, if a recording was saved */}
          {viewLog?.recordingUrl && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                Call recording
              </Typography>
              <audio controls style={{ width: '100%' }} src={viewLog.recordingUrl} />
            </Box>
          )}

          {/* The conversation: caller (customer) vs assistant (AI) */}
          {Array.isArray(viewLog?.transcript) && viewLog.transcript.length > 0 ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, py: 1 }}>
              {viewLog.transcript.map((turn: any, i: number) => {
                const isCaller = turn.role === 'caller' || turn.role === 'user';
                return (
                  <Box
                    key={i}
                    sx={{
                      display: 'flex',
                      flexDirection: isCaller ? 'row' : 'row-reverse',
                      alignItems: 'flex-start',
                      gap: 1,
                    }}
                  >
                    <Box
                      sx={{
                        width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        bgcolor: isCaller ? '#e0e7ff' : '#dcfce7',
                        color: isCaller ? '#4338ca' : '#15803d',
                      }}
                    >
                      {isCaller ? <PersonIcon sx={{ fontSize: 16 }} /> : <BotIcon sx={{ fontSize: 16 }} />}
                    </Box>
                    <Box
                      sx={{
                        maxWidth: '78%',
                        px: 1.5, py: 1, borderRadius: 2,
                        bgcolor: isCaller ? 'background.paper' : '#dcfce7',
                        border: '1px solid', borderColor: 'divider',
                      }}
                    >
                      <Typography variant="caption" fontWeight={700} sx={{ color: isCaller ? '#4338ca' : '#15803d', display: 'block' }}>
                        {isCaller ? 'Customer' : 'AI'}
                      </Typography>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{turn.text}</Typography>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          ) : (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No conversation was recorded for this call
                {viewLog?.errorMessage ? ` (${viewLog.errorMessage})` : ''}.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewLog(null)} sx={{ textTransform: 'none' }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default WACallLogs;
