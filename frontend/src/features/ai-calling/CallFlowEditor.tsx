import { useState, useEffect } from 'react';
import {
  Box, Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
  Typography, IconButton, MenuItem, Select, FormControl, InputLabel, Paper,
  Stack, Divider, Chip, Tooltip, CircularProgress, Alert,
} from '@mui/material';
import {
  Add as AddIcon, Delete as DeleteIcon, ArrowUpward as UpIcon,
  ArrowDownward as DownIcon, WavingHand as GreetingIcon, Campaign as MessageIcon,
  Hearing as GatherIcon, CallEnd as HangupIcon, GraphicEq as VoiceIcon,
} from '@mui/icons-material';
import { v4 as uuid } from 'uuid';
import toast from 'react-hot-toast';
import { callFlowAPI } from '../../api/callFlow.service';
import type { CallStep, CallStepType, VoiceSettings } from '../../api/callFlow.service';

const STEP_META: Record<CallStepType, { label: string; hint: string; icon: any; color: string }> = {
  greeting: { label: 'Greeting', hint: 'First thing the caller hears', icon: <GreetingIcon />, color: '#10b981' },
  message: { label: 'Say Message', hint: 'Speak a line to the caller', icon: <MessageIcon />, color: '#3b82f6' },
  gather: { label: 'Ask & Listen', hint: 'Ask a question and capture the reply', icon: <GatherIcon />, color: '#f59e0b' },
  hangup: { label: 'End Call', hint: 'Say goodbye and hang up', icon: <HangupIcon />, color: '#ef4444' },
};

const newStep = (type: CallStepType): CallStep => ({
  id: uuid(),
  type,
  text:
    type === 'greeting' ? 'Hello! Thanks for calling. How can I help you today?' :
    type === 'message' ? '' :
    type === 'gather' ? 'Please tell me what you need.' :
    'Thank you for calling. Goodbye!',
  gatherHint: '',
});

interface CallFlowEditorProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  // When editing an existing flow.
  initial?: {
    flow_id: string;
    name: string;
    steps: CallStep[];
    voice: VoiceSettings;
  } | null;
}

