import { useState } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, TextField,
  Chip, IconButton, Tooltip, Stack, Alert, Table, TableBody,
  TableCell, TableHead, TableRow, Collapse, TableContainer,
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
} from '@mui/material';
import {
  ContentCopy as CopyIcon,
  Refresh as RefreshIcon,
  Description as TemplateIcon,
  Key as KeyIcon,
  Send as SendIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  HourglassEmpty as PendingIcon,
  History as HistoryIcon,
  Delete as DeleteIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Add as AddIcon,
  Close as CloseIcon,
  Info as InfoIcon,
  Link as LinkIcon,
  ViewList as ParamsIcon,
  DataObject as JsonIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import toast from 'react-hot-toast';
import PageLoader from '../../components/common/PageLoader';

// ─── colours (matching Conversational API page) ───────────────────────────────
const TEAL = '#00897b';
const ORANGE = '#ff9800';

// ─── API service ──────────────────────────────────────────────────────────────
const apiService = {
  getMe: () => client.get('/api/user/get_me?userOnly=true'),
  generateKey: () => client.get('/api/user/generate_api_keys'),
  getLogs: () => client.get('/api/v1/get_logs'),
  deleteLogs: (ids: number[]) => client.post('/api/v1/delete_logs', { ids }),
  sendTemplate: (data: {
    sendTo: string;
    templetName: string;
    exampleArr: string[];
    token: string;
    enableLog?: boolean;
    mediaUri?: string;
  }) => client.post('/api/v1/send_templet', data),
};

// ─── Reusable CodeBlock ───────────────────────────────────────────────────────
const CodeBlock = ({
  code,
  lang = 'HTTP',
  onCopy,
}: {
  code: string;
  lang?: string;
  onCopy?: () => void;
}) => (
  <Paper
    variant="outlined"
    sx={{ borderRadius: 2, bgcolor: '#1e1e2e', borderColor: '#333', position: 'relative', mt: 1 }}
  >
    {lang && (
      <Box sx={{ px: 2, pt: 1.25, pb: 0 }}>
        <Chip
          label={lang}
          size="small"
          sx={{ bgcolor: '#2d2d3f', color: '#9ca3af', fontWeight: 600, fontSize: 11, height: 20, borderRadius: 1 }}
        />
      </Box>
    )}
    {onCopy && (
      <Tooltip title="Copy">
        <IconButton
          size="small"
          onClick={onCopy}
          sx={{ position: 'absolute', top: 8, right: 8, color: '#9ca3af' }}
        >
          <CopyIcon sx={{ fontSize: 15 }} />
        </IconButton>
      </Tooltip>
    )}
    <Box sx={{ p: 2, overflowX: 'auto' }}>
      <Typography
        component="pre"
        sx={{ fontFamily: 'monospace', fontSize: 13, margin: 0, whiteSpace: 'pre-wrap', color: '#e5e7eb' }}
      >
        {code}
      </Typography>
    </Box>
  </Paper>
);

// ─── Step card ────────────────────────────────────────────────────────────────
const StepCard = ({
  step,
  icon,
  title,
  children,
}: {
  step: number;
  icon?: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) => (
  <Paper
    variant="outlined"
    sx={{ borderRadius: 2, overflow: 'hidden', mb: 2.5, borderColor: 'divider' }}
  >
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 2.5,
        py: 1.5,
        bgcolor: '#f0fdf4',
        borderBottom: '1px solid #d1fae5',
      }}
    >
      <Box
        sx={{
          width: 26,
          height: 26,
          borderRadius: '50%',
          bgcolor: 'background.paper',
          border: '1.5px solid #10b981',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#10b981' }}>{step}</Typography>
      </Box>
      {icon && <Box sx={{ color: TEAL, display: 'flex', alignItems: 'center' }}>{icon}</Box>}
      <Typography sx={{ fontWeight: 700, fontSize: 14, color: TEAL }}>{title}</Typography>
    </Box>
    <Box sx={{ px: 2.5, py: 2 }}>{children}</Box>
  </Paper>
);

// ─── Log row ──────────────────────────────────────────────────────────────────
const LogRow = ({
  log,
  selected,
  onSelect,
}: {
  log: any;
  selected: boolean;
  onSelect: (id: number) => void;
}) => {
  const [expanded, setExpanded] = useState(false);

  const statusChip = (status: string) => {
    if (status === 'processing' || status === 'sent')
      return <Chip icon={<CheckIcon sx={{ fontSize: 13 }} />} label="Sent" size="small" sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: 11, height: 20 }} />;
    if (status === 'failed')
      return <Chip icon={<ErrorIcon sx={{ fontSize: 13 }} />} label="Failed" size="small" sx={{ bgcolor: '#fee2e2', color: '#b91c1c', fontWeight: 700, fontSize: 11, height: 20 }} />;
    return <Chip icon={<PendingIcon sx={{ fontSize: 13 }} />} label={status || 'Pending'} size="small" sx={{ bgcolor: '#fef9c3', color: '#854d0e', fontWeight: 700, fontSize: 11, height: 20 }} />;
  };

  let req: any = {}, resp: any = {};
  try { req = JSON.parse(log.request || '{}'); } catch { req = log.request; }
  try { resp = JSON.parse(log.response || '{}'); } catch { resp = log.response; }

  return (
    <>
      <TableRow sx={{ bgcolor: selected ? '#f0fdf4' : undefined, '&:hover': { bgcolor: 'action.hover' } }}>
        <TableCell padding="checkbox">
          <input type="checkbox" checked={selected} onChange={() => onSelect(log.id)} style={{ accentColor: TEAL }} />
        </TableCell>
        <TableCell sx={{ fontSize: 12, color: 'text.secondary' }}>
          {new Date(log.createdAt || Date.now()).toLocaleString('en-IN')}
        </TableCell>
        <TableCell sx={{ fontSize: 12, fontFamily: 'monospace', color: 'text.primary' }}>
          {log.msg_id ? log.msg_id.substring(0, 26) + '…' : '—'}
        </TableCell>
        <TableCell>{statusChip(log.status)}</TableCell>
        <TableCell>
          <IconButton size="small" onClick={() => setExpanded(!expanded)}>
            {expanded ? <ExpandLessIcon sx={{ fontSize: 15 }} /> : <ExpandMoreIcon sx={{ fontSize: 15 }} />}
          </IconButton>
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell colSpan={5} sx={{ p: 0 }}>
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <Box sx={{ p: 2, bgcolor: 'action.hover' }}>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                <Box flex={1}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" mb={0.5} display="block">REQUEST</Typography>
                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 1, bgcolor: '#1e1e2e' }}>
                    <Typography fontFamily="monospace" fontSize={11} sx={{ color: '#a5f3c7', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                      {JSON.stringify(req, null, 2)}
                    </Typography>
                  </Paper>
                </Box>
                <Box flex={1}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" mb={0.5} display="block">RESPONSE</Typography>
                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 1, bgcolor: '#1e1e2e' }}>
                    <Typography fontFamily="monospace" fontSize={11} sx={{ color: '#93c5fd', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                      {JSON.stringify(resp, null, 2)}
                    </Typography>
                  </Paper>
                </Box>
              </Stack>
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
};

// ─── Params table ─────────────────────────────────────────────────────────────
const PARAMS = [
  { name: 'sendTo',      required: true,  type: 'string', desc: "The recipient's WhatsApp phone number in E.164 format (e.g. +1234567890)" },
  { name: 'templetName', required: true,  type: 'string', desc: 'The exact name of your approved Meta template' },
  { name: 'exampleArr',  required: false, type: 'array',  desc: 'Array of variable values to fill template placeholders in order' },
  { name: 'token',       required: true,  type: 'string', desc: 'Your API token for authentication' },
  { name: 'mediaUri',    required: false, type: 'string', desc: 'Optional public URL of a media file (image, video, document) for media templates' },
];

// ─── Main component ───────────────────────────────────────────────────────────
const TemplateAPI = () => {
  const qc = useQueryClient();
  const [pageTab, setPageTab] = useState<'docs' | 'test' | 'logs'>('docs');

  // Test-form state
  const [sendTo, setSendTo] = useState('');
  const [templetName, setTempletName] = useState('');
  const [mediaUri, setMediaUri] = useState('');
  const [exampleArr, setExampleArr] = useState<string[]>(['']);
  const [testResult, setTestResult] = useState<any>(null);

  // Logs state
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // ── queries ──
  const { data: meData } = useQuery({ queryKey: ['user'], queryFn: apiService.getMe });
  const apiKey: string = meData?.data?.data?.api_key || meData?.data?.api_key || '';
  const baseUrl = `${window.location.protocol}//${window.location.host}`;
  const endpointUrl = `${baseUrl}/api/v1/send_templet`;

  const logsQuery = useQuery({
    queryKey: ['apiLogs'],
    queryFn: apiService.getLogs,
    enabled: pageTab === 'logs',
    refetchInterval: pageTab === 'logs' ? 30_000 : false,
  });
  const logs: any[] = logsQuery.data?.data?.data || [];

  // ── mutations ──
  const genKeyMutation = useMutation({
    mutationFn: apiService.generateKey,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('New API key generated');
        qc.invalidateQueries({ queryKey: ['user'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
  });

  const sendMutation = useMutation({
    mutationFn: (data: {
      sendTo: string;
      templetName: string;
      exampleArr: string[];
      token: string;
      enableLog?: boolean;
      mediaUri?: string;
    }) => apiService.sendTemplate(data),
    onSuccess: (res) => {
      setTestResult(res.data);
      if (res.data?.success) {
        toast.success('Template message sent!');
        qc.invalidateQueries({ queryKey: ['apiLogs'] });
      } else toast.error(res.data?.message || res.data?.msg || 'Failed to send');
    },
    onError: (e: any) => {
      setTestResult({ error: e?.response?.data || e.message });
      toast.error('Request failed');
    },
  });

  const deleteLogsMutation = useMutation({
    mutationFn: () => apiService.deleteLogs(selectedIds),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success(`Deleted ${res.data?.count || selectedIds.length} log(s)`);
        setSelectedIds([]);
        setDeleteConfirmOpen(false);
        qc.invalidateQueries({ queryKey: ['apiLogs'] });
      } else toast.error(res.data?.msg || 'Delete failed');
    },
  });

  const copy = (text: string, label = 'Copied!') => {
    navigator.clipboard.writeText(text);
    toast.success(label);
  };

  const toggleSelect = (id: number) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleAll = () =>
    setSelectedIds(selectedIds.length === logs.length ? [] : logs.map((l) => l.id));

  const handleSend = () => {
    const cleaned = exampleArr.filter((v) => v.trim() !== '');
    sendMutation.mutate({
      sendTo,
      templetName,
      exampleArr: cleaned.length > 0 ? cleaned : [],
      token: apiKey,
      enableLog: true,
      ...(mediaUri.trim() ? { mediaUri } : {}),
    });
  };

  // HTTP example code
  const httpExample = `POST ${endpointUrl}
Content-Type: application/json
Authorization: Bearer ${apiKey || 'API_KEY'}

{
  "sendTo": "+1234567890",
  "templetName": "YourTemplateName",
  "exampleArr": ["example_key_1", "example_key_2"],
  "token": "${apiKey || 'API_KEY'}",
  "mediaUri": "https://example.com/image.jpg"   // optional
}`;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto' }}>
      {/* ── PAGE HEADER ── */}
      <Paper
        elevation={0}
        sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 2.5, p: 2.5, bgcolor: 'background.paper' }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: '#e0f2f1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <TemplateIcon sx={{ fontSize: 26, color: TEAL }} />
          </Box>
          <Box>
            <Typography variant="h6" fontWeight={700} sx={{ color: 'text.primary', lineHeight: 1.2 }}>
              Template API
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Send pre-approved templates by Meta
            </Typography>
          </Box>
          {/* Page tabs */}
          <Box sx={{ ml: 'auto', display: 'flex', gap: 0.5 }}>
            {([
              ['docs',  'Documentation'],
              ['test',  'Test API'],
              ['logs',  'Logs'],
            ] as const).map(([id, label]) => (
              <Button
                key={id}
                size="small"
                onClick={() => setPageTab(id)}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: 13,
                  px: 2,
                  borderRadius: 2,
                  color: pageTab === id ? '#fff' : 'text.primary',
                  bgcolor: pageTab === id ? TEAL : 'action.hover',
                  '&:hover': { bgcolor: pageTab === id ? '#00695c' : 'action.selected' },
                }}
              >
                {id === 'logs' ? <><HistoryIcon sx={{ fontSize: 15, mr: 0.5 }} />{label}</> : label}
              </Button>
            ))}
          </Box>
        </Box>
      </Paper>

      {/* ── API KEY ── */}
      <Paper
        variant="outlined"
        sx={{ p: 2.5, mb: 2.5, borderRadius: 3, borderColor: apiKey ? '#c8e6c9' : 'divider' }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <Box sx={{ fontSize: 18 }}>🔑</Box>
          <Typography fontWeight={700} sx={{ fontSize: 14, color: 'text.primary' }}>
            Your API Key
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <TextField
            fullWidth
            value={apiKey || ''}
            size="small"
            placeholder="No API key generated yet"
            slotProps={{ input: { readOnly: true } }}
            sx={{
              '& .MuiOutlinedInput-root': {
                fontFamily: 'monospace',
                fontSize: 13,
                bgcolor: apiKey ? 'background.paper' : '#fffbf0',
                '& fieldset': { borderColor: apiKey ? '#fcd34d' : '#fde68a' },
                '&:hover fieldset': { borderColor: ORANGE },
              },
            }}
          />
          {apiKey && (
            <Tooltip title="Copy API key">
              <IconButton
                onClick={() => copy(apiKey, 'API key copied!')}
                sx={{ color: TEAL, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}
              >
                <CopyIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          )}
          <Button
            variant="contained"
            startIcon={
              genKeyMutation.isPending ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <RefreshIcon sx={{ fontSize: 16 }} />
              )
            }
            onClick={() => genKeyMutation.mutate()}
            disabled={genKeyMutation.isPending}
            sx={{
              bgcolor: ORANGE,
              '&:hover': { bgcolor: '#f57c00' },
              textTransform: 'none',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              borderRadius: 2,
              boxShadow: 'none',
              px: 2.5,
            }}
          >
            {apiKey ? 'Regenerate' : 'Generate API Key'}
          </Button>
        </Box>
      </Paper>

      {/* ══════════════════════════════════════════════════════════════════════
          DOCUMENTATION TAB
      ══════════════════════════════════════════════════════════════════════ */}
      {pageTab === 'docs' && (
        <>
          {/* Section header */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
            <SendIcon sx={{ color: TEAL, fontSize: 20 }} />
            <Typography fontWeight={700} sx={{ color: 'text.primary', fontSize: 15 }}>
              Send Message
            </Typography>
            <Typography variant="body2" color="text.secondary">
              — Send a pre-approved Meta template to any WhatsApp number
            </Typography>
          </Box>

          {/* Info banner */}
          <Alert
            severity="info"
            icon={<InfoIcon sx={{ fontSize: 18 }} />}
            sx={{ mb: 2.5, borderRadius: 2, fontSize: 13 }}
          >
            Use this endpoint to send a pre-approved Meta template message. Templates must be approved by Meta before use.
          </Alert>

          {/* Step 1 — API Endpoint */}
          <StepCard step={1} icon={<LinkIcon sx={{ fontSize: 16 }} />} title="API Endpoint">
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
              <Chip
                label="POST"
                size="small"
                sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: 11, height: 22 }}
              />
              <Typography
                variant="body2"
                sx={{ fontFamily: 'monospace', fontSize: 13, color: 'text.primary' }}
              >
                {endpointUrl}
              </Typography>
              <Tooltip title="Copy URL">
                <IconButton size="small" onClick={() => copy(endpointUrl)} sx={{ color: 'text.secondary' }}>
                  <CopyIcon sx={{ fontSize: 14 }} />
                </IconButton>
              </Tooltip>
            </Box>

            <CodeBlock
              code={httpExample}
              lang="HTTP"
              onCopy={() => copy(httpExample, 'HTTP example copied!')}
            />
          </StepCard>

          {/* Step 2 — Request Parameters */}
          <StepCard step={2} icon={<ParamsIcon sx={{ fontSize: 16 }} />} title="Request Parameters">
            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'action.hover' }}>
                    <TableCell sx={{ fontWeight: 700, fontSize: 11, color: 'text.primary', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Parameter
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 11, color: 'text.primary', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Description
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {PARAMS.map((p) => (
                    <TableRow key={p.name} sx={{ '&:last-child td': { border: 0 }, '&:hover': { bgcolor: 'action.hover' } }}>
                      <TableCell sx={{ width: 260, verticalAlign: 'top', py: 1.5 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                          <Typography
                            component="code"
                            sx={{
                              fontFamily: 'monospace',
                              fontSize: 12.5,
                              fontWeight: 700,
                              color: 'text.primary',
                              bgcolor: 'action.hover',
                              px: 0.75,
                              py: 0.25,
                              borderRadius: 1,
                            }}
                          >
                            {p.name}
                          </Typography>
                          {p.required && (
                            <Chip
                              label="required"
                              size="small"
                              sx={{ bgcolor: '#fee2e2', color: '#b91c1c', fontWeight: 700, fontSize: 10, height: 18 }}
                            />
                          )}
                          <Chip
                            label={p.type}
                            size="small"
                            sx={{ bgcolor: 'action.hover', color: 'text.secondary', fontWeight: 500, fontSize: 10, height: 18 }}
                          />
                        </Box>
                      </TableCell>
                      <TableCell sx={{ py: 1.5 }}>
                        <Typography variant="body2" sx={{ fontSize: 13, color: 'text.primary' }}>
                          {p.desc}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </StepCard>

          {/* Step 3 — Example Response */}
          <StepCard step={3} icon={<JsonIcon sx={{ fontSize: 16 }} />} title="Example Response">
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <CheckIcon sx={{ fontSize: 16, color: '#10b981' }} />
              <Typography fontWeight={600} fontSize={13} sx={{ color: 'text.primary' }}>
                Example Response
              </Typography>
              <Chip label="200 OK" size="small" sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: 11, height: 20 }} />
            </Box>

            <Paper variant="outlined" sx={{ borderRadius: 2, bgcolor: '#1e1e2e', borderColor: '#333' }}>
              <Box sx={{ px: 2, pt: 1.25, pb: 0 }}>
                <Chip label="JSON" size="small" sx={{ bgcolor: '#2d2d3f', color: '#9ca3af', fontWeight: 600, fontSize: 11, height: 20, borderRadius: 1 }} />
              </Box>
              <Box sx={{ p: 2 }}>
                <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: 13, margin: 0, whiteSpace: 'pre', color: '#e5e7eb' }}>
{`{
  "success": true,
  "metaResponse": {
    "message_id": "message_id_here",
    "status": "sent"
  }
}`}
                </Typography>
              </Box>
            </Paper>

            {/* Error response */}
            <Paper variant="outlined" sx={{ borderRadius: 2, bgcolor: '#1e1e2e', borderColor: '#333', mt: 1.5 }}>
              <Box sx={{ px: 2, pt: 1.25, pb: 0 }}>
                <Chip label="Error" size="small" sx={{ bgcolor: '#450a0a', color: '#fca5a5', fontWeight: 600, fontSize: 11, height: 20, borderRadius: 1 }} />
              </Box>
              <Box sx={{ p: 2 }}>
                <Typography component="pre" sx={{ fontFamily: 'monospace', fontSize: 13, margin: 0, whiteSpace: 'pre', color: '#e5e7eb' }}>
{`{
  "success": false,
  "message": "Reason for failure"
}`}
                </Typography>
              </Box>
            </Paper>
          </StepCard>

          {/* Prerequisites */}
          <Paper variant="outlined" sx={{ borderRadius: 2, p: 2, borderColor: '#fde68a', bgcolor: '#fffbf0' }}>
            <Typography fontWeight={700} fontSize={13} mb={1} color="#92400e">Prerequisites</Typography>
            <Stack spacing={0.75}>
              {[
                'Templates must be approved by Meta before they can be sent.',
                'Your plan must have API access enabled.',
                'Link your WhatsApp Business account in "Link Meta WhatsApp".',
                'Use the exact template name as shown in your Meta Business Manager.',
                'All API calls are logged automatically — check the Logs tab.',
              ].map((note, i) => (
                <Box key={i} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                  <CheckIcon sx={{ fontSize: 14, color: '#10b981', mt: 0.2, flexShrink: 0 }} />
                  <Typography variant="body2" fontSize={13} color="#374151">{note}</Typography>
                </Box>
              ))}
            </Stack>
          </Paper>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TEST API TAB
      ══════════════════════════════════════════════════════════════════════ */}
      {pageTab === 'test' && (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3, bgcolor: 'background.paper' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}>
            <SendIcon sx={{ color: TEAL, fontSize: 22 }} />
            <Typography variant="subtitle1" fontWeight={700}>
              Send a test template message
            </Typography>
          </Box>

          {!apiKey && (
            <Alert severity="warning" sx={{ mb: 2.5, borderRadius: 2 }}>
              Generate an API key first to test the Template API.
            </Alert>
          )}

          <Stack spacing={2}>
            {/* Recipient */}
            <TextField
              label="Send To (phone in E.164 format)"
              size="small"
              value={sendTo}
              onChange={(e) => setSendTo(e.target.value)}
              placeholder="+919876543210"
              disabled={!apiKey}
              helperText="Include country code with + prefix"
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: TEAL } }}
            />

            {/* Template name */}
            <TextField
              label="Template Name"
              size="small"
              value={templetName}
              onChange={(e) => setTempletName(e.target.value)}
              placeholder="your_template_name"
              disabled={!apiKey}
              helperText="Exact name as it appears in Meta Business Manager"
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: TEAL } }}
            />

            {/* Media URI */}
            <TextField
              label="Media URL (optional — for media templates)"
              size="small"
              value={mediaUri}
              onChange={(e) => setMediaUri(e.target.value)}
              placeholder="https://example.com/image.jpg"
              disabled={!apiKey}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: TEAL } }}
            />

            {/* Variable values (exampleArr) */}
            <Box>
              <Typography variant="body2" fontWeight={600} mb={1} color="text.primary">
                Template Variables (exampleArr)
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                Add one value per variable placeholder in the template, in order.
              </Typography>
              <Stack spacing={1}>
                {exampleArr.map((val, idx) => (
                  <Box key={idx} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <Chip
                      label={`{{${idx + 1}}}`}
                      size="small"
                      sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 11, bgcolor: '#f0fdf4', color: TEAL, border: `1px solid ${TEAL}`, minWidth: 48 }}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      placeholder={`Value for {{${idx + 1}}}`}
                      value={val}
                      onChange={(e) => {
                        const next = [...exampleArr];
                        next[idx] = e.target.value;
                        setExampleArr(next);
                      }}
                      disabled={!apiKey}
                      sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: TEAL } }}
                    />
                    <IconButton
                      size="small"
                      onClick={() => setExampleArr(exampleArr.filter((_, i) => i !== idx))}
                      disabled={exampleArr.length <= 1}
                      sx={{ color: 'text.secondary', '&:hover': { color: '#ef4444' } }}
                    >
                      <CloseIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Box>
                ))}
              </Stack>
              <Button
                size="small"
                startIcon={<AddIcon sx={{ fontSize: 15 }} />}
                onClick={() => setExampleArr([...exampleArr, ''])}
                disabled={!apiKey}
                sx={{
                  mt: 1,
                  textTransform: 'none',
                  color: TEAL,
                  fontWeight: 600,
                  fontSize: 12.5,
                  '&:hover': { bgcolor: '#e0f2f1' },
                }}
              >
                Add Variable
              </Button>
            </Box>

            {/* Send button */}
            <Button
              variant="contained"
              startIcon={
                sendMutation.isPending ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <SendIcon sx={{ fontSize: 16 }} />
                )
              }
              disabled={!apiKey || !sendTo || !templetName || sendMutation.isPending}
              onClick={handleSend}
              sx={{
                alignSelf: 'flex-start',
                bgcolor: TEAL,
                '&:hover': { bgcolor: '#00695c' },
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: 2,
                boxShadow: 'none',
              }}
            >
              {sendMutation.isPending ? 'Sending…' : 'Send Template'}
            </Button>
          </Stack>

          {/* Response preview */}
          {testResult && (
            <Box mt={3}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Typography variant="subtitle2" fontWeight={700}>
                  Response
                </Typography>
                {testResult.success ? (
                  <Chip label="Success" size="small" sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: 11, height: 20 }} />
                ) : (
                  <Chip label="Error" size="small" sx={{ bgcolor: '#fee2e2', color: '#b91c1c', fontWeight: 700, fontSize: 11, height: 20 }} />
                )}
              </Box>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: '#1e1e2e' }}>
                <Typography
                  fontFamily="monospace"
                  fontSize={12.5}
                  sx={{ color: testResult.success ? '#a5f3c7' : '#fca5a5', whiteSpace: 'pre-wrap' }}
                >
                  {JSON.stringify(testResult, null, 2)}
                </Typography>
              </Paper>
            </Box>
          )}
        </Paper>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          LOGS TAB
      ══════════════════════════════════════════════════════════════════════ */}
      {pageTab === 'logs' && (
        <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden', bgcolor: 'background.paper' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              px: 2.5,
              py: 1.75,
              bgcolor: 'action.hover',
              borderBottom: '1px solid',
              borderColor: 'divider',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <HistoryIcon sx={{ color: TEAL, fontSize: 20 }} />
              <Typography fontWeight={700}>API Logs</Typography>
              {logs.length > 0 && (
                <Chip label={logs.length} size="small" sx={{ bgcolor: '#e0f2f1', color: TEAL, fontWeight: 700, fontSize: 11, height: 20 }} />
              )}
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {selectedIds.length > 0 && (
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  startIcon={<DeleteIcon sx={{ fontSize: 15 }} />}
                  onClick={() => setDeleteConfirmOpen(true)}
                  sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, fontSize: 12.5 }}
                >
                  Delete ({selectedIds.length})
                </Button>
              )}
              <Tooltip title="Refresh">
                <IconButton size="small" onClick={() => logsQuery.refetch()} disabled={logsQuery.isFetching} sx={{ color: TEAL }}>
                  {logsQuery.isFetching ? <CircularProgress size={16} /> : <RefreshIcon sx={{ fontSize: 18 }} />}
                </IconButton>
              </Tooltip>
            </Box>
          </Box>

          {logsQuery.isLoading ? (
            <PageLoader inline subtitle="Loading logs…" />
          ) : logs.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 7, color: 'text.secondary' }}>
              <HistoryIcon sx={{ fontSize: 42, mb: 1, opacity: 0.35 }} />
              <Typography fontWeight={600} color="text.secondary">No API logs yet</Typography>
              <Typography variant="body2" mt={0.5} color="text.disabled">
                Send a template to see logs here.
              </Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'action.hover' }}>
                    <TableCell padding="checkbox">
                      <input
                        type="checkbox"
                        checked={selectedIds.length === logs.length && logs.length > 0}
                        onChange={toggleAll}
                        style={{ accentColor: TEAL }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 12, color: 'text.primary' }}>Timestamp</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 12, color: 'text.primary' }}>Message ID</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 12, color: 'text.primary' }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 12, color: 'text.primary' }}>Details</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {logs.map((log: any) => (
                    <LogRow key={log.id} log={log} selected={selectedIds.includes(log.id)} onSelect={toggleSelect} />
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      )}

      {/* ── Delete confirm ── */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle fontWeight={700}>Delete Logs?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Delete {selectedIds.length} log entr{selectedIds.length === 1 ? 'y' : 'ies'}? This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteConfirmOpen(false)} sx={{ textTransform: 'none', color: 'text.secondary' }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => deleteLogsMutation.mutate()}
            disabled={deleteLogsMutation.isPending}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, boxShadow: 'none' }}
          >
            {deleteLogsMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default TemplateAPI;
