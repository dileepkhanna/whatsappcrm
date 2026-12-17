import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, Grid, Stack,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Chip, Switch, FormControl, InputLabel, Select, MenuItem,
  TextField, Divider, Alert, Tooltip, InputAdornment, FormControlLabel,
  Accordion, AccordionSummary, AccordionDetails,
} from '@mui/material';
import {
  Add as AddIcon, Delete as DeleteIcon, Phone as PhoneIcon,
  Upload as UploadIcon, Download as DownloadIcon, ContentCopy as CopyIcon,
  Autorenew as RegenIcon, CampaignOutlined as CampaignIcon,
  Article as TranscriptIcon, Save as SaveIcon, ExpandMore as ExpandMoreIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';

// ── API surface ────────────────────────────────────────────────────────────────
const leadAPI = {
  getSettings: () => client.get('/api/wa_call/lead/settings'),
  saveSettings: (d: any) => client.post('/api/wa_call/lead/settings', d),
  fetchVoices: (apiKey: string, provider: string) =>
    client.post('/api/wa_call/fetch_voices', { apiKey, provider }),
  regenToken: () => client.post('/api/wa_call/lead/regen_token'),
  getFlows: () => client.get('/api/wa_call/get_flows'),
  listLeads: () => client.get('/api/wa_call/lead/list'),
  addLead: (d: any) => client.post('/api/wa_call/lead/add', d),
  callLead: (id: number) => client.post('/api/wa_call/lead/call', { id }),
  delLead: (id: number) => client.post('/api/wa_call/lead/delete', { id }),
  upload: (form: FormData) =>
    client.post('/api/wa_call/lead/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } }),
  testSheet: (sheet_url: string) => client.post('/api/wa_call/lead/sheet_test', { sheet_url }),
  importNow: (from_start: boolean) => client.post('/api/wa_call/lead/sheet_import_now', { from_start }),
};

const PINK = '#ec4899';
const PINK_DARK = '#db2777';

const statusColor = (s: string): any => {
  switch (s) {
    case 'completed': return 'success';
    case 'calling': return 'info';
    case 'error':
    case 'no_permission':
    case 'timeout': return 'error';
    default: return 'default';
  }
};

const LeadAutoCall = () => {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', mobile: '', email: '' });
  const [transcriptLead, setTranscriptLead] = useState<any>(null);
  const [sheetTest, setSheetTest] = useState<any>(null);
  const [voices, setVoices] = useState<any[]>([]);
  const [loadingVoices, setLoadingVoices] = useState(false);

  // local editable settings state
  const [local, setLocal] = useState<any>(null);

  const { data: settingsRes, isLoading: settingsLoading } = useQuery({
    queryKey: ['leadSettings'],
    queryFn: leadAPI.getSettings,
    refetchInterval: 15000, // keep the auto-poll status fresh
  });

  // Seed local editable state once settings arrive (React Query v5 has no onSuccess).
  useEffect(() => {
    const s = settingsRes?.data?.data;
    if (s && !local) setLocal(s);
  }, [settingsRes, local]);
  const { data: flowRes } = useQuery({ queryKey: ['waCallFlows'], queryFn: leadAPI.getFlows });
  const { data: leadsRes, isLoading: leadsLoading } = useQuery({
    queryKey: ['leads'],
    queryFn: leadAPI.listLeads,
    refetchInterval: 8000, // live-refresh so call status/transcript update as calls run
  });

  const settings = local || settingsRes?.data?.data || {};
  // Poll-status fields always come from the freshest server response (not the
  // locally-edited copy), so the "last checked" line stays live.
  const serverSettings = settingsRes?.data?.data || {};
  const lastPoll = serverSettings.sheet_last_poll;
  const lastResult = serverSettings.sheet_last_result;
  const flows: any[] = flowRes?.data?.data || flowRes?.data || [];
  const leads: any[] = leadsRes?.data?.data || [];

  const webhookUrl = useMemo(() => {
    if (!settings?.uid || !settings?.webhook_token) return '';
    return `${window.location.origin}/api/wa_call/lead_hook/${settings.uid}/${settings.webhook_token}`;
  }, [settings?.uid, settings?.webhook_token]);

  // ── mutations ──────────────────────────────────────────────────────────────
  const saveSettings = useMutation({
    mutationFn: leadAPI.saveSettings,
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success('Settings saved');
        // Adopt the authoritative saved row so the form reflects what's in the DB.
        if (res.data?.data) setLocal(res.data.data);
        qc.invalidateQueries({ queryKey: ['leadSettings'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
    onError: (err: any) => {
      const status = err?.response?.status;
      if (status === 404) {
        toast.error('Endpoint not found (404) — restart the backend so the new routes load.');
      } else if (status) {
        toast.error(`Save failed (${status}): ${err?.response?.data?.msg || err?.message || ''}`);
      } else {
        toast.error(err?.message || 'Something went wrong');
      }
    },
  });

  const regen = useMutation({
    mutationFn: leadAPI.regenToken,
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success('Webhook URL regenerated');
        setLocal((p: any) => ({ ...p, webhook_token: res.data.token }));
        qc.invalidateQueries({ queryKey: ['leadSettings'] });
      }
    },
  });

  const addLead = useMutation({
    mutationFn: leadAPI.addLead,
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success('Lead added');
        setAddOpen(false);
        setAddForm({ name: '', mobile: '', email: '' });
        qc.invalidateQueries({ queryKey: ['leads'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
  });

  const callLead = useMutation({
    mutationFn: (id: number) => leadAPI.callLead(id),
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success(res.data.msg || 'Call started');
        qc.invalidateQueries({ queryKey: ['leads'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
  });

  const delLead = useMutation({
    mutationFn: (id: number) => leadAPI.delLead(id),
    onSuccess: () => { toast.success('Lead deleted'); qc.invalidateQueries({ queryKey: ['leads'] }); },
  });

  const upload = useMutation({
    mutationFn: leadAPI.upload,
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success(res.data.msg || 'Imported');
        qc.invalidateQueries({ queryKey: ['leads'] });
      } else toast.error(res.data?.msg || 'Upload failed');
    },
    onError: () => toast.error('Upload failed'),
  });

  const testSheet = useMutation({
    mutationFn: () => leadAPI.testSheet(settings.sheet_url || ''),
    onSuccess: (res: any) => {
      setSheetTest(res.data);
      if (res.data?.success) toast.success('Sheet is readable');
      else toast.error(res.data?.msg || 'Sheet not reachable');
    },
    onError: () => { setSheetTest({ success: false, msg: 'Request failed' }); toast.error('Test failed'); },
  });

  const importNow = useMutation({
    mutationFn: (fromStart: boolean) => leadAPI.importNow(fromStart),
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success(res.data.msg || 'Imported');
        qc.invalidateQueries({ queryKey: ['leads'] });
      } else toast.error(res.data?.msg || 'Import failed');
    },
    onError: () => toast.error('Import failed'),
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const form = new FormData();
    form.append('file', f);
    upload.mutate(form);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleExport = async () => {
    try {
      const token = localStorage.getItem('wacrm_token');
      const res = await fetch(`${client.defaults.baseURL || ''}/api/wa_call/lead/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'leads.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed');
    }
  };

  const copyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    toast.success('Webhook URL copied');
  };

  const patchLocal = (patch: any) => setLocal((p: any) => ({ ...(p || {}), ...patch }));

  const persist = () => {
    saveSettings.mutate({
      auto_call: settings.auto_call ? 1 : 0,
      flow_id: settings.flow_id || null,
      permission_text: settings.permission_text || '',
      sheet_enabled: settings.sheet_enabled ? 1 : 0,
      sheet_url: settings.sheet_url || '',
      sheet_poll_minutes: settings.sheet_poll_minutes || 5,
    });
  };

  // Load available voices for the selected provider using the entered key.
  const loadVoices = async () => {
    const provider = settings.voice_provider || 'elevenlabs';
    const key = provider === 'elevenlabs' ? (settings.eleven_api_key || '') : (settings.gemini_api_key || '');
    setLoadingVoices(true);
    try {
      const res = await leadAPI.fetchVoices((key || '').trim(), provider);
      const list = res.data?.voices || res.data?.data?.voices || res.data?.data || [];
      if (Array.isArray(list) && list.length) {
        setVoices(list);
        toast.success(`Loaded ${list.length} voices`);
      } else {
        toast.error(res.data?.msg || 'No voices found — check your API key');
      }
    } catch {
      toast.error('Failed to load voices');
    } finally {
      setLoadingVoices(false);
    }
  };

  // Save the GLOBAL AI-calling API keys once — every flow reuses them.
  const saveKeys = () => {
    saveSettings.mutate({
      voice_provider: settings.voice_provider || 'elevenlabs',
      eleven_api_key: settings.eleven_api_key || '',
      openrouter_api_key: settings.openrouter_api_key || '',
      openrouter_model: settings.openrouter_model || '',
      gemini_api_key: settings.gemini_api_key || '',
      default_voice_id: settings.default_voice_id || '',
      default_language: settings.default_language || 'en',
    });
  };

  if (settingsLoading && !local) return <PageLoader subtitle="Loading Lead Auto-Call…" />;

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ width: 42, height: 42, borderRadius: 2, bgcolor: '#fce7f3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CampaignIcon sx={{ color: PINK, fontSize: 24 }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight={700}>Lead Auto-Call</Typography>
            <Typography variant="body2" color="text.secondary">
              Capture leads from ad campaigns and let the AI bot call them automatically
            </Typography>
          </Box>
        </Box>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleExport} sx={{ textTransform: 'none' }}>
            Export CSV
          </Button>
          <Button variant="outlined" startIcon={<UploadIcon />} onClick={() => fileRef.current?.click()}
            disabled={upload.isPending} sx={{ textTransform: 'none' }}>
            {upload.isPending ? 'Uploading…' : 'Upload CSV'}
          </Button>
          <input ref={fileRef} type="file" accept=".csv" hidden onChange={handleFile} />
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAddOpen(true)}
            sx={{ bgcolor: PINK, '&:hover': { bgcolor: PINK_DARK }, textTransform: 'none', fontWeight: 600 }}>
            Add Lead
          </Button>
        </Stack>
      </Box>

      {/* How it works — 3 simple steps */}
      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        <strong>3 steps:</strong> 1) Turn on auto-call and pick a flow below. 2) Add leads (button above) or connect a source. 3) Each lead gets a WhatsApp “can we call you?” message — when they tap <strong>Allow</strong>, the AI calls them.
      </Alert>

      {/* ── One-time API Keys — saved once, used by every call flow ── */}
      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, mb: 3, bgcolor: '#fafafa' }}>
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          AI Calling API Keys <Typography component="span" variant="caption" color="text.secondary">(set once — used by all call flows)</Typography>
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Voice provider</InputLabel>
              <Select label="Voice provider" value={settings.voice_provider || 'elevenlabs'}
                onChange={(e) => patchLocal({ voice_provider: e.target.value })}>
                <MenuItem value="elevenlabs">ElevenLabs</MenuItem>
                <MenuItem value="gemini">Google Gemini (free)</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Language</InputLabel>
              <Select label="Language" value={settings.default_language || 'en'}
                onChange={(e) => patchLocal({ default_language: e.target.value })}>
                <MenuItem value="en">English</MenuItem>
                <MenuItem value="te">Telugu</MenuItem>
                <MenuItem value="hi">Hindi</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField fullWidth size="small" type="password" label="ElevenLabs API Key"
              value={settings.eleven_api_key || ''} placeholder="sk_..."
              onChange={(e) => patchLocal({ eleven_api_key: e.target.value })} />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            {voices.length > 0 ? (
              <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Voice</InputLabel>
                  <Select label="Voice" value={settings.default_voice_id || ''}
                    onChange={(e) => patchLocal({ default_voice_id: e.target.value })}>
                    {voices.map((v: any) => (
                      <MenuItem key={v.voice_id || v.id} value={v.voice_id || v.id}>{v.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Tooltip title="Reload voices">
                  <IconButton size="small" onClick={loadVoices} disabled={loadingVoices}>
                    {loadingVoices ? <CircularProgress size={16} /> : <RegenIcon fontSize="small" />}
                  </IconButton>
                </Tooltip>
              </Box>
            ) : (
              <Button fullWidth variant="outlined" onClick={loadVoices} disabled={loadingVoices}
                sx={{ textTransform: 'none', height: 40 }}>
                {loadingVoices ? <CircularProgress size={16} /> : 'Load Voices'}
              </Button>
            )}
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <TextField fullWidth size="small" type="password" label="OpenRouter API Key (AI brain)"
              value={settings.openrouter_api_key || ''} placeholder="sk-or-..."
              onChange={(e) => patchLocal({ openrouter_api_key: e.target.value })} />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth size="small">
              <InputLabel>OpenRouter Model</InputLabel>
              <Select label="OpenRouter Model"
                value={settings.openrouter_model || 'google/gemini-2.0-flash-exp:free'}
                onChange={(e) => patchLocal({ openrouter_model: e.target.value })}>
                <MenuItem value="google/gemini-2.0-flash-exp:free">Gemini 2.0 Flash (free · best for Telugu)</MenuItem>
                <MenuItem value="meta-llama/llama-3.3-70b-instruct:free">Llama 3.3 70B (free)</MenuItem>
                <MenuItem value="deepseek/deepseek-chat-v3-0324:free">DeepSeek Chat v3 (free)</MenuItem>
                <MenuItem value="google/gemini-2.0-flash-001">Gemini 2.0 Flash (paid · most reliable)</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <TextField fullWidth size="small" type="password" label="Gemini API Key (optional voice/brain)"
              value={settings.gemini_api_key || ''} placeholder="AI..."
              onChange={(e) => patchLocal({ gemini_api_key: e.target.value })} />
          </Grid>
        </Grid>
        <Box sx={{ mt: 2 }}>
          <Button variant="contained" startIcon={<SaveIcon />} onClick={saveKeys}
            disabled={saveSettings.isPending}
            sx={{ bgcolor: PINK, '&:hover': { bgcolor: PINK_DARK }, textTransform: 'none', fontWeight: 600 }}>
            {saveSettings.isPending ? <CircularProgress size={18} color="inherit" /> : 'Save API Keys'}
          </Button>
          <Typography variant="caption" color="text.secondary" sx={{ ml: 2 }}>
            Enter keys once, click Load Voices, pick a voice, then Save.
          </Typography>
        </Box>
      </Paper>

      <Grid container spacing={3}>
        {/* ── Settings column ── */}
        <Grid item xs={12} md={5}>
          {/* ONE simple settings card */}
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, mb: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} gutterBottom>Settings</Typography>

            <FormControlLabel
              control={
                <Switch checked={!!settings.auto_call}
                  onChange={(e) => patchLocal({ auto_call: e.target.checked ? 1 : 0 })} />
              }
              label="Auto-call new leads"
              sx={{ mb: 1.5, display: 'block' }}
            />

            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
              <InputLabel>Call flow</InputLabel>
              <Select
                value={settings.flow_id || ''} label="Call flow"
                onChange={(e) => patchLocal({ flow_id: e.target.value })}>
                {flows.length === 0
                  ? <MenuItem disabled>No call flows — create one first</MenuItem>
                  : flows.map((f: any) => <MenuItem key={f.flow_id} value={f.flow_id}>{f.name}</MenuItem>)
                }
              </Select>
            </FormControl>

            <TextField
              label="Message asking permission to call" size="small" fullWidth multiline minRows={2}
              placeholder="May we call you to help with your enquiry?"
              value={settings.permission_text || ''}
              onChange={(e) => patchLocal({ permission_text: e.target.value })}
              sx={{ mb: 2 }}
            />

            <Button variant="contained" startIcon={<SaveIcon />} onClick={persist} fullWidth
              disabled={saveSettings.isPending}
              sx={{ bgcolor: PINK, '&:hover': { bgcolor: PINK_DARK }, textTransform: 'none', fontWeight: 600 }}>
              {saveSettings.isPending ? <CircularProgress size={18} color="inherit" /> : 'Save'}
            </Button>
          </Paper>

          {/* Advanced: automatic lead sources, tucked away to keep things simple */}
          <Accordion variant="outlined" sx={{ borderRadius: 3, '&:before': { display: 'none' }, overflow: 'hidden' }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="subtitle2" fontWeight={700}>Automatic lead sources (optional)</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Skip this if you only add leads manually or by uploading a CSV.
              </Typography>

              {/* Webhook */}
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>Webhook URL</Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                Paste this into Meta/Google Lead Ads, Zapier or Make to capture leads instantly.
              </Typography>
              <TextField
                value={webhookUrl} size="small" fullWidth sx={{ mb: 3 }} InputProps={{
                  readOnly: true,
                  endAdornment: (
                    <InputAdornment position="end">
                      <Tooltip title="Copy"><IconButton size="small" onClick={copyWebhook}><CopyIcon fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Regenerate"><IconButton size="small" onClick={() => regen.mutate()}><RegenIcon fontSize="small" /></IconButton></Tooltip>
                    </InputAdornment>
                  ),
                }}
              />

              {/* Google Sheet */}
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>Google Sheet (auto-poll)</Typography>
              <FormControlLabel
                control={
                  <Switch checked={!!settings.sheet_enabled}
                    onChange={(e) => patchLocal({ sheet_enabled: e.target.checked ? 1 : 0 })} />
                }
                label="Poll a published Google Sheet"
                sx={{ mb: 1 }}
              />
            <TextField
              label="Published sheet CSV URL" size="small" fullWidth
              placeholder="File → Share → Publish to web → CSV"
              value={settings.sheet_url || ''}
              onChange={(e) => patchLocal({ sheet_url: e.target.value })}
              sx={{ mb: 1.5 }}
            />
            <Typography variant="caption" color="text.secondary">
              We check for new rows every minute. Columns named name / phone (or mobile) / email are mapped automatically.
              The sheet must be shared as "Anyone with the link → Viewer".
            </Typography>

            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1.5 }}>
              <Button variant="outlined" startIcon={<SaveIcon />} onClick={persist} size="small" sx={{ textTransform: 'none' }}>
                Save
              </Button>
              <Button variant="outlined" size="small" onClick={() => testSheet.mutate()}
                disabled={testSheet.isPending || !settings.sheet_url} sx={{ textTransform: 'none' }}>
                {testSheet.isPending ? 'Testing…' : 'Test connection'}
              </Button>
              <Button variant="outlined" size="small" onClick={() => importNow.mutate(false)}
                disabled={importNow.isPending || !settings.sheet_url} sx={{ textTransform: 'none' }}>
                Import new rows
              </Button>
              <Button variant="text" size="small" color="secondary" onClick={() => importNow.mutate(true)}
                disabled={importNow.isPending || !settings.sheet_url} sx={{ textTransform: 'none' }}>
                Import all rows
              </Button>
            </Stack>

            {sheetTest && (
              <Alert severity={sheetTest.success ? 'success' : 'error'} sx={{ mt: 1.5, borderRadius: 2 }}>
                {sheetTest.msg}
                {sheetTest.columns && (
                  <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
                    Columns: {sheetTest.columns.join(', ')}
                  </Typography>
                )}
              </Alert>
            )}

            {/* Auto-poll status — shows whether the background poller is running */}
            {settings.sheet_enabled ? (
              <Alert severity={lastPoll ? 'success' : 'warning'} sx={{ mt: 1.5, borderRadius: 2 }}>
                {lastPoll
                  ? <>Auto-poll is ON. Last check: {new Date(lastPoll).toLocaleTimeString()} — {lastResult || '—'}.</>
                  : <>Auto-poll is ON but hasn’t run yet. It checks every 30s (make sure the server is running and you clicked Save).</>}
              </Alert>
            ) : (
              <Alert severity="info" sx={{ mt: 1.5, borderRadius: 2 }}>
                Auto-poll is OFF. Turn on the switch above and click Save to auto-import new sheet rows every 30s.
              </Alert>
            )}

            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1.5 }}>
              Tip: "Import new rows" only adds rows added since the last check. Use "Import all rows" to pull every current row (useful for a first test).
            </Typography>
            </AccordionDetails>
          </Accordion>
        </Grid>

        {/* ── Leads table column ── */}
        <Grid item xs={12} md={7}>
          <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
            <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle1" fontWeight={700}>Leads ({leads.length})</Typography>
            </Box>
            <Divider />
            {leadsLoading ? (
              <Box sx={{ p: 4 }}><PageLoader inline subtitle="Loading leads…" /></Box>
            ) : leads.length === 0 ? (
              <Box sx={{ p: 6, textAlign: 'center' }}>
                <PhoneIcon sx={{ fontSize: 48, color: '#fbcfe8', mb: 1.5 }} />
                <Typography fontWeight={600} gutterBottom>No leads yet</Typography>
                <Typography variant="body2" color="text.secondary">
                  Add a lead, upload a CSV, or connect the webhook / sheet to start capturing leads.
                </Typography>
              </Box>
            ) : (
              <TableContainer sx={{ maxHeight: 560 }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      {['Name', 'Mobile', 'Source', 'Status', 'Call', 'Actions'].map((h) => (
                        <TableCell key={h} sx={{ fontWeight: 600, fontSize: 12 }}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {leads.map((l: any) => (
                      <TableRow key={l.id} hover>
                        <TableCell>{l.name || <em style={{ color: '#999' }}>—</em>}</TableCell>
                        <TableCell>{l.mobile}</TableCell>
                        <TableCell><Chip label={l.source || 'manual'} size="small" variant="outlined" /></TableCell>
                        <TableCell>
                          <Chip label={l.status || 'new'} size="small" color={statusColor(l.status)} />
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" color="text.secondary">
                            {l.call_status || 'pending'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5}>
                            <Tooltip title="Call now">
                              <IconButton size="small" onClick={() => callLead.mutate(l.id)} sx={{ color: PINK }}>
                                <PhoneIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            {(l.transcript?.length > 0) && (
                              <Tooltip title="View conversation">
                                <IconButton size="small" onClick={() => setTranscriptLead(l)}>
                                  <TranscriptIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                            <Tooltip title="Delete">
                              <IconButton size="small" onClick={() => delLead.mutate(l.id)} sx={{ color: '#ef5350' }}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Add lead dialog */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Add Lead</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '16px !important' }}>
          <TextField label="Name" value={addForm.name} size="small" fullWidth
            onChange={(e) => setAddForm((p) => ({ ...p, name: e.target.value }))} />
          <TextField label="Mobile (with country code)" value={addForm.mobile} size="small" fullWidth
            placeholder="e.g. 919876543210"
            onChange={(e) => setAddForm((p) => ({ ...p, mobile: e.target.value }))} />
          <TextField label="Email (optional)" value={addForm.email} size="small" fullWidth
            onChange={(e) => setAddForm((p) => ({ ...p, email: e.target.value }))} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={() => setAddOpen(false)} variant="outlined" sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button onClick={() => addLead.mutate(addForm)} variant="contained"
            disabled={addLead.isPending || !addForm.mobile}
            sx={{ bgcolor: PINK, '&:hover': { bgcolor: PINK_DARK }, textTransform: 'none', fontWeight: 600 }}>
            {addLead.isPending ? <CircularProgress size={18} color="inherit" /> : 'Add Lead'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Transcript dialog */}
      <Dialog open={!!transcriptLead} onClose={() => setTranscriptLead(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>
          Conversation — {transcriptLead?.name || transcriptLead?.mobile}
        </DialogTitle>
        <DialogContent dividers>
          {(transcriptLead?.transcript || []).length === 0 ? (
            <Typography color="text.secondary">No conversation recorded yet.</Typography>
          ) : (
            <Stack spacing={1.5}>
              {transcriptLead.transcript.map((t: any, i: number) => {
                const role = t.role || t.speaker || 'ai';
                const isCustomer = /cust|user|caller/i.test(role);
                return (
                  <Box key={i} sx={{ display: 'flex', justifyContent: isCustomer ? 'flex-start' : 'flex-end' }}>
                    <Box sx={{
                      maxWidth: '80%', px: 1.5, py: 1, borderRadius: 2,
                      bgcolor: isCustomer ? '#f1f5f9' : '#fce7f3',
                    }}>
                      <Typography variant="caption" fontWeight={700} color={isCustomer ? 'text.secondary' : PINK}>
                        {isCustomer ? 'Customer' : 'AI'}
                      </Typography>
                      <Typography variant="body2">{t.text || t.message || ''}</Typography>
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setTranscriptLead(null)} variant="outlined" sx={{ textTransform: 'none' }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default LeadAutoCall;
