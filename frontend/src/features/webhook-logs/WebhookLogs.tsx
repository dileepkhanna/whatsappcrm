/**
 * Webhook Logs — /user/webhook-logs
 * Paginated log viewer with filters, payload detail dialog, clear functionality.
 */
import { useState } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, Stack,
  Chip, IconButton, Tooltip, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Dialog, DialogTitle,
  DialogContent, DialogActions, FormControl, InputLabel,
  Select, MenuItem, Pagination, Alert,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  FilterList as FilterIcon,
  DeleteSweep as ClearIcon,
  ContentPaste as PayloadIcon,
  Timer as TimerIcon,
  Close as CloseIcon,
  EventNote as EventIcon,
  List as ListIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { webhookAPI } from '../../api/webhook.service';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageLoader from '../../components/common/PageLoader';

const PURPLE       = '#7c3aed';
const PURPLE_GRAD  = 'linear-gradient(135deg, #7c3aed 0%, #a78bfa 100%)';

interface LogRow {
  id: number;
  webhook_id: string;
  method: string;
  status_code: number;
  status: 'success'|'error'|'pending';
  source_ip: string;
  duration_ms: number;
  error_msg: string;
  createdAt: string;
}

interface Webhook {
  id: number;
  webhook_id: string;
  name: string;
}

const StatusChip = ({ status }: { status: string }) => {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    success: { bg: '#dcfce7', color: '#15803d', label: 'Success' },
    error:   { bg: '#fee2e2', color: '#dc2626', label: 'Error'   },
    pending: { bg: '#fef9c3', color: '#a16207', label: 'Pending' },
  };
  const s = map[status] || map['pending'];
  return <Chip label={s.label} size="small" sx={{ height: 20, fontSize: 10, fontWeight: 700, bgcolor: s.bg, color: s.color }} />;
};

