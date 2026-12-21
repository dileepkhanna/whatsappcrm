import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box, Paper, Typography, Button, TextField, MenuItem, IconButton, Chip, Tooltip, Drawer,
  Dialog, DialogTitle, DialogContent, DialogActions, Alert, CircularProgress, Stepper, Step,
  StepButton, Skeleton, Divider, useTheme, alpha,
} from '@mui/material';
import { keyframes } from '@mui/system';
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Call as CallIcon,
  SmartToy as BotIcon, ContentCopy as CopyIcon, Close as CloseIcon, CallEnd as CallEndIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  voiceCallAPI, type VcAgent, type VcLang, type VcCall, type VcTranscriptLine,
} from '../../api/voiceCall.service';
import { PageHeader, NotAllowed, LANG_LABEL, fmtDuration, useVcLiveRefresh, PAGE_SX, SHOW_EMPTY_OPTION } from './shared';

// ─── form ─────────────────────────────────────────────────────────────────────
const emptyForm = {
  agent_id: '',
  name: '',
  business_context: '',
  goal: 'Find out whether the person is interested and collect their requirements.',
  questionsText: '',
  greeting_en: '',
  greeting_te: '',
  default_language: 'en' as VcLang,
  tone: 'friendly and professional',
  max_duration_sec: 300,
};
type Form = typeof emptyForm;

const STEPS = ['Business', 'Goal', 'Questions', 'Greetings'] as const;

const toPayload = (f: Form) => ({
  ...f,
  max_duration_sec: Number(f.max_duration_sec) || 300,
  questions: f.questionsText.split('\n').map((q) => q.trim()).filter(Boolean),
});

// ─── call states ──────────────────────────────────────────────────────────────
type CallPhase = 'dialing' | 'ringing' | 'connected' | 'ended';
const ENDED = ['completed', 'busy', 'no-answer', 'failed', 'canceled'];

const phaseOf = (status?: string): CallPhase => {
  if (!status) return 'dialing';
  if (ENDED.includes(status)) return 'ended';
  if (status === 'in-progress' || status === 'answered') return 'connected';
  if (status === 'ringing') return 'ringing';
  return 'dialing';
};

const ring = keyframes`
  0% { transform: scale(1); opacity: .55; }
  100% { transform: scale(1.9); opacity: 0; }
`;
const shake = keyframes`
  0%, 100% { transform: rotate(0); }
  20% { transform: rotate(-14deg); }
  40% { transform: rotate(14deg); }
  60% { transform: rotate(-10deg); }
  80% { transform: rotate(10deg); }
`;
const bars = keyframes`
  0%, 100% { height: 6px; }
  50% { height: 22px; }
`;

const PHASE_META: Record<CallPhase, { label: string; hint: string }> = {
  dialing: { label: 'Dialing…', hint: 'Placing the call to your phone' },
  ringing: { label: 'Ringing', hint: 'Pick up your phone' },
  connected: { label: 'Connected', hint: 'Talk to the agent. The transcript updates live.' },
  ended: { label: 'Call ended', hint: '' },
};

const CallOrb = ({ phase, failed }: { phase: CallPhase; failed: boolean }) => {
  const theme = useTheme();
  const color =
    phase === 'ended'
      ? failed ? theme.palette.error.main : theme.palette.text.disabled
      : phase === 'connected' ? theme.palette.success.main : theme.palette.primary.main;
  return (
    <Box sx={{ position: 'relative', width: 84, height: 84, mx: 'auto', my: 1 }}>
      {(phase === 'dialing' || phase === 'ringing') && [0, 1].map((i) => (
        <Box key={i} sx={{
          position: 'absolute', inset: 0, borderRadius: '50%', border: `2px solid ${color}`,
          animation: `${ring} 1.8s ease-out ${i * 0.9}s infinite`,
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }} />
      ))}
      <Box sx={{
        position: 'absolute', inset: 8, borderRadius: '50%', bgcolor: alpha(color, 0.15), color,
        display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all .3s',
      }}>
        {phase === 'connected' ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '3px', height: 24 }} aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <Box key={i} sx={{
                width: 4, borderRadius: 2, bgcolor: color, height: 6,
                animation: `${bars} 0.9s ease-in-out ${i * 0.12}s infinite`,
                '@media (prefers-reduced-motion: reduce)': { animation: 'none', height: 14 },
              }} />
            ))}
          </Box>
        ) : phase === 'ended' ? (
          <CallEndIcon sx={{ fontSize: 30 }} />
        ) : (
          <CallIcon sx={{
            fontSize: 30,
            animation: phase === 'ringing' ? `${shake} 1s ease-in-out infinite` : 'none',
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          }} />
        )}
      </Box>
    </Box>
  );
};

