import { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  IconButton,
  Chip,
  Stack,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Send as SendIcon,
  DoneAll as DoneAllIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { client } from '../../api/client';
import { format } from 'date-fns';

const CampaignDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [showFailedOnly, setShowFailedOnly] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Download the campaign's delivery log as CSV (authenticated blob download).
  const handleDownloadCsv = async () => {
    if (!id) return;
    try {
      setDownloading(true);
      const res = await client.get(`/api/broadcast/export/${id}`, { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `campaign-${id}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('CSV export failed:', err);
    } finally {
      setDownloading(false);
    }
  };

  // Fetch this campaign's details (+ logs) from the dedicated endpoint.
  const { data, isLoading, error } = useQuery({
    queryKey: ['campaign-details', id],
    enabled: !!id,
    queryFn: async () => {
      const response = await client.get(`/api/broadcast/get_campaign_details/${id}`);
      return response.data;
    },
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const raw = data?.success ? data.campaign : null;

  if (error || !raw) {
    return (
      <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', p: 3 }}>
        <Alert severity="error">{data?.msg || 'Campaign not found'}</Alert>
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/user/broadcast/dashboard')}
          sx={{ mt: 2 }}
        >
          Back to Dashboard
        </Button>
      </Box>
    );
  }

  // Normalize DB field names (beta_campaign) to the names this view uses.
  const campaign = {
    campaign_id: raw.campaign_id,
    campaign_name: raw.title ?? raw.campaign_name ?? 'Untitled Campaign',
    template_name: raw.template_name ?? '-',
    status: raw.status ?? 'PENDING',
    createdAt: raw.createdAt,
    total_sent: Number(raw.sent_count ?? 0),
    delivered: Number(raw.delivered_count ?? 0),
    read_count: Number(raw.read_count ?? 0),
    failed: Number(raw.failed_count ?? 0),
    total_contacts: Number(raw.total_contacts ?? 0),
  };

  // Per-recipient delivery log (beta_campaign_logs). A row is a failure when its
  // status or delivery_status is "failed"; error_message holds the reason.
  const logs: any[] = Array.isArray(data?.logs) ? data.logs : [];
  const isFailedLog = (log: any) =>
    String(log?.status || '').toLowerCase() === 'failed' ||
    String(log?.delivery_status || '').toLowerCase() === 'failed';
  const failedLogs = logs.filter(isFailedLog);

  // Derive a truthful status from the actual delivery logs so the header matches
  // what the log shows (the stored campaign.status only reflects send-acceptance,
  // not the later delivery outcome from webhooks).
  const okCount = logs.length - failedLogs.length;
  const effectiveStatus =
    logs.length === 0
      ? campaign.status
      : failedLogs.length === logs.length
      ? 'FAILED'
      : failedLogs.length > 0
      ? 'PARTIAL'
      : okCount > 0
      ? 'COMPLETED'
      : campaign.status;
  campaign.status = effectiveStatus;

  // error_message can be a plain string, a JSON string, or an object (Meta error
  // payload). Extract the most useful human-readable text out of any of those.
  const extractErrorText = (rawErr: any): string => {
    if (rawErr === null || rawErr === undefined || rawErr === '') return '';
    let val: any = rawErr;
    // If it's a JSON string, parse it
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try { val = JSON.parse(trimmed); } catch { return trimmed; }
      } else {
        return trimmed;
      }
    }
    if (typeof val !== 'object') return String(val);
    // Dig into common Meta error shapes
    const err = val.error || val;
    const parts: string[] = [];
    const details = err?.error_data?.details || err?.error_user_msg;
    if (err?.message) parts.push(String(err.message));
    if (details && details !== err?.message) parts.push(String(details));
    if (err?.code !== undefined) parts.push(`(code ${err.code})`);
    if (parts.length > 0) return parts.join(' ');
    // Fallback: readable JSON
    try { return JSON.stringify(val); } catch { return String(val); }
  };

  // Turn a raw Meta error message into a short, human-friendly hint.
  const friendlyError = (raw: any): string | null => {
    const source = extractErrorText(raw);
    if (!source) return null;
    const text = source.toLowerCase();
    const has = (...codes: string[]) => codes.some((c) => text.includes(c));
    if (has('131047', 're-engagement', 'more than 24')) return 'Outside the 24-hour window. Send an approved template to re-open the conversation.';
    if (has('131026', 'message undeliverable')) return 'Message undeliverable — the number may not have WhatsApp or cannot receive messages.';
    if (has('131051', 'unsupported message type')) return 'Unsupported message type for this recipient.';
    if (has('131053', 'media upload')) return 'Media upload/download error. Check the media file and try again.';
    if (has('132000', '132001', '132005', '132007', 'template')) return 'Template issue — it may be paused, rejected, or its parameters don\'t match. Check the template in Meta.';
    if (has('130472', 'experiment')) return 'Recipient excluded by a Meta marketing-messages experiment.';
    if (has('131048', 'spam rate limit')) return 'Blocked due to low quality/spam rating on your number.';
    if (has('131049', 'healthy ecosystem')) return 'Meta limited this marketing message to maintain engagement quality.';
    if (has('80007', '130429', 'rate limit', 'too many')) return 'Rate limit reached. Messages will retry as capacity frees up.';
    if (has('1013', 'not a valid whatsapp', 'invalid phone', 'invalid number')) return 'Invalid or non-WhatsApp phone number.';
    if (has('131031', 'account has been locked', 'blocked')) return 'Your WhatsApp Business account is restricted/locked.';
    if (has('470', 'reengagement', 'session')) return 'Messaging session expired. A template is required to message this user again.';
    return null;
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return { bg: '#4caf50', text: 'white' };
      case 'failed':
        return { bg: '#f44336', text: 'white' };
      case 'partial':
        return { bg: '#ff9800', text: 'white' };
      case 'sending':
        return { bg: '#ff9800', text: 'white' };
      case 'scheduled':
        return { bg: '#2196f3', text: 'white' };
      default:
        return { bg: '#9e9e9e', text: 'white' };
    }
  };

  const statusColor = getStatusColor(campaign.status);
  const successRate = campaign.total_sent > 0 
    ? ((campaign.delivered / campaign.total_sent) * 100).toFixed(1) 
    : '0.0';

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
      {/* Header */}
      <Box sx={{ bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ maxWidth: 1200, margin: '0 auto', px: { xs: 1.5, sm: 3 }, py: 2 }}>
          <Stack direction="row" spacing={2} alignItems="center">
            <IconButton onClick={() => navigate('/user/broadcast/dashboard')} size="small">
              <ArrowBackIcon sx={{ fontSize: 20 }} />
            </IconButton>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h5" sx={{ fontWeight: 600, fontSize: '18px', lineHeight: 1.3 }}>
                {campaign.campaign_name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px' }}>
                Campaign Details • Template: {campaign.template_name}
              </Typography>
            </Box>
            <Chip
              label={campaign.status.toUpperCase()}
              sx={{
                bgcolor: statusColor.bg,
                color: statusColor.text,
                fontWeight: 600,
                fontSize: '11px',
                height: 24,
              }}
            />
            <Button
              variant="outlined"
              size="small"
              startIcon={downloading ? <CircularProgress size={14} /> : <DownloadIcon sx={{ fontSize: 16 }} />}
              onClick={handleDownloadCsv}
              disabled={downloading || logs.length === 0}
              sx={{ textTransform: 'none', fontSize: '12px' }}
            >
              {downloading ? 'Exporting…' : 'Download CSV'}
            </Button>
          </Stack>
        </Box>
      </Box>

      {/* Main Content */}
      <Box sx={{ maxWidth: 1200, margin: '0 auto', px: { xs: 1.5, sm: 3 }, py: 3 }}>
        {/* Stats Cards */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 2, mb: 3 }}>
          {/* Sent */}
          <Card sx={{ border: '1px solid', borderColor: 'divider' }}>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px', mb: 0.5 }}>
                    Sent
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, fontSize: '28px', color: '#2196f3' }}>
                    {campaign.total_sent}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    bgcolor: '#e3f2fd',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <SendIcon sx={{ fontSize: 20, color: '#2196f3' }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>

          {/* Delivered */}
          <Card sx={{ border: '1px solid', borderColor: 'divider' }}>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px', mb: 0.5 }}>
                    Delivered
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, fontSize: '28px', color: '#4caf50' }}>
                    {campaign.delivered}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    bgcolor: '#e8f5e9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CheckCircleIcon sx={{ fontSize: 20, color: '#4caf50' }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>

          {/* Read */}
          <Card sx={{ border: '1px solid', borderColor: 'divider' }}>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px', mb: 0.5 }}>
                    Read
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, fontSize: '28px', color: '#9c27b0' }}>
                    {campaign.read_count}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    bgcolor: '#f3e5f5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <DoneAllIcon sx={{ fontSize: 20, color: '#9c27b0' }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>

          {/* Failed */}
          <Card sx={{ border: '1px solid', borderColor: 'divider' }}>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px', mb: 0.5 }}>
                    Failed
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, fontSize: '28px', color: '#f44336' }}>
                    {campaign.failed}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    bgcolor: '#ffebee',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ErrorIcon sx={{ fontSize: 20, color: '#f44336' }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Box>

        {/* Campaign Info */}
        <Paper sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', mb: 3 }}>
          <Box sx={{ p: 2.5 }}>
            <Typography variant="h6" sx={{ fontSize: '15px', fontWeight: 600, mb: 2 }}>
              Campaign Information
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 2 }}>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '11px', display: 'block', mb: 0.5 }}>
                  Campaign Name
                </Typography>
                <Typography variant="body2" sx={{ fontSize: '13px', fontWeight: 500 }}>
                  {campaign.campaign_name}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '11px', display: 'block', mb: 0.5 }}>
                  Template Name
                </Typography>
                <Typography variant="body2" sx={{ fontSize: '13px', fontWeight: 500 }}>
                  {campaign.template_name}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '11px', display: 'block', mb: 0.5 }}>
                  Created At
                </Typography>
                <Typography variant="body2" sx={{ fontSize: '13px', fontWeight: 500 }}>
                  {format(new Date(campaign.createdAt), 'MMM dd, yyyy • hh:mm a')}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '11px', display: 'block', mb: 0.5 }}>
                  Success Rate
                </Typography>
                <Typography variant="body2" sx={{ fontSize: '13px', fontWeight: 500, color: '#4caf50' }}>
                  {successRate}%
                </Typography>
              </Box>
            </Box>
          </Box>
        </Paper>

        {/* Delivery Stats */}
        {campaign.total_sent > 0 && (
          <Paper sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ p: 2.5 }}>
              <Typography variant="h6" sx={{ fontSize: '15px', fontWeight: 600, mb: 2 }}>
                Delivery Breakdown
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <Box sx={{ flex: 1, height: 12, bgcolor: 'action.hover', borderRadius: 1, overflow: 'hidden', display: 'flex' }}>
                  <Box
                    sx={{
                      width: `${(campaign.delivered / campaign.total_sent) * 100}%`,
                      bgcolor: '#4caf50',
                    }}
                  />
                  <Box
                    sx={{
                      width: `${(campaign.read_count / campaign.total_sent) * 100}%`,
                      bgcolor: '#9c27b0',
                    }}
                  />
                  <Box
                    sx={{
                      width: `${(campaign.failed / campaign.total_sent) * 100}%`,
                      bgcolor: '#f44336',
                    }}
                  />
                </Box>
              </Box>
              <Stack direction="row" spacing={3}>
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <Box sx={{ width: 12, height: 12, bgcolor: '#4caf50', borderRadius: '50%' }} />
                  <Typography variant="caption" sx={{ fontSize: '11px' }}>
                    Delivered ({((campaign.delivered / campaign.total_sent) * 100).toFixed(0)}%)
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <Box sx={{ width: 12, height: 12, bgcolor: '#9c27b0', borderRadius: '50%' }} />
                  <Typography variant="caption" sx={{ fontSize: '11px' }}>
                    Read ({((campaign.read_count / campaign.total_sent) * 100).toFixed(0)}%)
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <Box sx={{ width: 12, height: 12, bgcolor: '#f44336', borderRadius: '50%' }} />
                  <Typography variant="caption" sx={{ fontSize: '11px' }}>
                    Failed ({((campaign.failed / campaign.total_sent) * 100).toFixed(0)}%)
                  </Typography>
                </Stack>
              </Stack>
            </Box>
          </Paper>
        )}

        {campaign.total_sent === 0 && campaign.failed === 0 && logs.length === 0 && (
          <Alert severity="info" sx={{ fontSize: '12px' }}>
            No messages have been sent for this campaign yet.
          </Alert>
        )}

        {/* Failure summary banner */}
        {campaign.failed > 0 && (
          <Alert severity="error" sx={{ fontSize: '13px', mt: 3 }}>
            {campaign.failed} of {campaign.total_sent || campaign.total_contacts} message(s) failed.
            {failedLogs.length > 0 ? ' See the delivery log below for the reason on each recipient.' : ''}
          </Alert>
        )}

        {/* Recipients & Delivery Log */}
        {logs.length > 0 && (
          <Paper sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', mt: 3, overflow: 'hidden' }}>
            <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid', borderColor: 'divider', flexWrap: 'wrap', gap: 1.5 }}>
              <Box>
                <Typography variant="h6" sx={{ fontSize: '15px', fontWeight: 600 }}>
                  Recipients & Delivery Log
                </Typography>
                <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary' }}>
                  {logs.length} recipient(s){failedLogs.length > 0 ? ` • ${failedLogs.length} failed` : ''}
                </Typography>
              </Box>
              {failedLogs.length > 0 && (
                <Button
                  size="small"
                  variant={showFailedOnly ? 'contained' : 'outlined'}
                  color="error"
                  startIcon={<ErrorIcon sx={{ fontSize: 16 }} />}
                  onClick={() => setShowFailedOnly((v) => !v)}
                  sx={{ textTransform: 'none', fontSize: '12px' }}
                >
                  {showFailedOnly ? 'Show all' : `Show failed (${failedLogs.length})`}
                </Button>
              )}
            </Box>
            <TableContainer sx={{ maxHeight: 440 }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: '11px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase' }}>Contact</TableCell>
                    <TableCell sx={{ fontSize: '11px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase' }}>Status</TableCell>
                    <TableCell sx={{ fontSize: '11px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase' }}>Reason / Error</TableCell>
                    <TableCell sx={{ fontSize: '11px', fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase' }}>Time</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(showFailedOnly ? failedLogs : logs).map((log) => {
                    const failed = isFailedLog(log);
                    const effectiveStatus = (log.delivery_status || log.status || 'PENDING').toString().toUpperCase();
                    return (
                      <TableRow key={log.id} hover>
                        <TableCell sx={{ py: 1.25 }}>
                          <Typography sx={{ fontSize: '13px', fontWeight: 500 }}>{log.contact_name || '-'}</Typography>
                          <Typography sx={{ fontSize: '11px', color: 'text.secondary' }}>{log.contact_mobile || '-'}</Typography>
                        </TableCell>
                        <TableCell sx={{ py: 1.25 }}>
                          <Chip
                            label={effectiveStatus}
                            size="small"
                            sx={{
                              fontSize: '10px',
                              height: 22,
                              fontWeight: 600,
                              bgcolor: failed ? '#ffebee'
                                : effectiveStatus === 'READ' ? '#f3e5f5'
                                : effectiveStatus === 'DELIVERED' ? '#e8f5e9'
                                : effectiveStatus === 'SENT' ? '#e3f2fd' : 'action.hover',
                              color: failed ? '#c62828'
                                : effectiveStatus === 'READ' ? '#7b1fa2'
                                : effectiveStatus === 'DELIVERED' ? '#2e7d32'
                                : effectiveStatus === 'SENT' ? '#1976d2' : 'text.secondary',
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ py: 1.25, maxWidth: 380 }}>
                          {(() => {
                            const errText = extractErrorText(log.error_message);
                            const hint = friendlyError(log.error_message);
                            if (!errText) {
                              return (
                                <Typography sx={{ fontSize: '12px', color: 'text.secondary' }}>
                                  {failed ? 'Failed (no details provided by Meta)' : '—'}
                                </Typography>
                              );
                            }
                            return (
                              <Box>
                                {hint && (
                                  <Typography sx={{ fontSize: '12px', color: '#c62828', fontWeight: 600, mb: 0.25 }}>
                                    {hint}
                                  </Typography>
                                )}
                                <Tooltip title={errText}>
                                  <Typography sx={{ fontSize: '11px', color: 'text.secondary', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {errText}
                                  </Typography>
                                </Tooltip>
                              </Box>
                            );
                          })()}
                        </TableCell>
                        <TableCell sx={{ py: 1.25, fontSize: '12px', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                          {log.delivery_time
                            ? format(new Date(log.delivery_time), 'MMM dd, hh:mm a')
                            : log.createdAt
                            ? format(new Date(log.createdAt), 'MMM dd, hh:mm a')
                            : '-'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}
      </Box>
    </Box>
  );
};

export default CampaignDetails;
