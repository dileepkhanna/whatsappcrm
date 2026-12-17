import { useState } from 'react';
import {
  Box, Paper, TextField, Button, Typography, IconButton,
  InputAdornment, CircularProgress, Divider, Checkbox,
  FormControlLabel, Alert,
} from '@mui/material';
import {
  Visibility as ShowIcon,
  VisibilityOff as HideIcon,
  Email as EmailIcon,
  Lock as LockIcon,
  Person as PersonIcon,
  Phone as PhoneIcon,
  WhatsApp as WAIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authAPI } from '../../api/auth.service';
import toast from 'react-hot-toast';

const GREEN = '#008069';
const GREEN_LIGHT = '#e7f7ee';
const GREEN_GRAD = 'linear-gradient(135deg, #008069 0%, #25d366 100%)';

const Signup = () => {
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    mobile_with_country_code: '',
    acceptPolicy: false,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, checked, type } = e.target;
    setForm((p) => ({ ...p, [name]: type === 'checkbox' ? checked : value }));
  };

  const signupMutation = useMutation({
    mutationFn: authAPI.signup,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success(res.data.msg || 'Account created! Please sign in.');
        navigate('/user/login');
      } else {
        toast.error(res.data?.msg || 'Signup failed');
      }
    },
    onError: (e: any) => toast.error(e.response?.data?.msg || 'Signup failed'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { name, email, password, mobile_with_country_code, acceptPolicy } = form;
    if (!name || !email || !password || !mobile_with_country_code) {
      toast.error('Please fill in all fields');
      return;
    }
    if (!acceptPolicy) {
      toast.error('Please accept the Terms & Privacy Policy');
      return;
    }
    signupMutation.mutate(form);
  };

  const busy = signupMutation.isPending;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        background: 'linear-gradient(160deg, #f0fdf4 0%, #e0f2fe 100%)',
      }}
    >
      {/* ── Left brand panel ── */}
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
            WhatsCRM
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 15, lineHeight: 1.7, maxWidth: 280 }}>
            Join thousands of businesses managing WhatsApp conversations at scale.
          </Typography>
        </Box>
        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1.5, width: '100%', maxWidth: 280 }}>
          {['Free to get started', 'Automation Flow Builder', 'Campaign Broadcasting', 'Multi-Agent Inbox'].map((f) => (
            <Box key={f} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <CheckIcon sx={{ fontSize: 18, color: '#a7f3d0' }} />
              <Typography sx={{ color: 'rgba(255,255,255,0.9)', fontSize: 13.5 }}>{f}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* ── Right form panel ── */}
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
              Create Account
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              Sign up for WhatsCRM — it's free
            </Typography>
          </Box>

          {/* Card body */}
          <Box sx={{ px: 4, py: 3.5 }}>
            <form onSubmit={handleSubmit} noValidate>
              {/* Full Name */}
              <TextField
                label="Full Name"
                name="name"
                fullWidth
                size="small"
                value={form.name}
                onChange={handleChange}
                disabled={busy}
                sx={{ mb: 2, '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <PersonIcon sx={{ fontSize: 17, color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              {/* Email */}
              <TextField
                label="Email address"
                name="email"
                type="email"
                fullWidth
                size="small"
                value={form.email}
                onChange={handleChange}
                disabled={busy}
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

              {/* Phone */}
              <TextField
                label="Phone (with country code)"
                name="mobile_with_country_code"
                fullWidth
                size="small"
                placeholder="+91 9876543210"
                value={form.mobile_with_country_code}
                onChange={handleChange}
                disabled={busy}
                sx={{ mb: 2, '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <PhoneIcon sx={{ fontSize: 17, color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              {/* Password */}
              <TextField
                label="Password"
                name="password"
                type={showPass ? 'text' : 'password'}
                fullWidth
                size="small"
                value={form.password}
                onChange={handleChange}
                disabled={busy}
                sx={{ mb: 2, '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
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

              {/* Accept policy */}
              <FormControlLabel
                control={
                  <Checkbox
                    name="acceptPolicy"
                    size="small"
                    checked={form.acceptPolicy}
                    onChange={handleChange}
                    disabled={busy}
                    sx={{ color: 'text.secondary', '&.Mui-checked': { color: GREEN } }}
                  />
                }
                label={
                  <Typography variant="body2" color="text.secondary" fontSize={12.5}>
                    I accept the{' '}
                    <Typography component="span" variant="body2" fontSize={12.5} sx={{ color: GREEN, fontWeight: 600 }}>
                      Terms of Service
                    </Typography>
                    {' '}and{' '}
                    <Typography component="span" variant="body2" fontSize={12.5} sx={{ color: GREEN, fontWeight: 600 }}>
                      Privacy Policy
                    </Typography>
                  </Typography>
                }
                sx={{ mb: 2.5, alignItems: 'flex-start', '& .MuiCheckbox-root': { mt: -0.5 } }}
              />

              {/* Submit */}
              <Button
                type="submit"
                variant="contained"
                fullWidth
                size="large"
                disabled={busy || !form.acceptPolicy}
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
                {busy ? <CircularProgress size={22} color="inherit" /> : 'Create Account'}
              </Button>

              <Divider sx={{ my: 2.5, color: 'text.disabled', fontSize: 12 }}>or</Divider>

              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Already have an account?{' '}
                  <Typography
                    component="span"
                    onClick={() => navigate('/user/login')}
                    sx={{ color: GREEN, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                  >
                    Sign in
                  </Typography>
                </Typography>
              </Box>
            </form>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default Signup;
