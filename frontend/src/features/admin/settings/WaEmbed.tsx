import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Paper,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  InputAdornment,
  IconButton,
  Divider,
  Tooltip,
  Stack,
} from '@mui/material';
import {
  Save as SaveIcon,
  WhatsApp as WhatsAppIcon,
  Visibility,
  VisibilityOff,
  Key as KeyIcon,
  ContentCopy as CopyIcon,
  OpenInNew as OpenInNewIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsAPI } from '../../../api/settings.service';
import toast from 'react-hot-toast';

interface EmbedForm {
  embed_app_id:     string;
  embed_app_sec:    string;
  embed_app_config: string;
}

const EMPTY: EmbedForm = {
  embed_app_id:     '',
  embed_app_sec:    '',
  embed_app_config: '',
};

const AdminWaEmbed = () => {
  const [formData, setFormData]         = useState<EmbedForm>(EMPTY);
  const [showSecret, setShowSecret]     = useState(false);
  const queryClient = useQueryClient();

  // ── Load current config ────────────────────────────────────────────────────
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-wa-embed'],
    queryFn:  async () => {
      const res = await settingsAPI.getWaEmbed();
      return res.data;
    },
  });

  useEffect(() => {
    if (data?.data) {
      setFormData({
        embed_app_id:     data.data.embed_app_id     || '',
        embed_app_sec:    data.data.embed_app_sec     || '',
        embed_app_config: data.data.embed_app_config  || '',
      });
    }
  }, [data]);

  // ── Save config ────────────────────────────────────────────────────────────
  const updateMutation = useMutation({
    mutationFn: async (payload: EmbedForm) =>
      settingsAPI.updateWaEmbed(payload),
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success('WA Embed config saved');
        queryClient.invalidateQueries({ queryKey: ['admin-wa-embed'] });
      } else {
        toast.error(res.data?.msg || 'Failed to save');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to save');
    },
  });

  const handleChange =
    (field: keyof EmbedForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = () => {
    if (!formData.embed_app_id.trim()) {
      toast.error('App ID is required');
      return;
    }
    if (!formData.embed_app_sec.trim()) {
      toast.error('App Secret is required');
      return;
    }
    if (!formData.embed_app_config.trim()) {
      toast.error('Login Configuration ID is required');
      return;
    }
    updateMutation.mutate({
      embed_app_id:     formData.embed_app_id.trim(),
      embed_app_sec:    formData.embed_app_sec.trim(),
      embed_app_config: formData.embed_app_config.trim(),
    });
  };

  const handleCopy = (value: string, label: string) => {
    if (!value) { toast.error(`${label} is not set yet`); return; }
    navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  };

  // ── Loading / error states ─────────────────────────────────────────────────
  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error">Failed to load WA Embed config. Please try again.</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 800, mx: 'auto' }}>

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <Paper sx={{
        p: 3, mb: 3, borderRadius: 3,
        background: 'linear-gradient(135deg,#25d366 0%,#128c7e 100%)',
        color: '#fff', display: 'flex', alignItems: 'center', gap: 2,
      }}>
        <Box sx={{
          width: 56, height: 56, borderRadius: 2,
          bgcolor: 'rgba(255,255,255,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <WhatsAppIcon sx={{ fontSize: 32 }} />
        </Box>
        <Box>
          <Typography variant="h5" fontWeight="bold">WA Embedded Login</Typography>
          <Typography variant="body2" sx={{ opacity: 0.9 }}>
            Configure the Meta App so users can connect their WhatsApp Business account
            via the one-click Embedded Signup flow.
          </Typography>
        </Box>
      </Paper>

      {/* ── How it works ────────────────────────────────────────────────── */}
      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        These credentials come from your <strong>Meta for Developers</strong> app.
        Once saved, the <em>Link Meta WhatsApp → Login with Meta</em> button on the user
        side will become active. Users click it, complete the Facebook OAuth popup, and
        their WABA is connected automatically without needing to paste any tokens manually.
      </Alert>

      <Paper sx={{ p: { xs: 2, md: 4 }, borderRadius: 3 }}>

        <Stack spacing={3}>

          {/* App ID */}
          <TextField
            label="Meta App ID"
            fullWidth
            value={formData.embed_app_id}
            onChange={handleChange('embed_app_id')}
            placeholder="e.g. 1234567890123456"
            helperText="Found in Meta for Developers → your app → App ID."
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <KeyIcon color="action" />
                </InputAdornment>
              ),
              endAdornment: formData.embed_app_id ? (
                <InputAdornment position="end">
                  <Tooltip title="Copy">
                    <IconButton onClick={() => handleCopy(formData.embed_app_id, 'App ID')} edge="end">
                      <CopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ) : undefined,
            }}
          />

          {/* App Secret */}
          <TextField
            label="Meta App Secret"
            fullWidth
            type={showSecret ? 'text' : 'password'}
            value={formData.embed_app_sec}
            onChange={handleChange('embed_app_sec')}
            placeholder="Your Meta app secret"
            helperText="Found in Meta for Developers → your app → App Secret. Never share this."
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <KeyIcon color="action" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowSecret((s) => !s)} edge="end">
                    {showSecret ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          {/* Login Configuration ID */}
          <TextField
            label="Login Configuration ID"
            fullWidth
            value={formData.embed_app_config}
            onChange={handleChange('embed_app_config')}
            placeholder="e.g. 1234567890123456"
            helperText={
              'Found in Meta for Developers → your app → WhatsApp → Embedded Signup → ' +
              'Login Configurations. Create one if it doesn\'t exist.'
            }
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <KeyIcon color="action" />
                </InputAdornment>
              ),
              endAdornment: formData.embed_app_config ? (
                <InputAdornment position="end">
                  <Tooltip title="Copy">
                    <IconButton onClick={() => handleCopy(formData.embed_app_config, 'Config ID')} edge="end">
                      <CopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ) : undefined,
            }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              size="large"
              startIcon={
                updateMutation.isPending
                  ? <CircularProgress size={18} color="inherit" />
                  : <SaveIcon />
              }
              onClick={handleSubmit}
              disabled={updateMutation.isPending}
              sx={{
                px: 4,
                background: 'linear-gradient(135deg,#25d366,#128c7e)',
                '&:hover': { background: 'linear-gradient(135deg,#1da851,#0e7264)' },
              }}
            >
              {updateMutation.isPending ? 'Saving…' : 'Save Configuration'}
            </Button>
          </Box>
        </Stack>

        <Divider sx={{ my: 4 }} />

        {/* ── Setup guide ─────────────────────────────────────────────── */}
        <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
          Setup Guide
        </Typography>

        <Stack spacing={1.5}>
          {[
            {
              step: '1',
              text: 'Go to developers.facebook.com → My Apps and open (or create) a Business-type app.',
            },
            {
              step: '2',
              text: 'Add the WhatsApp product → click Set up. Copy the App ID and App Secret from the top of the page.',
            },
            {
              step: '3',
              text: 'Under WhatsApp → Embedded Signup → Login Configurations, click Create and copy the generated Configuration ID.',
            },
            {
              step: '4',
              text: 'Add your domain (e.g. your ngrok or production URL) to App Domains and under WhatsApp → Allowed callback URLs.',
            },
            {
              step: '5',
              text: 'Paste the three values above and click Save. Users can now connect their WABA in one click via Link Meta WhatsApp → Login with Meta.',
            },
          ].map(({ step, text }) => (
            <Box key={step} sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
              <Box sx={{
                width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                bgcolor: 'primary.main', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700, mt: 0.2,
              }}>
                {step}
              </Box>
              <Typography variant="body2" color="text.secondary">{text}</Typography>
            </Box>
          ))}
        </Stack>

        <Box sx={{ mt: 2 }}>
          <Button
            size="small"
            variant="outlined"
            endIcon={<OpenInNewIcon fontSize="small" />}
            href="https://developers.facebook.com/apps"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open Meta for Developers
          </Button>
        </Box>

      </Paper>
    </Box>
  );
};

export default AdminWaEmbed;
