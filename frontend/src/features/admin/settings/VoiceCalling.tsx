import { useEffect, useState } from 'react';
import {
  Box, Paper, Typography, Button, TextField, Alert, CircularProgress, Chip, IconButton, InputAdornment, MenuItem,
} from '@mui/material';
import {
  Save as SaveIcon, PhoneInTalk as PhoneIcon, CheckCircle as OkIcon, Error as ErrIcon,
  FactCheck as TestIcon, Visibility as ShowIcon, VisibilityOff as HideIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import PageLoader from '../../../components/common/PageLoader';
import { voiceCallAPI, type VcAdminSettings } from '../../../api/voiceCall.service';

const BLUE = '#0284c7';
// darker blue for text on white (BLUE is 4.1:1, this is 5.9:1)
const BLUE_TEXT = '#0369a1';

type Provider = 'twilio' | 'plivo' | 'plivo_voice' | 'openrouter' | 'elevenlabs';
type TestResult = { ok: boolean; msg: string };

type Form = {
  call_provider: 'twilio' | 'plivo';
  voice_provider: 'elevenlabs' | 'plivo';
  plivo_voice_en: string;
  plivo_voice_te: string;
  plivo_auth_id: string;
  plivo_auth_token: string;
  plivo_numbers: string;
  twilio_account_sid: string;
  twilio_auth_token: string;
  twilio_numbers: string;
  openrouter_api_key: string;
  openrouter_model: string;
  eleven_api_key: string;
  eleven_voice_en: string;
  eleven_voice_te: string;
  eleven_tts_model_en: string;
  eleven_tts_model_te: string;
  eleven_stt_model: string;
  global_max_concurrent: number;
};

const empty: Form = {
  call_provider: 'twilio', voice_provider: 'elevenlabs', plivo_voice_en: '', plivo_voice_te: '', plivo_auth_id: '', plivo_auth_token: '', plivo_numbers: '',
  twilio_account_sid: '', twilio_auth_token: '', twilio_numbers: '',
  openrouter_api_key: '', openrouter_model: 'openai/gpt-4o-mini',
  eleven_api_key: '', eleven_voice_en: '', eleven_voice_te: '',
  eleven_tts_model_en: 'eleven_flash_v2_5', eleven_tts_model_te: 'eleven_v3',
  eleven_stt_model: 'scribe_v3',
  global_max_concurrent: 5,
};

/** Password-style field that never receives the stored secret; blank keeps the saved value. */
const SecretField = ({
  label, value, onChange, isSet, masked,
}: { label: string; value: string; onChange: (v: string) => void; isSet?: boolean; masked?: string }) => {
  const [show, setShow] = useState(false);
  return (
    <TextField
      size="small" label={label} type={show ? 'text' : 'password'} autoComplete="off"
      // show the saved key's mask (last 4 characters) so it is clear a key exists
      value={value || (isSet ? masked : '')}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        let v = e.target.value;
        if (isSet && masked && !value && v.startsWith(masked)) v = v.slice(masked.length);
        onChange(v);
      }}
      helperText={isSet ? `Saved (${masked}). Click and type a new key to replace it.` : 'Not set'}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton size="small" edge="end" onClick={() => setShow((s) => !s)}
                aria-label={show ? `Hide ${label}` : `Show ${label}`}>
                {show ? <HideIcon fontSize="small" /> : <ShowIcon fontSize="small" />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
};

const StatusBadge = ({ configured, result }: { configured: boolean; result?: TestResult }) => {
  if (result) {
    return <Chip size="small" color={result.ok ? 'success' : 'error'} icon={result.ok ? <OkIcon /> : <ErrIcon />}
      label={result.ok ? 'Connected' : 'Failed'} />;
  }
  return <Chip size="small" variant="outlined" color={configured ? 'info' : 'default'}
    sx={(t) => (configured && t.palette.mode === 'light' ? { color: BLUE_TEXT, borderColor: BLUE_TEXT } : {})}
    label={configured ? 'Configured' : 'Not configured'} />;
};

const ProviderCard = ({
  title, configured, result, testing, onTest, children,
}: {
  title: string; configured: boolean; result?: TestResult; testing: boolean; onTest: () => void;
  children: React.ReactNode;
}) => (
  <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden', bgcolor: 'background.paper' }}>
    <Box sx={{ px: 2.5, py: 1.5, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Typography sx={{ fontWeight: 700, fontSize: 13 }}>{title}</Typography>
        <StatusBadge configured={configured} result={result} />
      </Box>
      <Button size="small" variant="outlined" onClick={onTest} disabled={testing}
        startIcon={testing ? <CircularProgress size={14} /> : <TestIcon />}
        sx={{ textTransform: 'none', fontWeight: 600 }}>
        {testing ? 'Testing…' : 'Test connection'}
      </Button>
    </Box>
    <Box sx={{ p: 3, display: 'grid', gap: 2 }}>
      {children}
      {result && (
        <Alert severity={result.ok ? 'success' : 'error'} sx={{ borderRadius: 2 }}>{result.msg}</Alert>
      )}
    </Box>
  </Paper>
);

type UserRow = { uid: string; name: string; email: string; phone: string };

/** One user's row: the number they added in their own panel. The admin can correct or clear it. */
const UserNumberRow = ({ u, onSave, busy }: { u: UserRow; onSave: (uid: string, phone: string) => void; busy: boolean }) => {
  const [val, setVal] = useState(u.phone);
  useEffect(() => { setVal(u.phone); }, [u.phone]);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{u.name || '—'}</Typography>
        <Typography variant="caption" color="text.secondary" noWrap>{u.email}</Typography>
      </Box>
      <TextField size="small" label="Calling number" placeholder="Shared numbers" value={val} sx={{ minWidth: 230 }}
        onChange={(e) => setVal(e.target.value)} />
      <Button size="small" variant="outlined" disabled={busy || val.trim() === u.phone}
        onClick={() => onSave(u.uid, val.trim())} sx={{ textTransform: 'none' }}>
        Save
      </Button>
    </Box>
  );
};

/** Calling number of every user, as added by the users in their own panel. Only the admin sees all of them. */
const UserNumbers = () => {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const { data, isLoading } = useQuery({
    queryKey: ['vc-user-numbers', term],
    queryFn: () => voiceCallAPI.getUserNumbers(term),
  });
  const d = data?.data?.data as { provider: string; pool: string[]; users: UserRow[] } | undefined;

  const assign = useMutation({
    mutationFn: (v: { uid: string; phone: string }) => voiceCallAPI.setUserNumber(v.uid, v.phone),
    onSuccess: (r) => {
      if (r.data?.success) { toast.success(r.data.msg); qc.invalidateQueries({ queryKey: ['vc-user-numbers'] }); }
      else toast.error(r.data?.msg || 'Failed');
    },
    onError: () => toast.error('Failed'),
  });

  return (
    <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}>
      <Box sx={{ px: 2.5, py: 1.5, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography sx={{ fontWeight: 700, fontSize: 13 }}>USER CALLING NUMBERS</Typography>
      </Box>
      <Box sx={{ p: 3, display: 'grid', gap: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Users add their own calling number in their panel (Voice Agents page). Only you can see all of them here.
          A user without a number uses the {d?.provider === 'plivo' ? 'Plivo' : 'Twilio'} numbers above in turn.
          The number must exist in your phone provider account, or the provider will reject the call.
        </Typography>
        <TextField size="small" label="Search users (name or email)" value={q} onChange={(e) => setQ(e.target.value)} sx={{ maxWidth: 360 }} />
        {isLoading ? <CircularProgress size={22} /> : !d?.users?.length ? (
          <Typography variant="body2" color="text.secondary">No users found.</Typography>
        ) : (
          <Box sx={{ display: 'grid', gap: 1.5 }}>
            {d.users.map((u) => (
              <UserNumberRow key={u.uid} u={u} busy={assign.isPending}
                onSave={(uid, phone) => assign.mutate({ uid, phone })} />
            ))}
          </Box>
        )}
      </Box>
    </Paper>
  );
};
const AdminVoiceCalling = () => {
  const qc = useQueryClient();
  const [form, setForm] = useState<Form>(empty);
  const [tests, setTests] = useState<Partial<Record<Provider, TestResult>>>({});
  const [testing, setTesting] = useState<Provider | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ['vc-admin-settings'], queryFn: voiceCallAPI.getAdminSettings });
  const { data: overview } = useQuery({ queryKey: ['vc-admin-overview'], queryFn: voiceCallAPI.getAdminOverview });
  const s: (VcAdminSettings & { twilio_numbers: string[]; plivo_numbers: string[] }) | undefined = data?.data?.data;
  const ov = overview?.data?.data;

  useEffect(() => {
    if (!s) return;
    setForm({
      call_provider: s.call_provider === 'plivo' ? 'plivo' : 'twilio',
      voice_provider: s.voice_provider === 'plivo' ? 'plivo' : 'elevenlabs',
      plivo_voice_en: s.plivo_voice_en || '',
      plivo_voice_te: s.plivo_voice_te || '',
      plivo_auth_id: s.plivo_auth_id || '',
      plivo_auth_token: '',
      plivo_numbers: (s.plivo_numbers || []).join('\n'),
      twilio_account_sid: s.twilio_account_sid || '',
      twilio_auth_token: '',
      twilio_numbers: (s.twilio_numbers || []).join('\n'),
      openrouter_api_key: '',
      openrouter_model: s.openrouter_model || 'openai/gpt-4o-mini',
      eleven_api_key: '',
      eleven_voice_en: s.eleven_voice_en || '',
      eleven_voice_te: s.eleven_voice_te || '',
      eleven_tts_model_en: s.eleven_tts_model_en || 'eleven_flash_v2_5',
      eleven_tts_model_te: s.eleven_tts_model_te || 'eleven_v3',
      eleven_stt_model: s.eleven_stt_model || 'scribe_v3',
      global_max_concurrent: s.global_max_concurrent || 5,
    });
  }, [s]);

  const save = useMutation({
    mutationFn: () => voiceCallAPI.saveAdminSettings(form),
    onSuccess: (r) => {
      if (r.data?.success) { toast.success('Settings saved'); qc.invalidateQueries({ queryKey: ['vc-admin-settings'] }); }
      else toast.error(r.data?.msg || 'Failed to save');
    },
    onError: () => toast.error('Failed to save'),
  });

  // Saves the form first so the test always runs against what is on screen.
  const runTest = async (provider: Provider) => {
    setTesting(provider);
    try {
      const saved = await voiceCallAPI.saveAdminSettings(form);
      if (!saved.data?.success) { toast.error(saved.data?.msg || 'Failed to save'); return; }
      await qc.invalidateQueries({ queryKey: ['vc-admin-settings'] });
      const r = await voiceCallAPI.testAdminSettings(provider);
      const res: TestResult | undefined = r.data?.data?.[provider];
      if (!res) { toast.error(r.data?.msg || 'Test failed'); return; }
      setTests((p) => ({ ...p, [provider]: res }));
      if (res.ok) toast.success(res.msg); else toast.error(res.msg);
    } catch {
      toast.error('Test failed');
    } finally {
      setTesting(null);
    }
  };

  const txt = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [k]: k === 'global_max_concurrent' ? Number(e.target.value) : e.target.value }));
  const setSecret = (k: keyof Form) => (v: string) => setForm((p) => ({ ...p, [k]: v }));

  if (isLoading) return <PageLoader inline subtitle="Loading voice calling settings…" />;

  return (
    // textAlign: index.css centres all text under #root
    <Box sx={{ maxWidth: 820, mx: 'auto', textAlign: 'left' }}>
      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, px: 3, py: 2.25, flexWrap: 'wrap',
          background: `linear-gradient(135deg, ${BLUE} 0%, #38bdf8 100%)` }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <PhoneIcon sx={{ fontSize: 30, color: '#fff' }} />
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '1.15rem', color: '#fff' }}>AI Phone Calling Settings</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>
                One set of keys shared by all users. Users never see these.
              </Typography>
            </Box>
          </Box>
          <Button variant="contained" size="small" onClick={() => save.mutate()} disabled={save.isPending}
            startIcon={save.isPending ? <CircularProgress size={14} color="inherit" /> : <SaveIcon />}
            sx={{ bgcolor: '#fff', color: BLUE_TEXT, textTransform: 'none', fontWeight: 700, '&:hover': { bgcolor: '#e0f2fe' } }}>
            Save
          </Button>
        </Box>
      </Paper>

      {ov && (
        <Box sx={{ display: 'flex', gap: 1, mb: 3, flexWrap: 'wrap' }}>
          <Chip label={`Live calls: ${ov.live_calls}`} color="primary" />
          <Chip label={`Calls today: ${ov.calls_today}`} variant="outlined" />
          <Chip label={`All calls: ${ov.total_calls}`} variant="outlined" />
          <Chip label={`Minutes this month: ${ov.minutes_this_month}`} variant="outlined" />
        </Box>
      )}

      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, p: 3 }}>
        <TextField select size="small" label="Phone provider" value={form.call_provider} sx={{ minWidth: 260 }}
          onChange={(e) => setForm((p) => ({ ...p, call_provider: e.target.value === 'plivo' ? 'plivo' : 'twilio' }))}
          helperText="New calls use this provider. Calls already in progress finish on the provider they started with. Save to apply.">
          <MenuItem value="twilio">Twilio</MenuItem>
          <MenuItem value="plivo">Plivo</MenuItem>
        </TextField>
        <TextField select size="small" label="Voice (text-to-speech) provider" value={form.voice_provider} sx={{ minWidth: 260, mt: 2.5, display: 'flex' }}
          onChange={(e) => setForm((p) => ({ ...p, voice_provider: e.target.value === 'plivo' ? 'plivo' : 'elevenlabs' }))}
          helperText="Who speaks to the caller. Plivo voices use your Plivo Auth ID and token. Speech recognition (understanding the caller) always uses the ElevenLabs key below.">
          <MenuItem value="elevenlabs">ElevenLabs</MenuItem>
          <MenuItem value="plivo">Plivo</MenuItem>
        </TextField>
      </Paper>

      {form.call_provider === 'twilio' && (
      <ProviderCard title="TWILIO (phone calls)" testing={testing === 'twilio'} onTest={() => runTest('twilio')}
        result={tests.twilio} configured={!!(s?.twilio_account_sid && s?.twilio_auth_token_set)}>
        <TextField size="small" label="Account SID" value={form.twilio_account_sid} onChange={txt('twilio_account_sid')} />
        <SecretField label="Auth token" value={form.twilio_auth_token} onChange={setSecret('twilio_auth_token')}
          isSet={s?.twilio_auth_token_set} masked={s?.twilio_auth_token} />
        <TextField size="small" label="Outbound phone numbers (one per line, E.164)" value={form.twilio_numbers}
          onChange={txt('twilio_numbers')} multiline minRows={2} placeholder="+14155550123"
          helperText="Calls rotate through these numbers. They must be voice-enabled in your Twilio account." />
        <Alert severity="info" sx={{ borderRadius: 2 }}>
          Twilio must reach this server. Set <b>BACKURI</b> in the server .env to the public https address of this
          site (for local testing use an ngrok URL). Calls to India may need a compliant sender number and
          registration in your Twilio account.
        </Alert>
      </ProviderCard>
      )}

      {(form.call_provider === 'plivo' || form.voice_provider === 'plivo') && (
      <ProviderCard title={form.call_provider === 'plivo' ? 'PLIVO (phone calls' + (form.voice_provider === 'plivo' ? ' and voice)' : ')') : 'PLIVO (voice)'} testing={testing === 'plivo'} onTest={() => runTest('plivo')}
        result={tests.plivo} configured={!!(s?.plivo_auth_id && s?.plivo_auth_token_set)}>
        <TextField size="small" label="Auth ID" value={form.plivo_auth_id} onChange={txt('plivo_auth_id')} />
        <SecretField label="Plivo auth token" value={form.plivo_auth_token} onChange={setSecret('plivo_auth_token')}
          isSet={s?.plivo_auth_token_set} masked={s?.plivo_auth_token} />
        {form.call_provider === 'plivo' && (
        <TextField size="small" label="Plivo outbound phone numbers (one per line, E.164)" value={form.plivo_numbers}
          onChange={txt('plivo_numbers')} multiline minRows={2} placeholder="+14155550123"
          helperText="Calls rotate through these numbers. They must be rented on your Plivo account." />
        )}
        {form.call_provider === 'plivo' && (
        <Alert severity="info" sx={{ borderRadius: 2 }}>
          Plivo must reach this server. Set <b>BACKURI</b> in the server .env to the public https address of this
          site (for local testing use an ngrok URL). Trial accounts can only call numbers verified in Plivo. Calls
          from Indian numbers need an accepted compliance application.
        </Alert>
        )}
      </ProviderCard>
      )}

      {form.voice_provider === 'plivo' && (
      <ProviderCard title="PLIVO VOICE (text-to-speech)" testing={testing === 'plivo_voice'} onTest={() => runTest('plivo_voice')}
        result={tests.plivo_voice} configured={!!(s?.plivo_voice_en || s?.plivo_voice_te)}>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <TextField size="small" label="English voice ID (Plivo)" value={form.plivo_voice_en} onChange={txt('plivo_voice_en')}
            helperText="Indian English, e.g. Aarav vGOW5Fzss7kzS9IxCObo or Nisha H25SvwivznBqsIx1R7hX" />
          <TextField size="small" label="Telugu voice ID (Plivo)" value={form.plivo_voice_te} onChange={txt('plivo_voice_te')}
            helperText="e.g. Pavan cXEjlQTYG6DCOlWVjGe9 or Abhiram v2jq1LG20JPbAVrlTWmZ" />
        </Box>
      </ProviderCard>
      )}

      <ProviderCard title="OPENROUTER (AI brain)" testing={testing === 'openrouter'} onTest={() => runTest('openrouter')}
        result={tests.openrouter} configured={!!s?.openrouter_api_key_set}>
        <SecretField label="API key" value={form.openrouter_api_key} onChange={setSecret('openrouter_api_key')}
          isSet={s?.openrouter_api_key_set} masked={s?.openrouter_api_key} />
        <TextField size="small" label="Model" value={form.openrouter_model} onChange={txt('openrouter_model')}
          helperText="Any OpenRouter model id. Pick one that writes good Telugu, and test it with a real call." />
      </ProviderCard>

      <ProviderCard title={form.voice_provider === 'plivo' ? 'ELEVENLABS (speech recognition)' : 'ELEVENLABS (voice)'} testing={testing === 'elevenlabs'} onTest={() => runTest('elevenlabs')}
        result={tests.elevenlabs} configured={!!s?.eleven_api_key_set}>
        <SecretField label="API key" value={form.eleven_api_key} onChange={setSecret('eleven_api_key')}
          isSet={s?.eleven_api_key_set} masked={s?.eleven_api_key} />
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          {form.voice_provider !== 'plivo' && (<>
          <TextField size="small" label="English voice ID" value={form.eleven_voice_en} onChange={txt('eleven_voice_en')} />
          <TextField size="small" label="Telugu voice ID" value={form.eleven_voice_te} onChange={txt('eleven_voice_te')} />
          <TextField size="small" label="English text-to-speech model" value={form.eleven_tts_model_en}
            onChange={txt('eleven_tts_model_en')} helperText="e.g. eleven_flash_v2_5" />
          <TextField size="small" label="Telugu text-to-speech model" value={form.eleven_tts_model_te}
            onChange={txt('eleven_tts_model_te')} helperText="Must support Telugu, e.g. eleven_v3" />
          </>)}
          <TextField size="small" label="Speech-to-text model" value={form.eleven_stt_model} onChange={txt('eleven_stt_model')} />
        </Box>
      </ProviderCard>

      <UserNumbers />

      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}>
        <Box sx={{ px: 2.5, py: 1.5, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography sx={{ fontWeight: 700, fontSize: 13 }}>LIMITS</Typography>
        </Box>
        <Box sx={{ p: 3, display: 'grid', gap: 2 }}>
          <TextField size="small" type="number" label="Max calls at the same time (all users)" value={form.global_max_concurrent}
            onChange={txt('global_max_concurrent')} helperText="Protects your phone provider and API limits" sx={{ maxWidth: 320 }} />
          <Typography variant="body2" color="text.secondary">
            Each plan has its own monthly minutes. Set it in Manage Plans (AI Phone Calling).
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

export default AdminVoiceCalling;