const CallFlowEditor = ({ open, onClose, onSaved, initial }: CallFlowEditorProps) => {
  const [name, setName] = useState('');
  const [steps, setSteps] = useState<CallStep[]>([]);
  const [voice, setVoice] = useState<VoiceSettings>({ provider: 'gemini', apiKey: '', voiceId: '', voiceName: '' });
  const [voices, setVoices] = useState<any[]>([]);
  const [loadingVoices, setLoadingVoices] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load initial (edit) or defaults (create) when opened.
  useEffect(() => {
    if (!open) return;
    if (initial) {
      setName(initial.name);
      setSteps(initial.steps.length ? initial.steps : [newStep('greeting')]);
      setVoice(initial.voice?.provider ? initial.voice : { provider: 'gemini', apiKey: '', voiceId: '', voiceName: '', ...(initial.voice || {}) });
    } else {
      setName('');
      setSteps([newStep('greeting'), newStep('hangup')]);
      setVoice({ provider: 'gemini', apiKey: '', voiceId: '', voiceName: '' });
    }
    setVoices([]);
  }, [open, initial]);

  const addStep = (type: CallStepType) => setSteps((s) => [...s, newStep(type)]);
  const removeStep = (id: string) => setSteps((s) => s.filter((x) => x.id !== id));
  const updateStep = (id: string, patch: Partial<CallStep>) =>
    setSteps((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const move = (index: number, dir: -1 | 1) => {
    setSteps((s) => {
      const next = [...s];
      const j = index + dir;
      if (j < 0 || j >= next.length) return s;
      [next[index], next[j]] = [next[j], next[index]];
      return next;
    });
  };

  const loadVoices = async () => {
    const provider = voice.provider || 'gemini';
    // Gemini's voice list is fixed and needs no key; ElevenLabs requires one.
    if (provider === 'elevenlabs' && !voice.apiKey?.trim()) {
      toast.error('Enter your ElevenLabs API key first');
      return;
    }
    setLoadingVoices(true);
    try {
      const res = await callFlowAPI.fetchVoices(voice.apiKey?.trim() || '', provider);
      const list = res.data?.voices || res.data?.data?.voices || res.data?.data || [];
      if (Array.isArray(list) && list.length) {
        setVoices(list);
        toast.success(`Loaded ${list.length} voices`);
      } else {
        toast.error(res.data?.msg || 'No voices returned. Check the API key.');
      }
    } catch {
      toast.error('Failed to fetch voices');
    } finally {
      setLoadingVoices(false);
    }
  };

  const validate = (): string | null => {
    if (!name.trim()) return 'Please enter a flow name';
    if (steps.length < 1) return 'Add at least one step';
    for (const s of steps) {
      if (s.type !== 'hangup' && !s.text?.trim()) {
        return `Step "${STEP_META[s.type].label}" needs some text`;
      }
    }
    return null;
  };

  const handleSave = async () => {
    const err = validate();
    if (err) { toast.error(err); return; }

    // Compile lazily to avoid importing at top when not needed.
    const { compileStepsToFlow } = await import('../../api/callFlow.service');
    const data = compileStepsToFlow(steps, voice);
    const flow_id = initial?.flow_id || uuid();

    setSaving(true);
    try {
      const res = await callFlowAPI.insertFlow({ name: name.trim(), flow_id, data });
      if (res.data?.success) {
        toast.success(initial ? 'Call flow updated' : 'Call flow created');
        onSaved();
        onClose();
      } else {
        toast.error(res.data?.msg || 'Failed to save flow');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle fontWeight={700}>{initial ? 'Edit Call Flow' : 'Create Call Flow'}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          <TextField
            label="Flow Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            fullWidth size="small"
            placeholder="e.g. Support Call Flow"
          />

          {/* Voice settings */}
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <VoiceIcon color="action" fontSize="small" />
              <Typography variant="subtitle2" fontWeight={700}>Voice</Typography>
            </Box>

            {/* Provider selector */}
            <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
              <InputLabel>Voice Provider</InputLabel>
              <Select
                value={voice.provider || 'gemini'}
                label="Voice Provider"
                onChange={(e) => {
                  // Reset the selected voice when switching providers (voice ids differ).
                  setVoice((v) => ({ ...v, provider: e.target.value as any, voiceId: '', voiceName: '' }));
                  setVoices([]);
                }}
              >
                <MenuItem value="gemini">Google Gemini (Free)</MenuItem>
                <MenuItem value="elevenlabs">ElevenLabs (Premium)</MenuItem>
              </Select>
            </FormControl>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
              <TextField
                label={(voice.provider || 'gemini') === 'gemini' ? 'Gemini API Key' : 'ElevenLabs API Key'}
                value={voice.apiKey}
                onChange={(e) => setVoice((v) => ({ ...v, apiKey: e.target.value }))}
                fullWidth size="small" type="password"
                placeholder={(voice.provider || 'gemini') === 'gemini'
                  ? 'Free key from aistudio.google.com'
                  : 'Optional if configured globally'}
                helperText={(voice.provider || 'gemini') === 'gemini'
                  ? 'Get a free key at aistudio.google.com → Get API key'
                  : undefined}
              />
              <Button variant="outlined" onClick={loadVoices} disabled={loadingVoices} sx={{ whiteSpace: 'nowrap' }}>
                {loadingVoices ? <CircularProgress size={16} /> : 'Load Voices'}
              </Button>
            </Stack>
            {voices.length > 0 && (
              <FormControl fullWidth size="small" sx={{ mt: 1.5 }}>
                <InputLabel>Voice</InputLabel>
                <Select
                  value={voice.voiceId || ''}
                  label="Voice"
                  onChange={(e) => {
                    const v = voices.find((x: any) => (x.voice_id || x.id) === e.target.value);
                    setVoice((prev) => ({ ...prev, voiceId: e.target.value as string, voiceName: v?.name || '' }));
                  }}
                >
                  {voices.map((v: any) => (
                    <MenuItem key={v.voice_id || v.id} value={v.voice_id || v.id}>{v.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </Paper>

          {/* Steps */}
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="subtitle2" fontWeight={700}>Call Steps</Typography>
              <Stack direction="row" spacing={0.5}>
                {(Object.keys(STEP_META) as CallStepType[]).map((t) => (
                  <Tooltip key={t} title={`Add: ${STEP_META[t].label}`}>
                    <Chip
                      icon={<AddIcon />}
                      label={STEP_META[t].label}
                      size="small"
                      onClick={() => addStep(t)}
                      sx={{ cursor: 'pointer' }}
                    />
                  </Tooltip>
                ))}
              </Stack>
            </Box>

            {steps.length === 0 && (
              <Alert severity="info">Add steps to build the call flow.</Alert>
            )}

            <Stack spacing={1.5}>
              {steps.map((step, i) => {
                const meta = STEP_META[step.type];
                return (
                  <Paper key={step.id} variant="outlined" sx={{ p: 2, borderRadius: 2, borderLeft: `4px solid ${meta.color}` }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Box sx={{ color: meta.color, display: 'flex' }}>{meta.icon}</Box>
                      <Typography fontWeight={700} sx={{ flex: 1 }}>
                        {i + 1}. {meta.label}
                      </Typography>
                      <Tooltip title="Move up">
                        <span>
                          <IconButton size="small" onClick={() => move(i, -1)} disabled={i === 0}>
                            <UpIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                      <Tooltip title="Move down">
                        <span>
                          <IconButton size="small" onClick={() => move(i, 1)} disabled={i === steps.length - 1}>
                            <DownIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                      <Tooltip title="Remove">
                        <IconButton size="small" color="error" onClick={() => removeStep(step.id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                    <Typography variant="caption" color="text.secondary">{meta.hint}</Typography>
                    {step.type !== 'hangup' ? (
                      <TextField
                        fullWidth multiline rows={2} size="small" sx={{ mt: 1 }}
                        label={step.type === 'gather' ? 'Question to ask' : 'What to say'}
                        value={step.text}
                        onChange={(e) => updateStep(step.id, { text: e.target.value })}
                      />
                    ) : (
                      <TextField
                        fullWidth size="small" sx={{ mt: 1 }}
                        label="Goodbye message (optional)"
                        value={step.text}
                        onChange={(e) => updateStep(step.id, { text: e.target.value })}
                      />
                    )}
                    {step.type === 'gather' && (
                      <TextField
                        fullWidth size="small" sx={{ mt: 1 }}
                        label="What are you listening for? (hint)"
                        placeholder="e.g. sales, support, billing"
                        value={step.gatherHint}
                        onChange={(e) => updateStep(step.id, { gatherHint: e.target.value })}
                      />
                    )}
                  </Paper>
                );
              })}
            </Stack>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} variant="outlined" sx={{ textTransform: 'none' }}>Cancel</Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disabled={saving}
          sx={{ bgcolor: '#ec4899', '&:hover': { bgcolor: '#db2777' }, textTransform: 'none', fontWeight: 600 }}
        >
          {saving ? <CircularProgress size={18} color="inherit" /> : (initial ? 'Save Changes' : 'Create Flow')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CallFlowEditor;
