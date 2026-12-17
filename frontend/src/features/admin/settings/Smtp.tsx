import { useState, useEffect } from 'react';
import {
  Box, Button, Paper, TextField, Typography,
  Alert, CircularProgress, Divider, InputAdornment,
  IconButton, Chip,
} from '@mui/material';
import {
  Save as SaveIcon,
  Email as EmailIcon,
  Send as SendIcon,
  Refresh as RefreshIcon,
  Visibility as ShowIcon,
  VisibilityOff as HideIcon,
  CheckCircle as CheckIcon,
  Info as InfoIcon,
  Router as HostIcon,
  Lock as PassIcon,
  Person as UserIcon,
  Settings as PortIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../../api/client';
import PageLoader from '../../../components/common/PageLoader';
import toast from 'react-hot-toast';

interface SmtpSettings {
  id?: number | string;
  email?: string;
  host?: string;
  port?: string;
  username?: string;
  password?: string;
}

// ─── colour tokens ────────────────────────────────────────────────────────────
const BLUE = '#0284c7';
const BLUE_LIGHT = '#e0f2fe';

const AdminSmtp = () => {
  const qc = useQueryClient();
  const [showPass, setShowPass] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [formData, setFormData] = useState<SmtpSettings>({
    email: '', host: '', port: '587', username: '', password: '',
  });

  // ── Load ──
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-smtp'],
    queryFn: () => client.get('/api/admin/get_smtp'),
  });

  useEffect(() => {
    const s = data?.data?.data;
    if (s) {
      setFormData({
        id: s.id,
        email: s.email || '',
        host: s.host || '',
        port: s.port || '587',
        username: s.username || '',
        password: s.password || '',
      });
    }
  }, [data]);

  // ── Save ──
  const saveMutation = useMutation({
    mutationFn: (payload: SmtpSettings) => client.post('/api/admin/update_smtp', payload),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('SMTP settings saved!');
        qc.invalidateQueries({ queryKey: ['admin-smtp'] });
      } else {
        toast.error(res.data?.msg || 'Failed to save');
      }
    },
    onError: (e: any) => toast.error(e.response?.data?.msg || 'Failed to save'),
  });

  // ── Test ──
  const testMutation = useMutation({
    mutationFn: (to: string) =>
      client.post('/api/admin/send_test_email', {
        email: formData.email,
        host: formData.host,
        port: formData.port,
        username: formData.username,
        password: formData.password,
        to,
      }),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Test email sent successfully!');
        setTestEmail('');
      } else {
        toast.error(res.data?.msg || 'Failed to send test email');
      }
    },
    onError: (e: any) => toast.error(e.response?.data?.msg || 'Failed to send test email'),
  });

  const allFilled = !!(formData.email && formData.host && formData.port && formData.username && formData.password);

  const handleSave = () => {
    if (!allFilled) { toast.error('Please fill all SMTP fields'); return; }
    saveMutation.mutate(formData);
  };

  const handleTest = () => {
    if (!testEmail) { toast.error('Enter a test email address'); return; }
    if (!allFilled) { toast.error('Fill all SMTP settings before testing'); return; }
    testMutation.mutate(testEmail);
  };

  const field = (e: React.ChangeEvent<HTMLInputElement>) =>
    setFormData((p) => ({ ...p, [e.target.name]: e.target.value }));

  // ── Loading / error ──
  if (isLoading) {
    return <PageLoader inline subtitle="Loading SMTP settings…" />;
  }
  if (error) {
    return (
      <Alert severity="error" sx={{ borderRadius: 2 }}>
        Failed to load SMTP settings
      </Alert>
    );
  }

  return (
    <Box sx={{ maxWidth: 720, mx: 'auto' }}>

      {/* ── PAGE HEADER ── */}
      <Paper
        elevation={0}
        sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            px: 3,
            py: 2.25,
            background: `linear-gradient(135deg, ${BLUE} 0%, #38bdf8 100%)`,
            flexWrap: 'wrap',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 50,
                height: 50,
                borderRadius: '12px',
                bgcolor: 'rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <EmailIcon sx={{ fontSize: 26, color: '#fff' }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '1.15rem', color: '#fff', lineHeight: 1.2 }}>
                SMTP Settings
              </Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: '13px' }}>
                Configure email server for sending notifications
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshIcon sx={{ fontSize: 16 }} />}
              onClick={() => refetch()}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.5)',
                '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.12)' },
              }}
            >
              Refresh
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={
                saveMutation.isPending
                  ? <CircularProgress size={14} color="inherit" />
                  : <SaveIcon sx={{ fontSize: 16 }} />
              }
              onClick={handleSave}
              disabled={saveMutation.isPending}
              sx={{
                textTransform: 'none',
                fontWeight: 700,
                bgcolor: '#fff',
                color: BLUE,
                boxShadow: 'none',
                '&:hover': { bgcolor: '#e0f2fe', boxShadow: 'none' },
              }}
            >
              {saveMutation.isPending ? 'Saving…' : 'Save Settings'}
            </Button>
          </Box>
        </Box>
      </Paper>

      {/* ── EMAIL SERVER CONFIGURATION ── */}
      <Paper
        elevation={0}
        sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}
      >
        {/* Section header */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            px: 2.5,
            py: 1.75,
            bgcolor: 'action.hover',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <HostIcon sx={{ fontSize: 18, color: BLUE }} />
          <Typography fontWeight={700} fontSize={13} sx={{ color: 'text.primary', letterSpacing: '0.3px' }}>
            EMAIL SERVER CONFIGURATION
          </Typography>
        </Box>

        <Box sx={{ p: 3 }}>
          {/* Row 1: Host + Port */}
          <Box sx={{ display: 'flex', gap: 2, mb: 2.5 }}>
            <TextField
              name="host"
              label="SMTP Host"
              placeholder="smtp.gmail.com"
              size="small"
              fullWidth
              value={formData.host}
              onChange={field}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <HostIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: BLUE } }}
            />
            <TextField
              name="port"
              label="Port"
              placeholder="587"
              size="small"
              value={formData.port}
              onChange={field}
              sx={{
                width: 110,
                flexShrink: 0,
                '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: BLUE },
              }}
            />
          </Box>

          {/* Row 2: From Email */}
          <TextField
            name="email"
            label="From Email Address"
            placeholder="noreply@yourdomain.com"
            size="small"
            fullWidth
            value={formData.email}
            onChange={field}
            sx={{ mb: 2.5, '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: BLUE } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              },
            }}
          />

          {/* Row 3: Username */}
          <TextField
            name="username"
            label="SMTP Username"
            placeholder="your-email@domain.com"
            size="small"
            fullWidth
            value={formData.username}
            onChange={field}
            sx={{ mb: 2.5, '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: BLUE } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <UserIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              },
            }}
          />

          {/* Row 4: Password */}
          <TextField
            name="password"
            label="SMTP Password"
            type={showPass ? 'text' : 'password'}
            placeholder="••••••••"
            size="small"
            fullWidth
            value={formData.password}
            onChange={field}
            sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: BLUE } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <PassIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setShowPass(!showPass)}
                      edge="end"
                    >
                      {showPass
                        ? <HideIcon sx={{ fontSize: 18 }} />
                        : <ShowIcon sx={{ fontSize: 18 }} />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          {/* Status indicator */}
          {allFilled && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 2 }}>
              <CheckIcon sx={{ fontSize: 15, color: '#16a34a' }} />
              <Typography variant="caption" sx={{ color: '#16a34a', fontWeight: 600 }}>
                All fields filled — ready to save
              </Typography>
            </Box>
          )}
        </Box>
      </Paper>

      {/* ── TEST EMAIL ── */}
      <Paper
        elevation={0}
        sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            px: 2.5,
            py: 1.75,
            bgcolor: 'action.hover',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <SendIcon sx={{ fontSize: 18, color: '#16a34a' }} />
          <Typography fontWeight={700} fontSize={13} sx={{ color: 'text.primary' }}>
            TEST EMAIL CONFIGURATION
          </Typography>
        </Box>

        <Box sx={{ p: 3 }}>
          <Typography variant="body2" color="text.secondary" mb={2.5} fontSize={13}>
            Send a test email to verify your SMTP configuration is working correctly.
          </Typography>

          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
            <TextField
              label="Test Email Address"
              placeholder="test@example.com"
              size="small"
              fullWidth
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleTest()}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: '#16a34a' } }}
            />
            <Button
              variant="contained"
              startIcon={
                testMutation.isPending
                  ? <CircularProgress size={15} color="inherit" />
                  : <SendIcon sx={{ fontSize: 16 }} />
              }
              onClick={handleTest}
              disabled={!testEmail || testMutation.isPending}
              sx={{
                textTransform: 'none',
                fontWeight: 700,
                bgcolor: '#16a34a',
                whiteSpace: 'nowrap',
                px: 3,
                flexShrink: 0,
                boxShadow: 'none',
                '&:hover': { bgcolor: '#15803d', boxShadow: 'none' },
                '&:disabled': { bgcolor: 'action.disabledBackground', color: 'text.disabled' },
              }}
            >
              {testMutation.isPending ? 'Sending…' : 'Send Test'}
            </Button>
          </Box>

          {!allFilled && (
            <Alert
              severity="warning"
              icon={<InfoIcon sx={{ fontSize: 16 }} />}
              sx={{ mt: 2, borderRadius: 2, fontSize: 12.5 }}
            >
              Fill and save your SMTP settings above before sending a test email.
            </Alert>
          )}
        </Box>
      </Paper>

      {/* ── HELP ── */}
      <Paper
        elevation={0}
        sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', p: 2.5, bgcolor: 'action.hover' }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <InfoIcon sx={{ fontSize: 16, color: BLUE }} />
          <Typography fontWeight={700} fontSize={13} sx={{ color: 'text.primary' }}>
            Common SMTP Settings
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
          {[
            { name: 'Gmail', host: 'smtp.gmail.com', port: '587' },
            { name: 'Outlook', host: 'smtp.office365.com', port: '587' },
            { name: 'Hostinger', host: 'smtp.hostinger.com', port: '465' },
            { name: 'Yahoo', host: 'smtp.mail.yahoo.com', port: '587' },
          ].map((p) => (
            <Box
              key={p.name}
              onClick={() =>
                setFormData((prev) => ({ ...prev, host: p.host, port: p.port }))
              }
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1.5,
                py: 0.75,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
                cursor: 'pointer',
                transition: 'all 0.15s',
                '&:hover': { borderColor: BLUE, bgcolor: BLUE_LIGHT },
              }}
            >
              <Typography fontSize={12.5} fontWeight={600} sx={{ color: 'text.primary' }}>
                {p.name}
              </Typography>
              <Chip
                label={`${p.host} : ${p.port}`}
                size="small"
                sx={{ height: 18, fontSize: 10, bgcolor: 'action.hover', color: 'text.secondary' }}
              />
            </Box>
          ))}
        </Box>
        <Typography variant="caption" color="text.secondary" lineHeight={1.8} display="block">
          Common ports: <strong>587</strong> (TLS/STARTTLS) · <strong>465</strong> (SSL) · <strong>25</strong> (Legacy)<br />
          Gmail: Enable "App Password" in Google Account → Security → 2-Step Verification<br />
          Click a provider above to auto-fill the host and port fields.
        </Typography>
      </Paper>
    </Box>
  );
};

export default AdminSmtp;