const Transcript = ({ lines }: { lines: VcTranscriptLine[] }) => {
  const theme = useTheme();
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [lines.length]);
  return (
    <Box
      role="log" aria-live="polite" aria-label="Call transcript"
      sx={{ maxHeight: 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1, p: 1.5,
        borderRadius: 2, bgcolor: alpha(theme.palette.text.primary, 0.04) }}
    >
      {lines.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
          The conversation will appear here once the call connects.
        </Typography>
      )}
      {lines.map((l, i) => {
        const ai = l.role === 'assistant';
        return (
          <Box key={i} sx={{ alignSelf: ai ? 'flex-start' : 'flex-end', maxWidth: '85%' }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: ai ? 'left' : 'right' }}>
              {ai ? 'AI agent' : 'You'}
            </Typography>
            <Box sx={{
              px: 1.5, py: 0.75, borderRadius: 2, fontSize: 14, whiteSpace: 'pre-wrap',
              bgcolor: ai ? alpha(theme.palette.primary.main, 0.14) : alpha(theme.palette.success.main, 0.18),
              color: 'text.primary',
            }}>
              {l.text}
            </Box>
          </Box>
        );
      })}
      <div ref={endRef} />
    </Box>
  );
};

// ─── test call dialog ─────────────────────────────────────────────────────────
const TestCallDialog = ({ agent, onClose }: { agent: VcAgent | null; onClose: () => void }) => {
  const [lang, setLang] = useState<VcLang | ''>('');
  const [callId, setCallId] = useState<string | null>(null);
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (agent) { setLang(''); setCallId(null); setPhone(''); }
  }, [agent]);

  const start = useMutation({
    mutationFn: () => (phone.trim()
      ? voiceCallAPI.testCall(agent!.agent_id, lang, phone.trim())
      : voiceCallAPI.testCall(agent!.agent_id, lang)),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success(res.data.msg);
        setCallId(res.data.call_id);
      } else toast.error(res.data?.msg || 'Failed');
    },
    onError: () => toast.error('Something went wrong'),
  });

  const { data } = useQuery({
    queryKey: ['vc-test-call', callId],
    queryFn: () => voiceCallAPI.getCall(callId!),
    enabled: !!callId,
    refetchInterval: (q) => {
      const c = (q.state.data as any)?.data?.data as VcCall | undefined;
      return c && phaseOf(c.status) === 'ended' && c.billed_minutes != null ? false : 2000;
    },
  });
  const call = data?.data?.data as (VcCall & { transcript: VcTranscriptLine[] }) | undefined;
  const phase = phaseOf(call?.status);
  const failed = !!call && ['failed', 'busy', 'no-answer', 'canceled'].includes(call.status);
  const lines: VcTranscriptLine[] = Array.isArray(call?.transcript) ? call!.transcript : [];

  // The call row is only marked finished by Twilio's status callback. Warn if nothing happens.
  const [stalled, setStalled] = useState(false);
  useEffect(() => {
    setStalled(false);
    if (!callId || phase !== 'dialing') return;
    const t = setTimeout(() => setStalled(true), 45000);
    return () => clearTimeout(t);
  }, [callId, phase]);

  const meta = PHASE_META[phase];
  const endedText = call
    ? call.status === 'completed' ? `Call finished${call.duration_sec ? ` (${fmtDuration(call.duration_sec)})` : ''}`
      : call.status === 'no-answer' ? 'No answer'
      : call.status === 'busy' ? 'Line busy'
      : call.error || 'Call failed'
    : '';

  return (
    <Dialog open={!!agent} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="vc-test-title">
      <DialogTitle id="vc-test-title">Test call: {agent?.name}</DialogTitle>
      <DialogContent>
        {!callId ? (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              The agent calls the mobile number saved in your profile, or the number you type below
              (up to 10 test calls a day). Test calls count toward your minutes.
            </Typography>
            <TextField fullWidth size="small" label="Phone number to call" value={phone} sx={{ mb: 2 }}
              placeholder="Leave empty to use my profile number"
              onChange={(e) => setPhone(e.target.value)}
              helperText="With country code, for example +919876543210. Only call people who agree to receive it." />
            <TextField select fullWidth size="small" label="Language" value={lang} slotProps={SHOW_EMPTY_OPTION}
              onChange={(e) => setLang(e.target.value as VcLang | '')}>
              <MenuItem value="">Let me choose on the call (press 1 or 2)</MenuItem>
              <MenuItem value="en">English</MenuItem>
              <MenuItem value="te">Telugu</MenuItem>
            </TextField>
          </>
        ) : (
          <Box>
            <CallOrb phase={phase} failed={failed} />
            <Typography sx={{ textAlign: 'center', fontWeight: 700 }} aria-live="polite">
              {phase === 'ended' ? endedText : meta.label}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 1.5 }}>
              {phase === 'ended' ? '' : meta.hint}
              {call?.language ? `${meta.hint ? ' · ' : ''}${LANG_LABEL[call.language]}` : ''}
            </Typography>
            {stalled && phase === 'dialing' && (
              <Alert severity="warning" sx={{ mb: 1.5, borderRadius: 2 }}>
                Still waiting for the phone network. If this continues, ask your admin to check the phone provider settings
                and that the server public URL is reachable.
              </Alert>
            )}
            <Transcript lines={lines} />
            {phase === 'ended' && call?.summary && (
              <Alert severity="info" sx={{ mt: 1.5, borderRadius: 2 }}>{call.summary}</Alert>
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{callId ? 'Close' : 'Cancel'}</Button>
        {!callId ? (
          <Button variant="contained" onClick={() => start.mutate()} disabled={start.isPending}
            startIcon={start.isPending ? <CircularProgress size={16} color="inherit" /> : <CallIcon />}>
            {phone.trim() ? 'Call this number' : 'Call me'}
          </Button>
        ) : phase === 'ended' && (
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => setCallId(null)}>
            Call again
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

// ─── editor slide-over ────────────────────────────────────────────────────────
const AgentEditor = ({
  open, initial, onClose, onSaved,
}: { open: boolean; initial: Form; onClose: () => void; onSaved: () => void }) => {
  const theme = useTheme();
  const [form, setForm] = useState<Form>(initial);
  const [step, setStep] = useState(0);
  const [previewLang, setPreviewLang] = useState<VcLang>('en');

  useEffect(() => {
    if (open) { setForm(initial); setStep(0); setPreviewLang(initial.default_language); }
  }, [open, initial]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  // debounced live preview from the server so it always reflects the fixed safety preamble
  const [debounced, setDebounced] = useState(form);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(form), 400);
    return () => clearTimeout(t);
  }, [form]);
  const previewKey = useMemo(() => JSON.stringify([toPayload(debounced), previewLang]), [debounced, previewLang]);
  const { data: prev, isFetching } = useQuery({
    queryKey: ['vc-agent-preview', previewKey],
    queryFn: () => voiceCallAPI.previewAgent({ ...toPayload(debounced), language: previewLang }),
    enabled: open,
    placeholderData: (p) => p,
  });
  const preview = prev?.data?.data as { greeting: string; system_prompt: string } | undefined;

  const save = useMutation({
    mutationFn: () => {
      const payload = toPayload(form);
      return form.agent_id ? voiceCallAPI.updateAgent(payload) : voiceCallAPI.createAgent(payload);
    },
    onSuccess: (res) => {
      if (res.data?.success) { toast.success(res.data.msg); onSaved(); }
      else toast.error(res.data?.msg || 'Failed');
    },
    onError: () => toast.error('Something went wrong'),
  });

  const qCount = form.questionsText.split('\n').filter((q) => q.trim()).length;

  return (
    <Drawer anchor="right" open={open} onClose={onClose}
      slotProps={{ paper: { sx: { width: { xs: '100%', md: 980 }, maxWidth: '100%' } } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2.5, py: 1.5,
          borderBottom: `1px solid ${theme.palette.divider}` }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {form.agent_id ? 'Edit voice agent' : 'New voice agent'}
          </Typography>
          <IconButton onClick={onClose} aria-label="Close editor"><CloseIcon /></IconButton>
        </Box>

        <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: { xs: 'column', md: 'row' }, overflow: 'auto' }}>
          {/* form */}
          <Box sx={{ flex: 1, p: 2.5, minWidth: 0, overflowY: { md: 'auto' } }}>
            <Stepper nonLinear activeStep={step} alternativeLabel sx={{ mb: 3 }}>
              {STEPS.map((s, i) => (
                <Step key={s} completed={i < step}>
                  <StepButton onClick={() => setStep(i)}>{s}</StepButton>
                </Step>
              ))}
            </Stepper>

            <Box sx={{ display: 'grid', gap: 2 }}>
              {step === 0 && (
                <>
                  <TextField label="Agent / business name" value={form.name} onChange={set('name')} required size="small"
                    error={!form.name.trim()} helperText={!form.name.trim() ? 'Required' : 'Spoken as the business the AI calls for'} />
                  <TextField
                    label="Business context" value={form.business_context} onChange={set('business_context')}
                    multiline minRows={6} size="small" slotProps={{ htmlInput: { maxLength: 2000 } }}
                    helperText={`${form.business_context.length}/2000. What you sell, prices, offers, location, hours. The AI only uses facts written here.`}
                  />
                  <TextField label="Tone" value={form.tone} onChange={set('tone')} size="small" />
                </>
              )}
              {step === 1 && (
                <>
                  <TextField label="Goal of the call" value={form.goal} onChange={set('goal')} multiline minRows={3}
                    size="small" slotProps={{ htmlInput: { maxLength: 600 } }} helperText={`${form.goal.length}/600`} />
                  <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                    <TextField select label="Default language" value={form.default_language} onChange={set('default_language')}
                      size="small" helperText="Used when the customer does not choose">
                      <MenuItem value="en">English</MenuItem>
                      <MenuItem value="te">Telugu</MenuItem>
                    </TextField>
                    <TextField label="Max call length (seconds)" type="number" value={form.max_duration_sec}
                      onChange={set('max_duration_sec')} size="small" slotProps={{ htmlInput: { min: 30, max: 900 } }}
                      helperText="30 to 900" />
                  </Box>
                </>
              )}
              {step === 2 && (
                <TextField
                  label="Questions to ask (one per line)" value={form.questionsText} onChange={set('questionsText')}
                  multiline minRows={8} size="small"
                  error={qCount > 10}
                  helperText={qCount > 10 ? 'Only the first 10 are used' : `${qCount}/10. Answers are saved with each call.`}
                />
              )}
              {step === 3 && (
                <>
                  <TextField label="Greeting (English)" value={form.greeting_en} onChange={set('greeting_en')} size="small"
                    multiline minRows={3} helperText="Optional. Use {name} and {business}. Leave empty for the default." />
                  <TextField label="Greeting (Telugu)" value={form.greeting_te} onChange={set('greeting_te')} size="small"
                    multiline minRows={3} helperText="Optional. Use {name} and {business}. Leave empty for the default." />
                </>
              )}
            </Box>
          </Box>

          {/* preview */}
          <Box sx={{ width: { xs: '100%', md: 380 }, flexShrink: 0, p: 2.5,
            borderLeft: { md: `1px solid ${theme.palette.divider}` },
            borderTop: { xs: `1px solid ${theme.palette.divider}`, md: 'none' },
            bgcolor: alpha(theme.palette.text.primary, 0.03), overflowY: { md: 'auto' } }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography sx={{ fontWeight: 700 }}>Live preview</Typography>
              <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                {isFetching && <CircularProgress size={14} />}
                {(['en', 'te'] as VcLang[]).map((l) => (
                  <Chip key={l} size="small" label={l.toUpperCase()} clickable
                    color={previewLang === l ? 'primary' : 'default'}
                    variant={previewLang === l ? 'filled' : 'outlined'} onClick={() => setPreviewLang(l)} />
                ))}
              </Box>
            </Box>
            <Typography variant="caption" color="text.secondary">First thing the caller hears</Typography>
            <Paper variant="outlined" sx={{ p: 1.5, mt: 0.5, mb: 2, borderRadius: 2 }}>
              <Typography variant="body2">{preview?.greeting || <Skeleton width="80%" />}</Typography>
            </Paper>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="caption" color="text.secondary">Instructions sent to the AI</Typography>
              <Tooltip title="Copy">
                <span>
                  <IconButton size="small" disabled={!preview} aria-label="Copy prompt"
                    onClick={() => { navigator.clipboard?.writeText(preview!.system_prompt); toast.success('Copied'); }}>
                    <CopyIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
            <Alert severity="info" sx={{ my: 1, borderRadius: 2, py: 0 }}>
              The first block (safety rules) is fixed and cannot be removed.
            </Alert>
            <Box component="pre" sx={{
              m: 0, p: 1.5, borderRadius: 2, fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', maxHeight: { md: 'none', xs: 280 },
              overflowY: 'auto', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper',
            }}>
              {preview?.system_prompt || 'Loading…'}
            </Box>
          </Box>
        </Box>

        <Divider />
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, p: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button disabled={step === 0} onClick={() => setStep((s) => s - 1)}>Back</Button>
            {step < STEPS.length - 1 && (
              <Button variant="outlined" onClick={() => setStep((s) => s + 1)}>Next</Button>
            )}
            <Button variant="contained" onClick={() => save.mutate()} disabled={save.isPending || !form.name.trim()}>
              {save.isPending ? 'Saving…' : 'Save agent'}
            </Button>
          </Box>
        </Box>
      </Box>
    </Drawer>
  );
};

/** The number the user's AI calls come from. Only the user and the admin can see it. */
const MyCallingNumber = () => {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['vc-my-number'], queryFn: voiceCallAPI.getMyNumber });
  const saved: string = data?.data?.data?.phone || '';
  const [value, setValue] = useState('');
  useEffect(() => { setValue(saved); }, [saved]);

  const save = useMutation({
    mutationFn: (phone: string) => voiceCallAPI.saveMyNumber(phone),
    onSuccess: (r) => {
      if (r.data?.success) { toast.success(r.data.msg); qc.invalidateQueries({ queryKey: ['vc-my-number'] }); }
      else toast.error(r.data?.msg || 'Failed');
    },
    onError: () => toast.error('Something went wrong'),
  });

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 2.5, borderRadius: 3, display: 'flex', gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <Box sx={{ flex: '1 1 260px' }}>
        <Typography sx={{ fontWeight: 700 }}>My calling number</Typography>
        <Typography variant="body2" color="text.secondary">
          Your AI calls show this number to the customer. Add it with the country code. It must be a number
          your admin has set up for calling. Leave it empty to use the shared numbers.
        </Typography>
      </Box>
      <TextField size="small" label="Calling number" placeholder="+912269854758" value={value}
        onChange={(e) => setValue(e.target.value)} sx={{ minWidth: 240 }} />
      <Button variant="contained" disabled={save.isPending || value.trim() === saved}
        onClick={() => save.mutate(value.trim())}>
        {save.isPending ? 'Saving…' : 'Save'}
      </Button>
    </Paper>
  );
};