const WebhookLogs = () => {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [page,          setPage]          = useState(1);
  const [filterWh,      setFilterWh]      = useState('');
  const [filterStatus,  setFilterStatus]  = useState('');
  const [logDetailId,   setLogDetailId]   = useState<number|null>(null);
  const [clearOpen,     setClearOpen]     = useState(false);

  // ── Webhooks list (for filter dropdown) ──
  const webhooksQuery = useQuery({
    queryKey: ['webhooks'],
    queryFn: webhookAPI.getWebhooks,
  });
  const webhooks: Webhook[] = webhooksQuery.data?.data?.data || [];

  // ── Logs query ──
  const logsQuery = useQuery({
    queryKey: ['webhookLogs', page, filterWh, filterStatus],
    queryFn: () => webhookAPI.getWebhookLogs({
      page,
      limit: 20,
      ...(filterWh     ? { webhook_id: filterWh }     : {}),
      ...(filterStatus ? { status:     filterStatus }  : {}),
    }),
    refetchInterval: 15000,
  });

  const logs: LogRow[] = logsQuery.data?.data?.data || [];
  const pagination     = logsQuery.data?.data?.pagination || { total: 0, page: 1, totalPages: 1 };

  // ── Detail query ──
  const detailQuery = useQuery({
    queryKey: ['webhookLog', logDetailId],
    queryFn:  () => webhookAPI.getWebhookLog(logDetailId!),
    enabled:  logDetailId !== null,
  });

  // ── Clear mutation ──
  const clearMutation = useMutation({
    mutationFn: () => webhookAPI.deleteWebhookLogs(filterWh ? { webhook_id: filterWh } : {}),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Logs cleared');
        setClearOpen(false);
        qc.invalidateQueries({ queryKey: ['webhookLogs'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
  });

  const copy = (text: string) => { navigator.clipboard.writeText(text); toast.success('Copied!'); };

  const webhookName = (webhook_id: string) => webhooks.find(w => w.webhook_id === webhook_id)?.name || webhook_id;

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
      {/* Page header */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2.5, background: PURPLE_GRAD, flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 52, height: 52, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ListIcon sx={{ fontSize: 28, color: '#fff' }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '1.15rem', color: '#fff' }}>Webhook Logs</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>
                Incoming request history for all your webhook endpoints
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Refresh">
              <IconButton size="small" onClick={() => logsQuery.refetch()}
                sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.18)', '&:hover': { bgcolor: 'rgba(255,255,255,0.32)' } }}>
                <RefreshIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
            <Button variant="contained" size="small" startIcon={<AddIcon />}
              onClick={() => navigate('/user/manage-webhooks')}
              sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' } }}>
              Manage Webhooks
            </Button>
            <Button variant="contained" size="small" startIcon={<ClearIcon />}
              onClick={() => setClearOpen(true)}
              sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' } }}>
              Clear Logs
            </Button>
          </Box>
        </Box>

        {/* Stats bar */}
        <Box sx={{ display: 'flex', gap: 0, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }}>
          {[
            { label: 'Total',   value: pagination.total,   color: PURPLE },
            { label: 'Success', value: '-',  color: '#16a34a' },
            { label: 'Errors',  value: '-',  color: '#dc2626' },
          ].map((s, i) => (
            <Box key={s.label} sx={{ flex: 1, px: 3, py: 1.25, borderRight: i < 2 ? '1px solid' : 'none', borderColor: 'divider', textAlign: 'center' }}>
              <Typography sx={{ fontSize: 20, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</Typography>
              <Typography sx={{ fontSize: 11, color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', mt: 0.25 }}>{s.label}</Typography>
            </Box>
          ))}
        </Box>
      </Paper>

      {/* Filters */}
      <Paper variant="outlined" sx={{ borderRadius: 2.5, px: 2.5, py: 1.75, mb: 2.5, display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
        <FilterIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
        <FormControl size="small" sx={{ minWidth: 200 }}>
          <InputLabel sx={{ fontSize: 13 }}>Webhook</InputLabel>
          <Select value={filterWh} label="Webhook"
            onChange={e => { setFilterWh(e.target.value); setPage(1); }} sx={{ fontSize: 13 }}>
            <MenuItem value="" sx={{ fontSize: 13 }}>All webhooks</MenuItem>
            {webhooks.map(wh => (
              <MenuItem key={wh.webhook_id} value={wh.webhook_id} sx={{ fontSize: 13 }}>{wh.name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel sx={{ fontSize: 13 }}>Status</InputLabel>
          <Select value={filterStatus} label="Status"
            onChange={e => { setFilterStatus(e.target.value); setPage(1); }} sx={{ fontSize: 13 }}>
            <MenuItem value=""        sx={{ fontSize: 13 }}>All statuses</MenuItem>
            <MenuItem value="success" sx={{ fontSize: 13 }}>✅ Success</MenuItem>
            <MenuItem value="error"   sx={{ fontSize: 13 }}>❌ Error</MenuItem>
            <MenuItem value="pending" sx={{ fontSize: 13 }}>⏳ Pending</MenuItem>
          </Select>
        </FormControl>
        <Button size="small" variant="outlined"
          onClick={() => { setFilterWh(''); setFilterStatus(''); setPage(1); }}
          sx={{ textTransform: 'none', fontSize: 12, borderColor: 'divider', color: 'text.secondary' }}>
          Reset
        </Button>
        <Box sx={{ flex: 1 }} />
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{pagination.total} total entries</Typography>
      </Paper>

      {/* Table */}
      {logsQuery.isLoading ? (
        <PageLoader inline subtitle="Loading logs…" />
      ) : logs.length === 0 ? (
        <Paper variant="outlined" sx={{ borderRadius: 3, borderStyle: 'dashed', p: 6, textAlign: 'center' }}>
          <EventIcon sx={{ fontSize: 52, color: 'text.disabled', mb: 1.5 }} />
          <Typography fontWeight={600} color="text.secondary" mb={0.5}>No logs found</Typography>
          <Typography variant="caption" color="text.disabled">
            {filterWh || filterStatus ? 'Try adjusting your filters.' : 'Logs will appear here once your webhooks receive requests.'}
          </Typography>
        </Paper>
      ) : (
        <>
          <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'action.hover' }}>
                    {['Status', 'Webhook', 'Method', 'Source IP', 'Duration', 'Time', ''].map(h => (
                      <TableCell key={h} sx={{ fontWeight: 700, fontSize: 11, color: 'text.primary', textTransform: 'uppercase', py: 1.5, letterSpacing: 0.4 }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {logs.map(log => (
                    <TableRow key={log.id} hover sx={{ '&:hover': { bgcolor: 'action.hover' } }}>
                      <TableCell sx={{ py: 1.5 }}><StatusChip status={log.status} /></TableCell>
                      <TableCell sx={{ py: 1.5 }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{webhookName(log.webhook_id)}</Typography>
                        <Typography sx={{ fontSize: 10, color: 'text.secondary', fontFamily: 'monospace' }}>{log.webhook_id}</Typography>
                      </TableCell>
                      <TableCell sx={{ py: 1.5 }}>
                        <Chip label={log.method || 'POST'} size="small"
                          sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#f0f9ff', color: '#0369a1' }} />
                      </TableCell>
                      <TableCell sx={{ py: 1.5, fontFamily: 'monospace', fontSize: 12, color: 'text.primary' }}>
                        {log.source_ip || '—'}
                      </TableCell>
                      <TableCell sx={{ py: 1.5 }}>
                        {log.duration_ms != null ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <TimerIcon sx={{ fontSize: 13, color: 'text.secondary' }} />
                            <Typography sx={{ fontSize: 12, color: log.duration_ms > 500 ? '#f59e0b' : 'text.primary' }}>
                              {log.duration_ms}ms
                            </Typography>
                          </Box>
                        ) : '—'}
                      </TableCell>
                      <TableCell sx={{ py: 1.5, fontSize: 12, color: 'text.secondary', whiteSpace: 'nowrap' }}>
                        {new Date(log.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell sx={{ py: 1.5 }}>
                        <Tooltip title="View payload">
                          <IconButton size="small" onClick={() => setLogDetailId(log.id)}
                            sx={{ color: 'text.secondary', '&:hover': { color: PURPLE } }}>
                            <PayloadIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {pagination.totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2.5 }}>
              <Pagination count={pagination.totalPages} page={page}
                onChange={(_, v) => setPage(v)} size="small" shape="rounded"
                sx={{ '& .MuiPaginationItem-root.Mui-selected': { bgcolor: PURPLE, color: '#fff' } }} />
            </Box>
          )}
        </>
      )}

      {/* ── Payload detail dialog ── */}
      <Dialog open={logDetailId !== null} onClose={() => setLogDetailId(null)} maxWidth="md" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2, background: PURPLE_GRAD }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <PayloadIcon sx={{ color: '#fff', fontSize: 22 }} />
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Request Details</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Full payload and headers</Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => setLogDetailId(null)} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          {detailQuery.isLoading ? (
            <PageLoader inline subtitle="Loading…" />
          ) : detailQuery.data?.data?.data ? (() => {
            const d = detailQuery.data.data.data;
            return (
              <Stack spacing={2.5}>
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Status',     value: <StatusChip status={d.status} /> },
                    { label: 'HTTP Code',  value: <Typography sx={{ fontSize: 13, fontWeight: 700, color: d.status_code === 200 ? '#16a34a' : '#dc2626' }}>{d.status_code}</Typography> },
                    { label: 'Method',     value: <Chip label={d.method} size="small" sx={{ fontSize: 11, fontWeight: 700, bgcolor: '#f0f9ff', color: '#0369a1', height: 20 }} /> },
                    { label: 'Source IP',  value: <Typography sx={{ fontSize: 13, fontFamily: 'monospace' }}>{d.source_ip || '—'}</Typography> },
                    { label: 'Duration',   value: <Typography sx={{ fontSize: 13 }}>{d.duration_ms != null ? `${d.duration_ms}ms` : '—'}</Typography> },
                    { label: 'Received',   value: <Typography sx={{ fontSize: 13 }}>{new Date(d.createdAt).toLocaleString()}</Typography> },
                  ].map(({ label, value }) => (
                    <Paper key={label} variant="outlined" sx={{ px: 2, py: 1.25, borderRadius: 2, flex: '1 1 100px', minWidth: 0 }}>
                      <Typography sx={{ fontSize: 10, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', mb: 0.5 }}>{label}</Typography>
                      {value}
                    </Paper>
                  ))}
                </Box>
                {d.error_msg && <Alert severity="error" sx={{ borderRadius: 2, fontSize: 12.5 }}>{d.error_msg}</Alert>}
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.primary' }}>REQUEST PAYLOAD</Typography>
                    <Button size="small" startIcon={<PayloadIcon sx={{ fontSize: 13 }} />}
                      onClick={() => copy(JSON.stringify(d.payload, null, 2))}
                      sx={{ textTransform: 'none', fontSize: 12, color: PURPLE }}>Copy</Button>
                  </Box>
                  <Paper variant="outlined" sx={{ borderRadius: 2, bgcolor: '#1e1e2e', borderColor: '#333' }}>
                    <Box sx={{ p: 2, overflowX: 'auto', maxHeight: 220 }}>
                      <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: 12, color: '#e5e7eb', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                        {typeof d.payload === 'object' ? JSON.stringify(d.payload, null, 2) : String(d.payload || '{}')}
                      </Typography>
                    </Box>
                  </Paper>
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.primary', mb: 0.5 }}>REQUEST HEADERS</Typography>
                  <Paper variant="outlined" sx={{ borderRadius: 2, bgcolor: '#1e1e2e', borderColor: '#333' }}>
                    <Box sx={{ p: 2, overflowX: 'auto', maxHeight: 180 }}>
                      <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: 12, color: '#e5e7eb', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                        {typeof d.headers_json === 'object' ? JSON.stringify(d.headers_json, null, 2) : String(d.headers_json || '{}')}
                      </Typography>
                    </Box>
                  </Paper>
                </Box>
              </Stack>
            );
          })() : (
            <Typography color="text.secondary" textAlign="center" py={4}>Failed to load details.</Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setLogDetailId(null)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* ── Clear logs confirm ── */}
      <Dialog open={clearOpen} onClose={() => setClearOpen(false)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Clear Webhook Logs?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" mb={1}>
            {filterWh
              ? `Delete all logs for webhook: ${webhookName(filterWh)}.`
              : 'Delete all webhook logs across all endpoints.'}
          </Typography>
          <Alert severity="warning" sx={{ fontSize: 12.5, borderRadius: 2 }}>This action cannot be undone.</Alert>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setClearOpen(false)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" color="error" disabled={clearMutation.isPending}
            onClick={() => clearMutation.mutate()}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, boxShadow: 'none' }}>
            {clearMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Clear Logs'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default WebhookLogs;
