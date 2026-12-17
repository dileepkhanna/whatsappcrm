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
  Chip,
} from '@mui/material';
import {
  Save as SaveIcon,
  Notifications as NotificationsIcon,
  Visibility,
  VisibilityOff,
  Public as PublicIcon,
  VpnKey as VpnKeyIcon,
  ContentPaste as PasteIcon,
  BugReport as TestIcon,
  CheckCircle as CheckIcon,
  Cancel as FailIcon,
  People as PeopleIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../../api/client';
import toast from 'react-hot-toast';

interface FcmForm {
  fcm_apiKey: string;
  fcm_authDomain: string;
  fcm_projectId: string;
  fcm_storageBucket: string;
  fcm_messagingSenderId: string;
  fcm_appId: string;
  fcm_measurementId: string;
  fcm_vapidKey: string;
  fcm_clientEmail: string;
  fcm_privateKey: string;
}

interface CheckResult {
  ok: boolean;
  msg: string;
  count?: number;
}

interface TestResult {
  success: boolean;
  msg?: string;
  checks: {
    db_config:     CheckResult;
    credentials:   CheckResult;
    firebase_init: CheckResult;
    send_test:     CheckResult;
    subscribers:   CheckResult;
  };
}

const EMPTY: FcmForm = {
  fcm_apiKey: '',
  fcm_authDomain: '',
  fcm_projectId: '',
  fcm_storageBucket: '',
  fcm_messagingSenderId: '',
  fcm_appId: '',
  fcm_measurementId: '',
  fcm_vapidKey: '',
  fcm_clientEmail: '',
  fcm_privateKey: '',
};

const CHECK_LABELS: Record<string, string> = {
  db_config:     'Database config',
  credentials:   'Credential format',
  firebase_init: 'Firebase init',
  send_test:     'Auth / send test',
  subscribers:   'Subscribers',
};

const AdminNotification = () => {
  const [formData, setFormData]       = useState<FcmForm>(EMPTY);
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [testResult, setTestResult]   = useState<TestResult | null>(null);
  const [testing, setTesting]         = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-fcm-data'],
    queryFn: async () => {
      const response = await client.get('/api/admin/get_fcm_data');
      return response.data;
    },
  });

  useEffect(() => {
    if (data?.data) {
      setFormData({
        fcm_apiKey:            data.data.fcm_apiKey            || '',
        fcm_authDomain:        data.data.fcm_authDomain        || '',
        fcm_projectId:         data.data.fcm_projectId         || '',
        fcm_storageBucket:     data.data.fcm_storageBucket     || '',
        fcm_messagingSenderId: data.data.fcm_messagingSenderId || '',
        fcm_appId:             data.data.fcm_appId             || '',
        fcm_measurementId:     data.data.fcm_measurementId     || '',
        fcm_vapidKey:          data.data.fcm_vapidKey          || '',
        fcm_clientEmail:       data.data.fcm_clientEmail       || '',
        fcm_privateKey:        data.data.fcm_privateKey        || '',
      });
    }
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: async (payload: FcmForm) =>
      client.post('/api/admin/update_fcm_data', payload),
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success('Web notification settings saved');
        queryClient.invalidateQueries({ queryKey: ['admin-fcm-data'] });
        // Clear stale test result after saving new config.
        setTestResult(null);
      } else {
        toast.error(res.data?.msg || 'Failed to save settings');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to save settings');
    },
  });

  const handleChange =
    (field: keyof FcmForm) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    };

  const handleSubmit = () => updateMutation.mutate(formData);

  // ── Import from clipboard ─────────────────────────────────────────────────
  const handlePasteConfig = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) { toast.error('Clipboard is empty'); return; }
      const match    = text.match(/\{[\s\S]*\}/);
      const jsonLike = match ? match[0] : text;
      const normalized = jsonLike
        .replace(/([{,]\s*)([A-Za-z0-9_]+)\s*:/g, '$1"$2":')
        .replace(/'/g, '"')
        .replace(/,(\s*[}\]])/g, '$1');
      const cfg = JSON.parse(normalized);
      setFormData((prev) => ({
        ...prev,
        fcm_apiKey:            cfg.apiKey            ?? prev.fcm_apiKey,
        fcm_authDomain:        cfg.authDomain        ?? prev.fcm_authDomain,
        fcm_projectId:         cfg.projectId         ?? prev.fcm_projectId,
        fcm_storageBucket:     cfg.storageBucket     ?? prev.fcm_storageBucket,
        fcm_messagingSenderId: cfg.messagingSenderId ?? prev.fcm_messagingSenderId,
        fcm_appId:             cfg.appId             ?? prev.fcm_appId,
        fcm_measurementId:     cfg.measurementId     ?? prev.fcm_measurementId,
      }));
      toast.success('Firebase config imported from clipboard');
    } catch {
      toast.error('Could not parse a Firebase config from clipboard');
    }
  };

  // ── Test Firebase connection ───────────────────────────────────────────────
  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await client.post('/api/admin/test_fcm_config', {});
      setTestResult(res.data);
      if (res.data?.success) {
        toast.success('Firebase is configured correctly!');
      } else {
        toast.error('Firebase config has issues — see the diagnostic below.');
      }
    } catch (err: any) {
      toast.error('Test request failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setTesting(false);
    }
  };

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
        <Alert severity="error">
          Failed to load notification settings. Please try again.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 900, mx: 'auto' }}>
      {/* Header */}
      <Paper
        sx={{
          p: 3, mb: 3, borderRadius: 3,
          background: 'linear-gradient(135deg,#1976d2 0%,#42a5f5 100%)',
          color: '#fff', display: 'flex', alignItems: 'center', gap: 2,
        }}
      >
        <Box sx={{
          width: 56, height: 56, borderRadius: 2,
          bgcolor: 'rgba(255,255,255,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <NotificationsIcon sx={{ fontSize: 32 }} />
        </Box>
        <Box>
          <Typography variant="h5" fontWeight="bold">Web Notification</Typography>
          <Typography variant="body2" sx={{ opacity: 0.9 }}>
            Configure Firebase Cloud Messaging (FCM) to send browser push notifications.
          </Typography>
        </Box>
      </Paper>

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        Get these values from your{' '}
        <strong>Firebase Console → Project settings</strong>. Web App config
        comes from <em>Your apps → SDK setup</em>, server credentials from a{' '}
        <em>Service account</em> private key JSON.
      </Alert>

      {/* ── Diagnostic result panel ── */}
      {testResult && (
        <Paper
          variant="outlined"
          sx={{
            mb: 3, p: 3, borderRadius: 3,
            borderColor: testResult.success ? 'success.main' : 'error.main',
            bgcolor: testResult.success ? 'success.50' : 'error.50',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
            {testResult.success
              ? <CheckIcon color="success" />
              : <FailIcon  color="error"   />}
            <Typography fontWeight="bold" color={testResult.success ? 'success.main' : 'error.main'}>
              {testResult.success
                ? 'Firebase is configured correctly'
                : 'Firebase configuration has issues'}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {Object.entries(testResult.checks).map(([key, check]) => (
              <Box
                key={key}
                sx={{
                  display: 'flex', alignItems: 'flex-start', gap: 1.5,
                  p: 1.5, borderRadius: 2,
                  bgcolor: check.ok ? 'success.100' : 'error.100',
                }}
              >
                {check.ok
                  ? <CheckIcon fontSize="small" color="success" sx={{ mt: 0.2, flexShrink: 0 }} />
                  : <FailIcon  fontSize="small" color="error"   sx={{ mt: 0.2, flexShrink: 0 }} />}
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="body2" fontWeight="bold">
                      {CHECK_LABELS[key] || key}
                    </Typography>
                    {key === 'subscribers' && check.ok && (
                      <Chip
                        icon={<PeopleIcon />}
                        label={`${check.count ?? 0} device${(check.count ?? 0) === 1 ? '' : 's'}`}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                    )}
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                    {check.msg}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>

          {/* ngrok tip */}
          {!testResult.success && (
            <Alert severity="warning" sx={{ mt: 2, borderRadius: 2 }}>
              Testing via <strong>ngrok</strong>? Make sure you're accessing the
              app over the <strong>https://</strong> ngrok URL (not http), the
              FCM config is saved first, and the Firebase project has your ngrok
              domain added as an authorised domain under{' '}
              <em>Authentication → Settings → Authorised domains</em>.
            </Alert>
          )}
        </Paper>
      )}

      <Paper sx={{ p: { xs: 2, md: 4 }, borderRadius: 3 }}>
        {/* Web App config header */}
        <Box sx={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1,
        }}>
          <Typography variant="subtitle1" fontWeight="bold"
            sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <PublicIcon fontSize="small" color="primary" /> Web App Configuration
          </Typography>
          <Tooltip title="Paste a firebaseConfig object from clipboard to auto-fill">
            <Button size="small" variant="outlined" startIcon={<PasteIcon />}
              onClick={handlePasteConfig}>
              Import from clipboard
            </Button>
          </Tooltip>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5 }}>
          <TextField label="API Key" fullWidth
            value={formData.fcm_apiKey} onChange={handleChange('fcm_apiKey')} />
          <TextField label="Auth Domain" fullWidth
            value={formData.fcm_authDomain} onChange={handleChange('fcm_authDomain')}
            placeholder="your-project.firebaseapp.com" />
          <TextField label="Project ID" fullWidth
            value={formData.fcm_projectId} onChange={handleChange('fcm_projectId')} />
          <TextField label="Storage Bucket" fullWidth
            value={formData.fcm_storageBucket} onChange={handleChange('fcm_storageBucket')}
            placeholder="your-project.appspot.com" />
          <TextField label="Messaging Sender ID" fullWidth
            value={formData.fcm_messagingSenderId} onChange={handleChange('fcm_messagingSenderId')} />
          <TextField label="App ID" fullWidth
            value={formData.fcm_appId} onChange={handleChange('fcm_appId')} />
          <TextField label="Measurement ID (optional)" fullWidth
            value={formData.fcm_measurementId} onChange={handleChange('fcm_measurementId')}
            placeholder="G-XXXXXXXXXX" />
          <TextField label="VAPID Key (Web Push certificate)" fullWidth
            value={formData.fcm_vapidKey} onChange={handleChange('fcm_vapidKey')} />
        </Box>

        <Divider sx={{ my: 4 }} />

        {/* Server credentials */}
        <Typography variant="subtitle1" fontWeight="bold"
          sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <VpnKeyIcon fontSize="small" color="primary" /> Server Credentials (Service Account)
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <TextField label="Client Email" fullWidth
            value={formData.fcm_clientEmail} onChange={handleChange('fcm_clientEmail')}
            placeholder="firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com" />
          <TextField
            label="Private Key" fullWidth multiline
            minRows={showPrivateKey ? 4 : 1}
            type={showPrivateKey ? 'text' : 'password'}
            value={formData.fcm_privateKey} onChange={handleChange('fcm_privateKey')}
            placeholder="-----BEGIN PRIVATE KEY----- ... -----END PRIVATE KEY-----"
            helperText="Paste the private_key value from your service account JSON."
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPrivateKey((s) => !s)} edge="end">
                    {showPrivateKey ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </Box>

        {/* Action buttons */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 4, flexWrap: 'wrap' }}>
          <Button
            variant="outlined"
            size="large"
            startIcon={testing ? <CircularProgress size={18} /> : <TestIcon />}
            onClick={handleTest}
            disabled={testing || updateMutation.isPending}
            sx={{ px: 3 }}
          >
            {testing ? 'Testing…' : 'Test Connection'}
          </Button>
          <Button
            variant="contained"
            size="large"
            startIcon={updateMutation.isPending ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
            onClick={handleSubmit}
            disabled={updateMutation.isPending || testing}
            sx={{ px: 4 }}
          >
            {updateMutation.isPending ? 'Saving...' : 'Save Configuration'}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default AdminNotification;
