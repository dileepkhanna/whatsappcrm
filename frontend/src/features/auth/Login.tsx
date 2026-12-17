import { useState } from 'react';
import {
  Box, Paper, TextField, Button, Typography, IconButton,
  InputAdornment, CircularProgress, Divider, Alert,
} from '@mui/material';
import {
  Visibility as ShowIcon,
  VisibilityOff as HideIcon,
  Email as EmailIcon,
  Lock as LockIcon,
  WhatsApp as WAIcon,
  ArrowBack as BackIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authAPI } from '../../api/auth.service';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

const GREEN = '#008069';
const GREEN_LIGHT = '#e7f7ee';
const GREEN_GRAD = 'linear-gradient(135deg, #008069 0%, #25d366 100%)';

const Login = () => {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  // views: 'login' | 'forgot' | 'forgot-sent'
  const [view, setView] = useState<'login' | 'forgot' | 'forgot-sent'>('login');
  const [showPass, setShowPass] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');

  // ── Login mutation ──
  const loginMutation = useMutation({
    mutationFn: authAPI.login,
    onSuccess: async (res) => {
      if (res.data.success && res.data.token) {
        localStorage.setItem('wacrm_token', res.data.token);
        localStorage.setItem('wacrm_role', 'user');
        try {
          const me = await authAPI.getMe(true);
          const u = me?.data?.data || me?.data || {};
          setAuth({
            id: u.id || 0, uid: u.uid || '',
            name: u.name || email.split('@')[0],
            email: u.email || email,
            role: 'user',
            contact: u.contact,
            plan: u.plan,
          }, res.data.token);
        } catch {
          setAuth({ id: 0, uid: '', name: email.split('@')[0], email, role: 'user' }, res.data.token);
        }
        toast.success('Welcome back!');
        navigate('/user');
      } else {
        toast.error(res.data.msg || 'Login failed');
      }
    },
    onError: (e: any) => toast.error(e.response?.data?.msg || 'Login failed'),
  });

  // ── Forgot-password mutation ──
  const forgotMutation = useMutation({
    mutationFn: (em: string) => authAPI.sendRecovery(em),
    onSuccess: (res) => {
      // Only a real success means the email went out; failures (SMTP not set
      // up, mail server rejected the sender…) also carry a msg, so show it.
      if (res.data?.success) {
        setView('forgot-sent');
      } else {
        toast.error(res.data?.msg || 'Could not send recovery email');
      }
    },
    onError: (e: any) => toast.error(e.response?.data?.msg || 'Something went wrong'),
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { toast.error('Please fill in all fields'); return; }
    localStorage.removeItem('wacrm_token');
    localStorage.removeItem('wacrm_role');
    localStorage.removeItem('wacrm_user');
    loginMutation.mutate({ email, password });
  };

  const handleForgot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) { toast.error('Enter your email address'); return; }
    forgotMutation.mutate(forgotEmail);
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        bgcolor: '#f0f4f8',
        background: 'linear-gradient(160deg, #f0fdf4 0%, #e0f2fe 100%)',
      }}
    >
      {/* Left brand panel — hidden on mobile */}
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
        <Box sx={{ width: 72, height: 72, borderRadius: '20px', bgcolor: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <WAIcon sx={{ fontSize: 40, color: '#fff' }} />
        </Box>
        <Box sx={{ textAlign: 'center' }}>
          <Typography sx={{ fontSize: '2rem', fontWeight: 800, color: '#fff', lineHeight: 1.15, mb: 1 }}>
            WhatsCRM
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 15, lineHeight: 1.7, maxWidth: 280 }}>
            Manage WhatsApp conversations, campaigns & automation from one place.
          </Typography>
        </Box>
        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1.5, width: '100%', maxWidth: 280 }}>
          {['Automation Flow Builder', 'Campaign Broadcasting', 'Multi-Agent Inbox', 'Meta Cloud API'].map((f) => (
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
            {view === 'login' && (
              <>
                <Typography fontWeight={800} fontSize="1.35rem" color="text.primary">Sign in</Typography>
                <Typography variant="body2" color="text.secondary" mt={0.5}>
                  Welcome back to WhatsCRM
                </Typography>
              </>
            )}
            {view === 'forgot' && (
              <>
                <Typography fontWeight={800} fontSize="1.35rem" color="text.primary">Forgot Password</Typography>
                <Typography variant="body2" color="text.secondary" mt={0.5}>
                  We'll send a recovery link to your email
                </Typography>
              </>
            )}
            {view === 'forgot-sent' && (
              <>
                <Typography fontWeight={800} fontSize="1.35rem" color="text.primary">Check your inbox</Typography>
                <Typography variant="body2" color="text.secondary" mt={0.5}>
                  Recovery link sent successfully
                </Typography>
              </>
            )}
          </Box>

          {/* Card body */}
          <Box sx={{ px: 4, py: 3.5 }}>

            {/* ── LOGIN VIEW ── */}
            {view === 'login' && (
              <form onSubmit={handleLogin} noValidate>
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
                  sx={{ mb: 1.5, '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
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
                            {showPass ? <HideIcon sx={{ fontSize: 17 }} /> : <ShowIcon sx={{ fontSize: 17 }} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                {/* Forgot password link */}
                <Box sx={{ textAlign: 'right', mb: 2.5 }}>
                  <Typography
                    variant="caption"
                    onClick={() => { setForgotEmail(email); setView('forgot'); }}
                    sx={{ color: GREEN, cursor: 'pointer', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}
                  >
                    Forgot password?
                  </Typography>
                </Box>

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
                    boxShadow: `0 4px 12px rgba(0,128,105,0.3)`,
                    '&:hover': { background: GREEN_GRAD, opacity: 0.92, boxShadow: 'none' },
                    '&:disabled': { bgcolor: 'action.disabledBackground', color: 'text.disabled' },
                  }}
                >
                  {loginMutation.isPending ? <CircularProgress size={22} color="inherit" /> : 'Sign In'}
                </Button>

                <Divider sx={{ my: 2.5, color: 'text.disabled', fontSize: 12 }}>or</Divider>

                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Don't have an account?{' '}
                    <Typography
                      component="span"
                      onClick={() => navigate('/user/signup')}
                      sx={{ color: GREEN, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                    >
                      Create one
                    </Typography>
                  </Typography>
                  <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 1.5 }}>
                    Admin?{' '}
                    <Typography
                      component="span"
                      variant="caption"
                      onClick={() => navigate('/admin/login')}
                      sx={{ color: 'text.secondary', fontWeight: 600, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                    >
                      Admin Login →
                    </Typography>
                  </Typography>
                </Box>
              </form>
            )}

            {/* ── FORGOT VIEW ── */}
            {view === 'forgot' && (
              <form onSubmit={handleForgot} noValidate>
                <Alert severity="info" sx={{ mb: 2.5, borderRadius: 2, fontSize: 13 }}>
                  Enter your account email. If it exists, we'll send a reset link.
                </Alert>

                <TextField
                  label="Email address"
                  type="email"
                  fullWidth
                  size="small"
                  autoFocus
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  disabled={forgotMutation.isPending}
                  sx={{ mb: 2.5, '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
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

                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  size="large"
                  disabled={forgotMutation.isPending || !forgotEmail}
                  sx={{
                    fontWeight: 700,
                    textTransform: 'none',
                    fontSize: 15,
                    borderRadius: 2,
                    background: GREEN_GRAD,
                    boxShadow: 'none',
                    '&:hover': { background: GREEN_GRAD, opacity: 0.92 },
                    '&:disabled': { bgcolor: 'action.disabledBackground', color: 'text.disabled' },
                    mb: 1.5,
                  }}
                >
                  {forgotMutation.isPending ? <CircularProgress size={22} color="inherit" /> : 'Send Recovery Link'}
                </Button>

                <Button
                  fullWidth
                  variant="text"
                  startIcon={<BackIcon sx={{ fontSize: 16 }} />}
                  onClick={() => setView('login')}
                  sx={{ textTransform: 'none', color: 'text.secondary', fontWeight: 600 }}
                >
                  Back to Sign In
                </Button>
              </form>
            )}

            {/* ── FORGOT SENT VIEW ── */}
            {view === 'forgot-sent' && (
              <Box sx={{ textAlign: 'center' }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    bgcolor: GREEN_LIGHT,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 2,
                  }}
                >
                  <CheckIcon sx={{ fontSize: 34, color: GREEN }} />
                </Box>
                <Typography fontWeight={700} mb={1} color="text.primary">
                  Recovery email sent!
                </Typography>
                <Typography variant="body2" color="text.secondary" mb={3} sx={{ lineHeight: 1.7 }}>
                  We've sent a password reset link to{' '}
                  <strong>{forgotEmail}</strong>. Check your inbox and follow
                  the link. The link expires in 1 hour.
                </Typography>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => { setView('login'); setForgotEmail(''); }}
                  sx={{
                    textTransform: 'none',
                    fontWeight: 700,
                    borderColor: GREEN,
                    color: GREEN,
                    borderRadius: 2,
                    '&:hover': { bgcolor: GREEN_LIGHT, borderColor: GREEN },
                  }}
                >
                  Back to Sign In
                </Button>
              </Box>
            )}

          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default Login;