// ─── page ─────────────────────────────────────────────────────────────────────
const VoiceAgents = () => {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Form | null>(null);
  const [testFor, setTestFor] = useState<VcAgent | null>(null);
  const [confirmDel, setConfirmDel] = useState<VcAgent | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['vc-agents'], queryFn: voiceCallAPI.getAgents });
  useVcLiveRefresh([['vc-agents']]);
  const agents: VcAgent[] = data?.data?.data || [];
  const blocked = data?.data && data.data.success === false ? data.data.msg : null;

  const del = useMutation({
    mutationFn: (id: string) => voiceCallAPI.deleteAgent(id),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Agent deleted');
        qc.invalidateQueries({ queryKey: ['vc-agents'] });
      } else toast.error(res.data?.msg || 'Failed');
      setConfirmDel(null);
    },
    onError: () => { toast.error('Something went wrong'); setConfirmDel(null); },
  });

  const dup = useMutation({
    mutationFn: (id: string) => voiceCallAPI.duplicateAgent(id),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success(res.data.msg);
        qc.invalidateQueries({ queryKey: ['vc-agents'] });
      } else toast.error(res.data?.msg || 'Failed');
    },
  });

  const openEdit = (a: VcAgent) =>
    setEditing({
      agent_id: a.agent_id,
      name: a.name,
      business_context: a.business_context || '',
      goal: a.goal || '',
      questionsText: (a.questions || []).join('\n'),
      greeting_en: a.greeting_en || '',
      greeting_te: a.greeting_te || '',
      default_language: a.default_language,
      tone: a.tone,
      max_duration_sec: a.max_duration_sec,
    });

  if (blocked) return <NotAllowed msg={blocked} />;

  return (
    <Box sx={PAGE_SX}>
      <PageHeader
        title="Voice Agents"
        subtitle="Define how the AI talks on your phone calls"
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing(emptyForm)}>New agent</Button>}
      />

      <MyCallingNumber />

      {isLoading ? (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', xl: 'repeat(3, 1fr)' } }}>
          {[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={170} />)}
        </Box>
      ) : isError ? (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => refetch()}>Retry</Button>}>
          Could not load agents.
        </Alert>
      ) : agents.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', borderRadius: 3 }}>
          <BotIcon sx={{ fontSize: 44, color: 'text.disabled' }} />
          <Typography sx={{ mt: 1, fontWeight: 600 }}>No voice agents yet</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Create an agent, test it on your own phone, then use it in a campaign.
          </Typography>
          <Button variant="contained" onClick={() => setEditing(emptyForm)}>Create your first agent</Button>
        </Paper>
      ) : (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', xl: 'repeat(3, 1fr)' } }}>
          {agents.map((a) => (
            <Paper key={a.agent_id} variant="outlined" sx={{
              p: 2.5, borderRadius: 3, display: 'flex', flexDirection: 'column', gap: 1.5,
              transition: 'box-shadow .2s, transform .2s',
              '&:hover': { boxShadow: 3, transform: 'translateY(-2px)' },
              '@media (prefers-reduced-motion: reduce)': { transition: 'none', '&:hover': { transform: 'none' } },
            }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                <Typography sx={{ fontWeight: 700, minWidth: 0, wordBreak: 'break-word' }}>{a.name}</Typography>
                <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
                  {(['en', 'te'] as VcLang[]).map((l) => (
                    <Tooltip key={l} title={`${LANG_LABEL[l]}${a.default_language === l ? ' (default)' : ''}`}>
                      <Chip size="small" label={l.toUpperCase()}
                        color={a.default_language === l ? 'primary' : 'default'}
                        variant={a.default_language === l ? 'filled' : 'outlined'} />
                    </Tooltip>
                  ))}
                </Box>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{
                flex: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              }}>
                {a.goal || '—'}
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                <Chip size="small" variant="outlined" label={`Max ${Math.round(a.max_duration_sec / 60)} min`} />
                <Chip size="small" variant="outlined" label={`${a.questions?.length || 0} questions`} />
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Button size="small" variant="contained" startIcon={<CallIcon />} onClick={() => setTestFor(a)}>
                  Test call
                </Button>
                <Box>
                  <Tooltip title="Edit"><IconButton aria-label={`Edit ${a.name}`} onClick={() => openEdit(a)}><EditIcon /></IconButton></Tooltip>
                  <Tooltip title="Duplicate">
                    <IconButton aria-label={`Duplicate ${a.name}`} onClick={() => dup.mutate(a.agent_id)} disabled={dup.isPending}>
                      <CopyIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton color="error" aria-label={`Delete ${a.name}`} onClick={() => setConfirmDel(a)}>
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>
            </Paper>
          ))}
        </Box>
      )}

      <AgentEditor
        open={!!editing}
        initial={editing || emptyForm}
        onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); qc.invalidateQueries({ queryKey: ['vc-agents'] }); }}
      />

      <TestCallDialog agent={testFor} onClose={() => setTestFor(null)} />

      <Dialog open={!!confirmDel} onClose={() => setConfirmDel(null)}>
        <DialogTitle>Delete agent?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">"{confirmDel?.name}" will be removed. This cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDel(null)}>Cancel</Button>
          <Button color="error" variant="contained" disabled={del.isPending}
            onClick={() => confirmDel && del.mutate(confirmDel.agent_id)}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default VoiceAgents;
