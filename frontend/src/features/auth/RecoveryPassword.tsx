import { useState } from 'react';
import {
  Box, Paper, TextField, Button, Typography, IconButton,
  InputAdornment, CircularProgress, Alert,
} from '@mui/material';
import {
  Lock as LockIcon,
  Visibility as ShowIcon,
  VisibilityOff as HideIcon,
  WhatsApp as WAIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authAPI } from '../../api/auth.service';
import toast from 'react-hot-toast';

const GREEN = '#008069';
const GREEN_LIGHT = '#e7f7ee';
const GREEN_GRAD = 'linear-gradient(135deg, #008069 0%, #25d366 100%)';

const RecoveryPassword = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [done, setDone] = useState(false);

  const mismatch = confirm.length > 0 && password !== confirm;
  const ready = password.length >= 6 && password === confirm && !!token;

  const resetMutation = useMutation({
    mutationFn: () => authAPI.modifyPassword(password, token!),
    onSuccess: (res) => {
      if (res.data?.success) {
        setDone(true);
        toast.success('Password updated successfully!');
      } else {
        toast.error(res.data?.msg || 'Failed to reset password');
      }
    },
    onError: (e: any) => {
      toast.error(e.response?.data?.msg || 'Something went wrong');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    resetMutation.mutate();
  };

  // Invalid / missing token
  if (!token) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(160deg, #f0fdf4 0%, #e0f2fe 100%)' }}>
        <Paper elevation={0} sx={{ p: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', maxWidth: 400, width: '100%', textAlign: 'center' }}>
          <ErrorIcon sx={{ fontSize: 52, color: '#ef4444', mb: 2 }} />
          <Typography fontWeight={700} fontSize="1.2rem" mb={1} color="text.primary">Invalid Reset Link</Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            This password reset link is invalid or has already been used.
          </Typography>
          <Button
            variant="contained"
            fullWidth
            onClick={() => navigate('/user/login')}
            sx={{ textTransform: 'none', fontWeight: 700, background: GREEN_GRAD, borderRadius: 2, boxShadow: 'none' }}
          >
            Back to Sign In
          </Button>
        </Paper>
      </Box>
    );
  }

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
            Set a new secure password for your account.
          </Typography>
        </Box>
        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1.25, width: '100%', maxWidth: 280 }}>
          {[
            'At least 6 characters',
            'Mix letters and numbers',
            'Avoid common passwords',
            'Link expires after 1 hour',
          ].map((tip) => (
            <Box key={tip} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <CheckIcon sx={{ fontSize: 17, color: '#a7f3d0' }} />
              <Typography sx={{ color: 'rgba(255,255,255,0.9)', fontSize: 13.5 }}>{tip}</Typography>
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
                background: done ? GREEN_GRAD : 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 2,
              }}
            >
              {done
                ? <CheckIcon sx={{ color: '#fff', fontSize: 28 }} />
                : <LockIcon sx={{ color: '#fff', fontSize: 28 }} />}
            </Box>
            <Typography fontWeight={800} fontSize="1.35rem" color="text.primary">
              {done ? 'Password Updated!' : 'Set New Password'}
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              {done
                ? 'You can now sign in with your new password'
                : 'Enter a new password for your account'}
            </Typography>
          </Box>

          {/* Card body */}
          <Box sx={{ px: 4, py: 3.5 }}>

            {/* ── Success state ── */}
            {done ? (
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
                    mb: 2.5,
                  }}
                >
                  <CheckIcon sx={{ fontSize: 36, color: GREEN }} />
                </Box>
                <Typography variant="body2" color="text.secondary" mb={3} sx={{ lineHeight: 1.7 }}>
                  Your password has been changed successfully. You can now sign in
                  with your new credentials.
                </Typography>
                <Button
                  variant="contained"
                  fullWidth
                  size="large"
                  onClick={() => navigate('/user/login')}
                  sx={{
                    fontWeight: 700,
                    textTransform: 'none',
                    fontSize: 15,
                    borderRadius: 2,
                    background: GREEN_GRAD,
                    boxShadow: 'none',
                    '&:hover': { background: GREEN_GRAD, opacity: 0.92 },
                  }}
                >
                  Sign In Now
                </Button>
              </Box>
            ) : (
              /* ── Form state ── */
              <form onSubmit={handleSubmit} noValidate>
                {/* New password */}
                <TextField
                  label="New Password"
                  type={showPass ? 'text' : 'password'}
                  fullWidth
                  size="small"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={resetMutation.isPending}
                  helperText={password.length > 0 && password.length < 6 ? 'Minimum 6 characters' : ''}
                  error={password.length > 0 && password.length < 6}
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

                {/* Confirm password */}
                <TextField
                  label="Confirm Password"
                  type={showConfirm ? 'text' : 'password'}
                  fullWidth
                  size="small"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  disabled={resetMutation.isPending}
                  error={mismatch}
                  helperText={mismatch ? 'Passwords do not match' : ''}
                  sx={{ mb: 2.5, '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockIcon sx={{ fontSize: 17, color: 'text.secondary' }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton size="small" onClick={() => setShowConfirm(!showConfirm)} edge="end">
                            {showConfirm
                              ? <HideIcon sx={{ fontSize: 17 }} />
                              : <ShowIcon sx={{ fontSize: 17 }} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                {/* Match indicator */}
                {password.length >= 6 && confirm.length >= 6 && !mismatch && (
                  <Alert
                    severity="success"
                    icon={<CheckIcon sx={{ fontSize: 16 }} />}
                    sx={{ mb: 2, borderRadius: 2, fontSize: 12.5 }}
                  >
                    Passwords match — ready to update
                  </Alert>
                )}

                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  size="large"
                  disabled={!ready || resetMutation.isPending}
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
                  {resetMutation.isPending
                    ? <CircularProgress size={22} color="inherit" />
                    : 'Update Password'}
                </Button>

                <Box sx={{ textAlign: 'center', mt: 2.5 }}>
                  <Typography
                    variant="caption"
                    onClick={() => navigate('/user/login')}
                    sx={{ color: 'text.secondary', cursor: 'pointer', '&:hover': { color: GREEN, textDecoration: 'underline' } }}
                  >
                    Back to Sign In
                  </Typography>
                </Box>
              </form>
            )}
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default RecoveryPassword;
