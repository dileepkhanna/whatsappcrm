import { useState, useMemo } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, Alert, TextField,
  Select, MenuItem, FormControl, InputLabel, IconButton, Chip, Stack,
  Divider, Tabs, Tab, Tooltip, InputAdornment,
} from '@mui/material';
import {
  ContentCopy as CopyIcon, Refresh as RefreshIcon, Visibility as ShowIcon,
  VisibilityOff as HideIcon, Api as ApiIcon, Send as SendIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { restApiAPI } from '../../api/rest-api.service';
import type { SendMessagePayload } from '../../api/rest-api.service';
import toast from 'react-hot-toast';

const MESSAGE_TYPES = ['text', 'image', 'video', 'audio', 'document', 'location'] as const;

const copy = (text: string, label = 'Copied') => {
  navigator.clipboard.writeText(text);
  toast.success(label);
};

const RestApi = () => {
  const qc = useQueryClient();
  const [showKey, setShowKey] = useState(false);
  const [tab, setTab] = useState(0);

  // Test-send form
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [messageType, setMessageType] = useState<SendMessagePayload['messageType']>('text');
  const [text, setText] = useState('Hello from the REST API 👋');
  const [mediaUrl, setMediaUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [testResult, setTestResult] = useState<any>(null);

  const { data: meRes, isLoading } = useQuery({
    queryKey: ['rest-api-me'],
    queryFn: restApiAPI.getMe,
  });
  const { data: insRes } = useQuery({
    queryKey: ['rest-api-instances'],
    queryFn: restApiAPI.getInstances,
  });

  const apiKey: string = meRes?.data?.data?.api_key || '';
  const baseUrl = window.location.origin;
  const endpoint = `${baseUrl}/api/qr/rest/send_message`;

  const instances: any[] = Array.isArray(insRes?.data?.data) ? insRes.data.data : [];
  const connected = instances.filter((i) => i.status === 'connected' && i.number);

  const genMutation = useMutation({
    mutationFn: () => restApiAPI.generateApiKey(),
    onSuccess: () => {
      toast.success('API key generated');
      qc.invalidateQueries({ queryKey: ['rest-api-me'] });
    },
    onError: () => toast.error('Failed to generate API key'),
  });

  const sendMutation = useMutation({
    mutationFn: (payload: SendMessagePayload) => restApiAPI.sendMessage(payload),
    onSuccess: (res: any) => {
      setTestResult(res?.data);
      if (res?.data?.success) toast.success('Message sent');
      else toast.error(res?.data?.message || 'Send failed');
    },
    onError: (e: any) => {
      setTestResult(e?.response?.data || { success: false, message: 'Request failed' });
      toast.error(e?.response?.data?.message || 'Send failed');
    },
  });

  const handleTestSend = () => {
    if (!apiKey) { toast.error('Generate an API key first'); return; }
    if (!from) { toast.error('Select a sender number'); return; }
    if (!to.trim()) { toast.error('Enter a recipient number'); return; }
    const payload: SendMessagePayload = {
      token: apiKey,
      from,
      to: to.replace(/[^\d]/g, ''),
      messageType,
    };
    if (messageType === 'text') payload.text = text;
    else {
      payload.url = mediaUrl;
      payload.caption = caption;
    }
    sendMutation.mutate(payload);
  };

  // Build ready-to-copy code samples for the current form values.
  const samples = useMemo(() => {
    const key = apiKey || 'YOUR_API_KEY';
    const fromN = from || 'YOUR_WHATSAPP_NUMBER';
    const toN = to || 'RECIPIENT_NUMBER';
    const body: Record<string, string> = { token: key, from: fromN, to: toN, messageType };
    if (messageType === 'text') body.text = text || 'Hello';
    else { body.url = mediaUrl || 'https://example.com/file'; if (caption) body.caption = caption; }

    const curl = `curl -X POST "${endpoint}" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(body)}'`;

    const js = `const res = await fetch("${endpoint}", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(${JSON.stringify(body, null, 2)})
});
const data = await res.json();
console.log(data);`;

    const python = `import requests

res = requests.post(
    "${endpoint}",
    json=${JSON.stringify(body, null, 4)},
)
print(res.json())`;

    const php = `<?php
$ch = curl_init("${endpoint}");
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, ["Content-Type: application/json"]);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode(${'['}${Object.entries(body).map(([k, v]) => `"${k}" => "${v}"`).join(', ')}${']'}));
$response = curl_exec($ch);
curl_close($ch);
echo $response;`;

    return [
      { label: 'cURL', code: curl },
      { label: 'JavaScript', code: js },
      { label: 'Python', code: python },
      { label: 'PHP', code: php },
    ];
  }, [apiKey, from, to, messageType, text, mediaUrl, caption, endpoint]);

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ApiIcon sx={{ color: 'white', fontSize: 28 }} />
        </Box>
        <Box>
          <Typography variant="h5" fontWeight={700}>QR REST API</Typography>
          <Typography variant="body2" color="text.secondary">
            Send WhatsApp messages from your connected QR numbers via a simple HTTP API
          </Typography>
        </Box>
      </Box>

      {/* API key */}
      <Paper sx={{ p: 3, borderRadius: 3, mb: 3 }}>
        <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Your API Key</Typography>
        {apiKey ? (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
            <TextField
              fullWidth
              size="small"
              value={showKey ? apiKey : apiKey.replace(/./g, '•').slice(0, 40) + '…'}
              InputProps={{
                readOnly: true,
                sx: { fontFamily: 'monospace', fontSize: 12 },
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setShowKey((s) => !s)}>
                      {showKey ? <HideIcon fontSize="small" /> : <ShowIcon fontSize="small" />}
                    </IconButton>
                    <Tooltip title="Copy">
                      <IconButton size="small" onClick={() => copy(apiKey, 'API key copied')}>
                        <CopyIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ),
              }}
            />
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={() => genMutation.mutate()}
              disabled={genMutation.isPending}
              sx={{ whiteSpace: 'nowrap' }}
            >
              Regenerate
            </Button>
          </Stack>
        ) : (
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              You don't have an API key yet. Generate one to start using the REST API.
            </Typography>
            <Button variant="contained" startIcon={<ApiIcon />} onClick={() => genMutation.mutate()} disabled={genMutation.isPending}>
              Generate API Key
            </Button>
          </Box>
        )}
        <Alert severity="warning" sx={{ mt: 2 }}>
          Keep this key secret. Regenerating it immediately invalidates the previous key.
        </Alert>
      </Paper>

      {/* Sender numbers */}
      <Paper sx={{ p: 3, borderRadius: 3, mb: 3 }}>
        <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Sender Numbers</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Use one of these connected numbers as the <code>from</code> value (without a leading "+").
        </Typography>
        {connected.length === 0 ? (
          <Alert severity="info">
            No connected QR devices. Connect one in "Add WhatsApp by QR" to send via the API.
          </Alert>
        ) : (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {connected.map((d) => (
              <Chip
                key={d.uniqueId}
                label={`${d.title || 'Device'}: ${d.number}`}
                onClick={() => { setFrom(d.number); copy(d.number, 'Number copied'); }}
                sx={{ cursor: 'pointer', fontWeight: 600 }}
              />
            ))}
          </Stack>
        )}
      </Paper>

      {/* Test sender */}
      <Paper sx={{ p: 3, borderRadius: 3, mb: 3 }}>
        <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Try It: Send a Test Message</Typography>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <FormControl size="small" fullWidth>
              <InputLabel>From (sender)</InputLabel>
              <Select value={from} label="From (sender)" onChange={(e) => setFrom(e.target.value)}>
                {connected.length === 0 && <MenuItem value="" disabled>No connected devices</MenuItem>}
                {connected.map((d) => (
                  <MenuItem key={d.uniqueId} value={d.number}>{d.number} ({d.title || 'Device'})</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              size="small"
              fullWidth
              label="To (recipient)"
              placeholder="919876543210"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>Type</InputLabel>
              <Select value={messageType} label="Type" onChange={(e) => setMessageType(e.target.value as any)}>
                {MESSAGE_TYPES.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </Select>
            </FormControl>
          </Stack>

          {messageType === 'text' ? (
            <TextField
              size="small"
              fullWidth
              multiline
              rows={2}
              label="Message text"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          ) : messageType === 'location' ? (
            <Alert severity="info">
              Location sends need <code>lat</code>, <code>long</code> and optional <code>title</code>.
              Use the code samples below for location payloads.
            </Alert>
          ) : (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                size="small"
                fullWidth
                label="Media URL"
                placeholder="https://example.com/file"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
              />
              <TextField
                size="small"
                fullWidth
                label="Caption (optional)"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
            </Stack>
          )}

          <Box>
            <Button
              variant="contained"
              startIcon={sendMutation.isPending ? <CircularProgress size={16} color="inherit" /> : <SendIcon />}
              onClick={handleTestSend}
              disabled={sendMutation.isPending || messageType === 'location'}
            >
              Send Test Message
            </Button>
          </Box>

          {testResult && (
            <Paper
              variant="outlined"
              sx={{ p: 2, bgcolor: 'grey.900', color: 'grey.100', fontFamily: 'monospace', fontSize: 12, whiteSpace: 'pre-wrap', overflow: 'auto', maxHeight: 260 }}
            >
              {JSON.stringify(testResult, null, 2)}
            </Paper>
          )}
        </Stack>
      </Paper>

      {/* Code samples */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
        <Box sx={{ px: 3, pt: 2 }}>
          <Typography variant="h6" fontWeight={700}>Code Samples</Typography>
          <Typography variant="body2" color="text.secondary">
            Copy a snippet — it reflects the values from the form above.
          </Typography>
        </Box>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2 }}>
          {samples.map((s) => <Tab key={s.label} label={s.label} />)}
        </Tabs>
        <Divider />
        <Box sx={{ position: 'relative' }}>
          <Tooltip title="Copy snippet">
            <IconButton
              size="small"
              onClick={() => copy(samples[tab].code, 'Snippet copied')}
              sx={{ position: 'absolute', top: 8, right: 8, color: 'grey.400', zIndex: 1 }}
            >
              <CopyIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Box
            component="pre"
            sx={{ m: 0, p: 3, bgcolor: 'grey.900', color: 'grey.100', fontFamily: 'monospace', fontSize: 12.5, overflow: 'auto', maxHeight: 380 }}
          >
            {samples[tab].code}
          </Box>
        </Box>
      </Paper>

      {/* Endpoint reference */}
      <Paper sx={{ p: 3, borderRadius: 3, mt: 3 }}>
        <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Endpoint</Typography>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
          <Chip label="POST / GET" color="primary" size="small" />
          <Typography sx={{ fontFamily: 'monospace', fontSize: 13, wordBreak: 'break-all' }}>{endpoint}</Typography>
          <IconButton size="small" onClick={() => copy(endpoint, 'Endpoint copied')}>
            <CopyIcon fontSize="small" />
          </IconButton>
        </Stack>
        <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>Parameters</Typography>
        <Box component="ul" sx={{ pl: 3, m: 0, '& li': { fontSize: 13, mb: 0.5 } }}>
          <li><b>token</b> — your API key (above)</li>
          <li><b>from</b> — a connected sender number (no leading "+")</li>
          <li><b>to</b> — recipient number with country code</li>
          <li><b>messageType</b> — text | image | video | audio | document | location</li>
          <li><b>text</b> — required for <code>text</code></li>
          <li><b>url</b>, <b>caption</b> — for media types</li>
          <li><b>lat</b>, <b>long</b>, <b>title</b> — for <code>location</code></li>
        </Box>
      </Paper>
    </Box>
  );
};

export default RestApi;
