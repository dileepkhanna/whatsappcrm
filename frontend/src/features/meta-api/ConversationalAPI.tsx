import { useState } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, TextField,
  Chip, IconButton, Tooltip, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Collapse, Stack, Alert,
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
  useTheme,
} from '@mui/material';
import {
  ContentCopy as CopyIcon,
  Refresh as RefreshIcon,
  Chat as ChatIcon,
  Key as KeyIcon,
  Send as SendIcon,
  History as HistoryIcon,
  Delete as DeleteIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  HourglassEmpty as PendingIcon,
  Help as HowToIcon,
  TextFields as TextIcon,
  Image as ImageIcon,
  Videocam as VideoIcon,
  Audiotrack as AudioIcon,
  Description as DocIcon,
  LocationOn as LocationIcon,
  Person as ContactIcon,
  ThumbUp as ReactionIcon,
  List as ListIcon,
  SmartButton as ButtonIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import toast from 'react-hot-toast';
import PageLoader from '../../components/common/PageLoader';

// ─── colours ──────────────────────────────────────────────────────────────────
const TEAL = '#00897b';
const ORANGE = '#ff9800';

// ─── API helpers ──────────────────────────────────────────────────────────────
const apiService = {
  getMe: () => client.get('/api/user/get_me?userOnly=true'),
  generateKey: () => client.get('/api/user/generate_api_keys'),
  getLogs: () => client.get('/api/v1/get_logs'),
  deleteLogs: (ids: number[]) => client.post('/api/v1/delete_logs', { ids }),
  sendMessage: (apiKey: string, payload: Record<string, any>) =>
    client.post(`/api/v1/send?token=${encodeURIComponent(apiKey)}`, payload),
};

// ─── message-type tab definitions ─────────────────────────────────────────────
const MSG_TABS = [
  { id: 'howto',    label: 'How To',   icon: <HowToIcon sx={{ fontSize: 15 }} /> },
  { id: 'text',     label: 'Text',     icon: <TextIcon sx={{ fontSize: 15 }} /> },
  { id: 'image',    label: 'Image',    icon: <ImageIcon sx={{ fontSize: 15 }} /> },
  { id: 'video',    label: 'Video',    icon: <VideoIcon sx={{ fontSize: 15 }} /> },
  { id: 'audio',    label: 'Audio',    icon: <AudioIcon sx={{ fontSize: 15 }} /> },
  { id: 'document', label: 'Document', icon: <DocIcon sx={{ fontSize: 15 }} /> },
  { id: 'location', label: 'Location', icon: <LocationIcon sx={{ fontSize: 15 }} /> },
  { id: 'contact',  label: 'Contact',  icon: <ContactIcon sx={{ fontSize: 15 }} /> },
  { id: 'reaction', label: 'Reaction', icon: <ReactionIcon sx={{ fontSize: 15 }} /> },
  { id: 'list',     label: 'List',     icon: <ListIcon sx={{ fontSize: 15 }} /> },
  { id: 'button',   label: 'Button',   icon: <ButtonIcon sx={{ fontSize: 15 }} /> },
] as const;
type MsgTabId = typeof MSG_TABS[number]['id'];

// ─── Step card ────────────────────────────────────────────────────────────────
const StepCard = ({ step, title, children }: { step: number; title: string; children: React.ReactNode }) => (
  <Paper
    variant="outlined"
    sx={{ borderRadius: 2, overflow: 'hidden', mb: 2, borderColor: 'divider' }}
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
      <Typography sx={{ fontWeight: 700, fontSize: 14, color: TEAL }}>
        {title}
      </Typography>
    </Box>
    <Box sx={{ px: 2.5, py: 2 }}>{children}</Box>
  </Paper>
);

// ─── Code block ───────────────────────────────────────────────────────────────
const CodeBlock = ({ code, onCopy }: { code: string; onCopy?: () => void }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
  <Paper
    variant="outlined"
    sx={{ borderRadius: 2, bgcolor: isDark ? '#0d1117' : '#fafafa', borderColor: 'divider', position: 'relative', mt: 1.5 }}
  >
    {onCopy && (
      <Tooltip title="Copy">
        <IconButton size="small" onClick={onCopy} sx={{ position: 'absolute', top: 6, right: 6, color: 'text.secondary' }}>
          <CopyIcon sx={{ fontSize: 15 }} />
        </IconButton>
      </Tooltip>
    )}
    <Box sx={{ p: 2, overflowX: 'auto' }}>
      <Typography
        component="pre"
        sx={{ fontFamily: 'monospace', fontSize: 13, color: '#c62828', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}
      >
        {code}
      </Typography>
    </Box>
  </Paper>
  );
};

// ─── JSON block (dark) ────────────────────────────────────────────────────────
const JsonBlock = ({ json, color = '#a5f3c7' }: { json: string; color?: string }) => (
  <Paper variant="outlined" sx={{ borderRadius: 2, bgcolor: '#1e1e2e', borderColor: '#333', mt: 1.5 }}>
    <Box sx={{ p: 2, overflowX: 'auto' }}>
      <Typography
        component="pre"
        sx={{ fontFamily: 'monospace', fontSize: 12.5, color, margin: 0, whiteSpace: 'pre-wrap' }}
      >
        {json}
      </Typography>
    </Box>
  </Paper>
);

// ─── Log row ──────────────────────────────────────────────────────────────────
const LogRow = ({ log, selected, onSelect }: { log: any; selected: boolean; onSelect: (id: number) => void }) => {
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
          {new Date(log.createdAt || log.created_at || Date.now()).toLocaleString('en-IN')}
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

// ─── Tab content per message type ─────────────────────────────────────────────
const TAB_CONTENT: Record<MsgTabId, { reqBody: string; note?: string }> = {
  howto: { reqBody: '' },
  text: {
    reqBody: `{
  "messageObject": {
    "to": "919876543210",
    "type": "text",
    "text": { "body": "Hello from the API!" }
  }
}`,
  },
  image: {
    reqBody: `{
  "messageObject": {
    "to": "919876543210",
    "type": "image",
    "image": {
      "link": "https://example.com/photo.jpg",
      "caption": "Check this out!"
    }
  }
}`,
  },
  video: {
    reqBody: `{
  "messageObject": {
    "to": "919876543210",
    "type": "video",
    "video": {
      "link": "https://example.com/video.mp4",
      "caption": "Watch this!"
    }
  }
}`,
  },
  audio: {
    reqBody: `{
  "messageObject": {
    "to": "919876543210",
    "type": "audio",
    "audio": {
      "link": "https://example.com/audio.mp3"
    }
  }
}`,
  },
  document: {
    reqBody: `{
  "messageObject": {
    "to": "919876543210",
    "type": "document",
    "document": {
      "link": "https://example.com/file.pdf",
      "filename": "Invoice.pdf"
    }
  }
}`,
  },
  location: {
    reqBody: `{
  "messageObject": {
    "to": "919876543210",
    "type": "location",
    "location": {
      "longitude": 77.5946,
      "latitude": 12.9716,
      "name": "Bengaluru",
      "address": "Karnataka, India"
    }
  }
}`,
  },
  contact: {
    reqBody: `{
  "messageObject": {
    "to": "919876543210",
    "type": "contacts",
    "contacts": [{
      "name": { "formatted_name": "John Doe", "first_name": "John" },
      "phones": [{ "phone": "+919876543210", "type": "MOBILE" }]
    }]
  }
}`,
  },
  reaction: {
    reqBody: `{
  "messageObject": {
    "to": "919876543210",
    "type": "reaction",
    "reaction": {
      "message_id": "wamid.ORIGINAL_MSG_ID",
      "emoji": "👍"
    }
  }
}`,
  },
  list: {
    reqBody: `{
  "messageObject": {
    "to": "919876543210",
    "type": "interactive",
    "interactive": {
      "type": "list",
      "header": { "type": "text", "text": "Choose an option" },
      "body": { "text": "Select from the list below:" },
      "action": {
        "button": "Options",
        "sections": [{
          "title": "Section 1",
          "rows": [
            { "id": "opt1", "title": "Option 1" },
            { "id": "opt2", "title": "Option 2" }
          ]
        }]
      }
    }
  }
}`,
  },
  button: {
    reqBody: `{
  "messageObject": {
    "to": "919876543210",
    "type": "interactive",
    "interactive": {
      "type": "button",
      "body": { "text": "Choose an action" },
      "action": {
        "buttons": [
          { "type": "reply", "reply": { "id": "btn1", "title": "Yes" } },
          { "type": "reply", "reply": { "id": "btn2", "title": "No" } }
        ]
      }
    }
  }
}`,
  },
};

// ─── Main component ───────────────────────────────────────────────────────────
const ConversationalAPI = () => {
  const qc = useQueryClient();
  const [msgTab, setMsgTab] = useState<MsgTabId>('howto');
  const [pageTab, setPageTab] = useState<'api' | 'logs'>('api');

  // Test fields
  const [testTo, setTestTo] = useState('');
  const [testMessage, setTestMessage] = useState('');
  const [testMediaUrl, setTestMediaUrl] = useState('');
  const [testResult, setTestResult] = useState<any>(null);

  // Logs
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // ── queries ──
  const { data: meData } = useQuery({ queryKey: ['user'], queryFn: apiService.getMe });
  const apiKey: string = meData?.data?.data?.api_key || meData?.data?.api_key || '';
  const baseUrl = `${window.location.protocol}//${window.location.host}`;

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
        // The new key is returned directly in res.data.token — invalidate the
        // user query so the key card also refreshes from the server.
        qc.invalidateQueries({ queryKey: ['user'] });
      } else {
        toast.error(res.data?.msg || 'Failed');
      }
    },
  });

  const sendMutation = useMutation({
    mutationFn: (payload: Record<string, any>) => apiService.sendMessage(apiKey, payload),
    onSuccess: (res) => {
      setTestResult(res.data);
      if (res.data?.success) { toast.success('Message sent!'); qc.invalidateQueries({ queryKey: ['apiLogs'] }); }
      else toast.error(res.data?.message || res.data?.msg || 'Send failed');
    },
    onError: (e: any) => { setTestResult({ error: e?.response?.data || e.message }); toast.error('Request failed'); },
  });

  const deleteLogsMutation = useMutation({
    mutationFn: () => apiService.deleteLogs(selectedIds),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success(`Deleted ${res.data?.count || selectedIds.length} log(s)`);
        setSelectedIds([]); setDeleteConfirmOpen(false);
        qc.invalidateQueries({ queryKey: ['apiLogs'] });
      } else toast.error(res.data?.msg || 'Delete failed');
    },
  });

  const copy = (text: string, label = 'Copied!') => { navigator.clipboard.writeText(text); toast.success(label); };
  const toggleSelect = (id: number) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const toggleAll = () => setSelectedIds(selectedIds.length === logs.length ? [] : logs.map(l => l.id));

  const endpointUrl = `${baseUrl}/api/v1/send?token=${apiKey || 'API_KEY'}`;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto', bgcolor: 'background.default', minHeight: '100vh', p: 0 }}>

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
            <ChatIcon sx={{ fontSize: 26, color: TEAL }} />
          </Box>
          <Box>
            <Typography variant="h6" fontWeight={700} sx={{ color: 'text.primary', lineHeight: 1.2 }}>
              Conversational API
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Send conversational messages using Meta Rest API
            </Typography>
          </Box>
          {/* Page-level tab: API | Logs */}
          <Box sx={{ ml: 'auto', display: 'flex', gap: 0.5 }}>
            {([['api', 'API Docs'], ['logs', 'Logs']] as const).map(([id, label]) => (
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

      {/* ══════════════════════════════════════════════════════════════════════
          API DOCS PAGE
      ══════════════════════════════════════════════════════════════════════ */}
      {pageTab === 'api' && (
        <>
          {/* ── API KEY SECTION ── */}
          <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 2.5, p: 2.5, bgcolor: 'background.paper' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <Box sx={{ color: ORANGE, fontSize: 18, display: 'flex' }}>🔑</Box>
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
                  '& .MuiInputBase-input::placeholder': { color: 'text.secondary' },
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
                startIcon={genKeyMutation.isPending ? <CircularProgress size={14} color="inherit" /> : <RefreshIcon sx={{ fontSize: 16 }} />}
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

          {/* ── MESSAGE TYPE TABS ── */}
          <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
            {/* Tab strip */}
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 0,
                borderBottom: '1px solid',
                borderColor: 'divider',
                px: 1,
              }}
            >
              {MSG_TABS.map((t) => (
                <Button
                  key={t.id}
                  startIcon={t.icon}
                  onClick={() => setMsgTab(t.id)}
                  sx={{
                    textTransform: 'none',
                    fontWeight: msgTab === t.id ? 700 : 500,
                    fontSize: 13,
                    px: 1.5,
                    py: 1.25,
                    borderRadius: 0,
                    color: msgTab === t.id ? TEAL : 'text.secondary',
                    borderBottom: msgTab === t.id ? `2px solid ${TEAL}` : '2px solid transparent',
                    '&:hover': { bgcolor: '#f0fdf4', color: TEAL },
                    minWidth: 0,
                  }}
                >
                  {t.label}
                </Button>
              ))}
            </Box>

            {/* Tab body */}
            <Box sx={{ p: 3 }}>
              {/* ── HOW TO ── */}
              {msgTab === 'howto' && (
                <>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}>
                    <HowToIcon sx={{ color: TEAL, fontSize: 20 }} />
                    <Typography fontWeight={700} sx={{ color: 'text.primary' }}>
                      How To
                    </Typography>
                  </Box>

                  <StepCard step={1} title="API Endpoint">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                      <Chip label="POST" size="small" sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: 11, height: 22 }} />
                      <Typography variant="body2" color="text.secondary">
                        Send a POST request to the following URL
                      </Typography>
                    </Box>
                    <CodeBlock
                      code={endpointUrl}
                      onCopy={() => copy(endpointUrl, 'Endpoint copied!')}
                    />
                  </StepCard>

                  <StepCard step={2} title="Authentication">
                    <Typography variant="body2" color="text.secondary" mb={1}>
                      Your API key is passed as a <code style={{ background: '#f3f4f6', padding: '1px 4px', borderRadius: 3 }}>token</code> query parameter in the URL, or as a Bearer token in the Authorization header.
                    </Typography>
                    <CodeBlock code={`Authorization: Bearer ${apiKey || 'YOUR_API_KEY'}`} onCopy={() => copy(`Authorization: Bearer ${apiKey || 'YOUR_API_KEY'}`)} />
                  </StepCard>

                  <StepCard step={3} title="Request Body">
                    <Typography variant="body2" color="text.secondary">
                      Send a JSON body with the <code style={{ background: '#f3f4f6', padding: '1px 4px', borderRadius: 3 }}>messageObject</code> key containing the WhatsApp message payload.
                    </Typography>
                    <JsonBlock json={`{
  "messageObject": {
    "to": "919876543210",
    "type": "text",
    "text": { "body": "Hello from the API!" }
  }
}`} />
                  </StepCard>

                  <StepCard step={4} title="Response">
                    <Typography variant="body2" color="text.secondary" mb={1}>
                      A successful send returns the WhatsApp message ID.
                    </Typography>
                    <JsonBlock
                      json={`{ "success": true, "message": "Message sent successfully!", "data": { "id": "wamid.xxx..." } }`}
                      color="#93c5fd"
                    />
                  </StepCard>

                  {/* Prerequisites */}
                  <Paper variant="outlined" sx={{ borderRadius: 2, p: 2, borderColor: '#fde68a', bgcolor: '#fffbf0' }}>
                    <Typography fontWeight={700} fontSize={13} mb={1} color="#92400e">Prerequisites</Typography>
                    <Stack spacing={0.75}>
                      {[
                        'Your plan must have API access enabled.',
                        'Link your WhatsApp Business account in "Link Meta WhatsApp" before using the API.',
                        'All API calls are logged automatically — check the Logs tab.',
                        'Regenerating your API key immediately invalidates the previous one.',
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

              {/* ── MESSAGE TYPE TABS (non-howto) ── */}
              {msgTab !== 'howto' && (
                <>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}>
                    {MSG_TABS.find(t => t.id === msgTab)?.icon}
                    <Typography fontWeight={700} sx={{ color: 'text.primary', textTransform: 'capitalize' }}>
                      {msgTab.charAt(0).toUpperCase() + msgTab.slice(1)} Message
                    </Typography>
                  </Box>

                  <StepCard step={1} title="API Endpoint">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Chip label="POST" size="small" sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: 11 }} />
                      <Typography variant="body2" color="text.secondary">POST to the API endpoint with your token</Typography>
                    </Box>
                    <CodeBlock code={endpointUrl} onCopy={() => copy(endpointUrl)} />
                  </StepCard>

                  <StepCard step={2} title="Request Body">
                    <Typography variant="body2" color="text.secondary" mb={0.5}>
                      Send the following <code style={{ background: '#f3f4f6', padding: '1px 4px', borderRadius: 3 }}>messageObject</code> in the request body:
                    </Typography>
                    <JsonBlock json={TAB_CONTENT[msgTab]?.reqBody || '{}'} />
                  </StepCard>

                  {/* Quick test for this message type */}
                  <Paper variant="outlined" sx={{ borderRadius: 2, p: 2.5, borderColor: 'divider', mt: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                      <SendIcon sx={{ color: TEAL, fontSize: 18 }} />
                      <Typography fontWeight={700} fontSize={13}>Quick Test</Typography>
                    </Box>
                    {!apiKey && (
                      <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
                        Generate an API key first to test.
                      </Alert>
                    )}
                    <Stack spacing={1.5}>
                      <TextField
                        label="To (phone with country code, no +)"
                        size="small"
                        value={testTo}
                        onChange={e => setTestTo(e.target.value)}
                        placeholder="919876543210"
                        disabled={!apiKey}
                        sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: TEAL } }}
                      />
                      {(msgTab === 'text') && (
                        <TextField
                          label="Message text"
                          size="small"
                          multiline
                          rows={2}
                          value={testMessage}
                          onChange={e => setTestMessage(e.target.value)}
                          disabled={!apiKey}
                          sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: TEAL } }}
                        />
                      )}
                      {(['image', 'video', 'audio', 'document'] as const).includes(msgTab as any) && (
                        <TextField
                          label="Media URL"
                          size="small"
                          value={testMediaUrl}
                          onChange={e => setTestMediaUrl(e.target.value)}
                          placeholder="https://example.com/file"
                          disabled={!apiKey}
                          sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: TEAL } }}
                        />
                      )}
                      <Button
                        variant="contained"
                        size="small"
                        startIcon={sendMutation.isPending ? <CircularProgress size={14} color="inherit" /> : <SendIcon sx={{ fontSize: 16 }} />}
                        disabled={!apiKey || !testTo || sendMutation.isPending}
                        onClick={() => {
                          const payload: Record<string, any> = { to: testTo, type: msgTab };
                          if (msgTab === 'text') {
                            payload.message = testMessage;
                          } else if (['image', 'video', 'audio', 'document'].includes(msgTab)) {
                            payload.mediaUrl = testMediaUrl;
                          } else if (msgTab === 'location') {
                            payload.latitude = '12.9716';
                            payload.longitude = '77.5946';
                            payload.name = 'Bengaluru';
                          } else if (msgTab === 'reaction') {
                            payload.messageId = 'REPLACE_WITH_REAL_MSG_ID';
                            payload.emoji = '👍';
                          } else if (msgTab === 'contact') {
                            payload.contacts = [{ name: { formatted_name: 'Test', first_name: 'Test' }, phones: [{ phone: testTo, type: 'MOBILE' }] }];
                          } else if (msgTab === 'list' || msgTab === 'button') {
                            // For interactive messages, use the raw messageObject endpoint
                            toast.error('For List/Button, use the /send-message endpoint with a full messageObject. See docs.');
                            return;
                          }
                          sendMutation.mutate(payload);
                        }}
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
                        Send Test
                      </Button>
                    </Stack>
                    {testResult && (
                      <Box mt={2}>
                        <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>RESPONSE</Typography>
                        <JsonBlock json={JSON.stringify(testResult, null, 2)} color={testResult.success ? '#a5f3c7' : '#fca5a5'} />
                      </Box>
                    )}
                  </Paper>
                </>
              )}
            </Box>
          </Paper>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          LOGS PAGE
      ══════════════════════════════════════════════════════════════════════ */}
      {pageTab === 'logs' && (
        <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden', bgcolor: 'background.paper' }}>
          {/* Toolbar */}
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
                Test the API to see call logs here.
              </Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'action.hover' }}>
                    <TableCell padding="checkbox">
                      <input type="checkbox" checked={selectedIds.length === logs.length && logs.length > 0} onChange={toggleAll} style={{ accentColor: TEAL }} />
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

      {/* ── Delete confirm dialog ── */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle fontWeight={700}>Delete Logs?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Delete {selectedIds.length} log entr{selectedIds.length === 1 ? 'y' : 'ies'}? This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteConfirmOpen(false)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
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

export default ConversationalAPI;
