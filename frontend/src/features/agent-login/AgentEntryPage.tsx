/**
 * AgentEntryPage — mounted at /agent/login
 *
 * Two modes:
 * 1. Auto-login  — URL contains ?token=<JWT>  (owner clicked "Auto Login")
 *    → stores the token and navigates to /agent/panel
 *
 * 2. Manual login — no token in URL
 *    → shows the agent credential form that calls POST /api/agent/login
 */
import { useEffect, useState } from 'react';
import {
  Box, Paper, Typography, TextField, Button,
  CircularProgress, IconButton, InputAdornment, Divider, Alert,
} from '@mui/material';
import {
  WhatsApp as WAIcon,
  Email as EmailIcon,
  Lock as LockIcon,
  Visibility as ShowIcon,
  VisibilityOff as HideIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { client } from '../../api/client';
import toast from 'react-hot-toast';

const GREEN = '#008069';
const GREEN_LIGHT = '#e7f7ee';
const GREEN_GRAD = 'linear-gradient(135deg, #008069 0%, #25d366 100%)';

const AgentEntryPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [autoProcessing, setAutoProcessing] = useState(false);

  // ── Handle auto-login token from URL ──
  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) return;

    setAutoProcessing(true);
    // Store in both storages — localStorage persists; sessionStorage for tab isolation
    localStorage.setItem('agent_token', token);
    sessionStorage.setItem('agent_token', token);

    // Small delay so the "Connecting…" state is visible
    setTimeout(() => {
      navigate('/agent/panel', { replace: true });
    }, 600);
  }, [searchParams, navigate]);

  // ── Manual login mutation ──
  const loginMutation = useMutation({
    mutationFn: (d: { email: string; password: string }) =>
      client.post('/api/agent/login', d),
    onSuccess: (res) => {
      if (res.data?.success && res.data?.token) {
        localStorage.setItem('agent_token', res.data.token);
        sessionStorage.setItem('agent_token', res.data.token);
        toast.success('Welcome!');
        navigate('/agent/panel', { replace: true });
      } else {
        toast.error(res.data?.msg || 'Invalid credentials');
      }
    },
    onError: (e: any) => {
      toast.error(e.response?.data?.msg || 'Login failed');
    },
  });

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!email || !password) { toast.error('Enter email and password'); return; }
    loginMutation.mutate({ email, password });
  };

  // ── Auto-login loading screen ──
  if (autoProcessing) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: GREEN_GRAD,
          gap: 2,
        }}
      >
        <Box
          sx={{
            width: 64,
            height: 64,
            borderRadius: '18px',
            bgcolor: 'rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <WAIcon sx={{ fontSize: 36, color: '#fff' }} />
        </Box>
        <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '1.2rem' }}>
          WhatsCRM Agent
        </Typography>
        <CircularProgress sx={{ color: 'rgba(255,255,255,0.8)' }} size={28} />
        <Typography sx={{ color: 'rgba(255,255,255,0.75)', fontSize: 14 }}>
          Connecting to your session…
        </Typography>
      </Box>
    );
  }

  // ── Manual login form ──
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        background: 'linear-gradient(160deg, #f0fdf4 0%, #e0f2fe 100%)',
      }}
    >
      {/* Left brand panel */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '42%',
          background: GREEN_GRAD,
          p: 6,
          gap: 3,
        }}
      >
        <Box
          sx={{
            width: 72,
            height: 72,
            borderRadius: '20px',
            bgcolor: 'rgba(255,255,255,0.18)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <WAIcon sx={{ fontSize: 40, color: '#fff' }} />
        </Box>
        <Box sx={{ textAlign: 'center' }}>
          <Typography sx={{ fontSize: '2rem', fontWeight: 800, color: '#fff', lineHeight: 1.15, mb: 1 }}>
            Agent Panel
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 15, lineHeight: 1.7, maxWidth: 280 }}>
            Log in to manage your assigned conversations and tasks.
          </Typography>
        </Box>
        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1.5, width: '100%', maxWidth: 280 }}>
          {[
            'View assigned chats',
            'Send & receive messages',
            'Complete assigned tasks',
            'Track daily activity',
          ].map((f) => (
            <Box key={f} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <CheckIcon sx={{ fontSize: 18, color: '#a7f3d0' }} />
              <Typography sx={{ color: 'rgba(255,255,255,0.9)', fontSize: 13.5 }}>{f}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Right form panel */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: { xs: 2, sm: 4 },
        }}
      >
        <Paper
          elevation={0}
          sx={{
            width: '100%',
            maxWidth: 420,
            borderRadius: 4,
            border: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
            bgcolor: 'background.paper',
          }}
        >
          {/* Card header */}
          <Box
            sx={{
              px: 4,
              pt: 4,
              pb: 3,
              textAlign: 'center',
              borderBottom: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: '14px',
                background: GREEN_GRAD,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 2,
              }}
            >
              <WAIcon sx={{ color: '#fff', fontSize: 28 }} />
            </Box>
            <Typography fontWeight={800} fontSize="1.35rem" color="text.primary">
              Agent Sign In
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              Sign in to your agent account
            </Typography>
          </Box>

          {/* Form */}
          <Box sx={{ px: 4, py: 3.5 }}>
            <form onSubmit={handleSubmit} noValidate>
              <TextField
                label="Email address"
                type="email"
                fullWidth
                size="small"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loginMutation.isPending}
                sx={{ mb: 2, '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <EmailIcon sx={{ fontSize: 17, color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <TextField
                label="Password"
                type={showPass ? 'text' : 'password'}
                fullWidth
                size="small"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loginMutation.isPending}
                sx={{ mb: 3, '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockIcon sx={{ fontSize: 17, color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton size="small" onClick={() => setShowPass(!showPass)} edge="end">
                          {showPass
                            ? <HideIcon sx={{ fontSize: 17 }} />
                            : <ShowIcon sx={{ fontSize: 17 }} />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <Button
                type="submit"
                variant="contained"
                fullWidth
                size="large"
                disabled={loginMutation.isPending}
                sx={{
                  fontWeight: 700,
                  textTransform: 'none',
                  fontSize: 15,
                  borderRadius: 2,
                  background: GREEN_GRAD,
                  boxShadow: '0 4px 12px rgba(0,128,105,0.3)',
                  '&:hover': { background: GREEN_GRAD, opacity: 0.92, boxShadow: 'none' },
                  '&:disabled': { bgcolor: 'action.disabledBackground', color: 'text.disabled' },
                }}
              >
                {loginMutation.isPending
                  ? <CircularProgress size={22} color="inherit" />
                  : 'Sign In as Agent'}
              </Button>

              <Divider sx={{ my: 2.5, color: 'text.disabled', fontSize: 12 }}>or</Divider>

              <Alert
                severity="info"
                icon={<WAIcon sx={{ fontSize: 16 }} />}
                sx={{ borderRadius: 2, fontSize: 12.5 }}
              >
                If your manager shared an auto-login link, open it directly — no password needed.
              </Alert>

              <Box sx={{ textAlign: 'center', mt: 2.5 }}>
                <Typography
                  variant="caption"
                  onClick={() => navigate('/user/login')}
                  sx={{
                    color: 'text.secondary',
                    cursor: 'pointer',
                    '&:hover': { color: GREEN, textDecoration: 'underline' },
                  }}
                >
                  Not an agent? Owner Login →
                </Typography>
              </Box>
            </form>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default AgentEntryPage;
