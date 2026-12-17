import { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
  InputAdornment,
  IconButton,
} from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import EmailIcon from '@mui/icons-material/Email';
import LockIcon from '@mui/icons-material/Lock';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import SecurityIcon from '@mui/icons-material/Security';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { authAPI } from '../../api/auth.service';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isSignupMode, setIsSignupMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  
  // Check if admin exists
  const { data: adminCheckData, isLoading: checkingAdmin } = useQuery({
    queryKey: ['adminExists'],
    queryFn: authAPI.checkAdminExists,
    retry: false,
  });
  
  // Determine if we should show signup form
  useEffect(() => {
    if (adminCheckData?.data) {
      setIsSignupMode(!adminCheckData.data.exists);
    }
  }, [adminCheckData]);
  
  // Admin Login mutation
  const loginMutation = useMutation({
    mutationFn: authAPI.adminLogin,
    onSuccess: async (response) => {
      if (response.data.success && response.data.token) {
        localStorage.setItem('wacrm_token', response.data.token);
        localStorage.setItem('wacrm_role', 'admin');
        
        try {
          const payload = JSON.parse(atob(response.data.token.split('.')[1]));

          // Fetch actual user data to get the real name
          let adminName = '';
          try {
            const meResponse = await authAPI.getAdminMe();
            // meResponse.data = { data: {...adminObject}, success }
            const adminRecord = meResponse?.data?.data;
            adminName = (typeof adminRecord === 'object' && adminRecord !== null)
              ? adminRecord.name || adminRecord.email?.split('@')[0] || ''
              : '';
          } catch {
            // ignore, name will be empty but rest will work
          }

          setAuth({ 
            uid: payload.uid, 
            email: payload.email,
            role: 'admin',
            name: adminName,
            id: 0
          }, response.data.token);
          
          toast.success('Welcome back, Admin!');
          navigate('/admin');
        } catch (error) {
          console.error('Token decode error:', error);
          toast.error('Login successful but token invalid');
        }
      } else {
        toast.error(response.data.msg || 'Login failed');
      }
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || error.message || 'Login failed');
    },
  });
  
  // Admin Signup mutation
  const signupMutation = useMutation({
    mutationFn: authAPI.adminSignup,
    onSuccess: async (response) => {
      if (response.data.success && response.data.token) {
        localStorage.setItem('wacrm_token', response.data.token);
        localStorage.setItem('wacrm_role', 'admin');
        
        try {
          const payload = JSON.parse(atob(response.data.token.split('.')[1]));
          setAuth({ 
            uid: payload.uid, 
            email: payload.email,
            role: 'admin',
            name: name,
            id: 0
          }, response.data.token);
          
          toast.success('Admin account created successfully!');
          navigate('/admin');
        } catch (error) {
          console.error('Token decode error:', error);
          toast.error('Signup successful but token invalid');
        }
      } else {
        toast.error(response.data.msg || 'Signup failed');
      }
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || error.message || 'Signup failed');
    },
  });
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    // Clear any stale tokens before attempting login
    localStorage.removeItem('wacrm_token');
    localStorage.removeItem('wacrm_role');
    localStorage.removeItem('wacrm_user');
    
    if (isSignupMode) {
      if (!name) {
        toast.error('Please enter your name');
        return;
      }
      signupMutation.mutate({ name, email, password });
    } else {
      loginMutation.mutate({ email, password });
    }
  };
  
  if (checkingAdmin) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }
  
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        padding: 2,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          p: 3.5,
          width: '100%',
          maxWidth: 400,
          borderRadius: 3,
          bgcolor: 'background.paper',
          boxShadow: '0 8px 40px rgba(0,0,0,0.12)',
        }}
      >
        {/* Icon Badge */}
        <Box 
          sx={{ 
            display: 'flex', 
            justifyContent: 'center', 
            mb: 2,
          }}
        >
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 2.5,
              bgcolor: 'action.hover',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SecurityIcon sx={{ fontSize: 28, color: 'text.primary' }} />
          </Box>
        </Box>
        
        {/* Title */}
        <Typography 
          variant="h5" 
          component="h1" 
          align="center" 
          sx={{ 
            fontWeight: 700, 
            mb: 0.5,
            color: 'text.primary',
            fontSize: '24px'
          }}
        >
          Admin Portal
        </Typography>
        
        <Typography 
          variant="body2" 
          color="text.secondary" 
          align="center" 
          sx={{ mb: 3, fontSize: '13px' }}
        >
          {isSignupMode ? 'Create the first admin account' : 'Sign in to access the dashboard'}
        </Typography>
        
        {/* Signup Alert */}
        {isSignupMode && (
          <Alert 
            severity="info" 
            icon={<AdminPanelSettingsIcon />}
            sx={{ mb: 2.5, borderRadius: 2 }}
          >
            No admin account exists. Create the first admin account.
          </Alert>
        )}
        
        {/* Error Alert */}
        {(loginMutation.isError || signupMutation.isError) && (
          <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
            {loginMutation.error?.response?.data?.msg || 
             signupMutation.error?.response?.data?.msg || 
             'Operation failed'}
          </Alert>
        )}
        
        <form onSubmit={handleSubmit}>
          {/* Name Field (Signup only) */}
          {isSignupMode && (
            <TextField
              label="Admin Name"
              type="text"
              fullWidth
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              sx={{ 
                mb: 2,
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                },
              }}
              disabled={loginMutation.isPending || signupMutation.isPending}
              autoFocus
            />
          )}
          
          {/* Email Field */}
          <TextField
            label="Email"
            type="email"
            fullWidth
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@whatscrm.com"
            sx={{ 
              mb: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                bgcolor: 'action.hover',
                '&:hover': {
                  bgcolor: 'action.selected',
                },
                '&.Mui-focused': {
                  bgcolor: 'background.paper',
                },
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                  </InputAdornment>
                ),
              },
            }}
            disabled={loginMutation.isPending || signupMutation.isPending}
            autoFocus={!isSignupMode}
          />
          
          {/* Password Field */}
          <TextField
            label="Password"
            type={showPassword ? 'text' : 'password'}
            fullWidth
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            sx={{ 
              mb: 1,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                bgcolor: 'action.hover',
                '&:hover': {
                  bgcolor: 'action.selected',
                },
                '&.Mui-focused': {
                  bgcolor: 'background.paper',
                },
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                      size="small"
                    >
                      {showPassword ? (
                        <VisibilityOffIcon sx={{ fontSize: 20 }} />
                      ) : (
                        <VisibilityIcon sx={{ fontSize: 20 }} />
                      )}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
            disabled={loginMutation.isPending || signupMutation.isPending}
          />
          
          {/* Forgot Password Link (Login only) */}
          {!isSignupMode && (
            <Box sx={{ textAlign: 'right', mb: 2.5 }}>
              <Typography
                variant="body2"
                onClick={() => toast('Contact your system administrator', { icon: 'ℹ️' })}
                sx={{
                  cursor: 'pointer',
                  color: 'text.secondary',
                  fontSize: '12px',
                  '&:hover': {
                    color: 'text.primary',
                    textDecoration: 'underline',
                  },
                }}
              >
                Forgot password?
              </Typography>
            </Box>
          )}
          
          {isSignupMode && <Box sx={{ mb: 2.5 }} />}
          
          {/* Submit Button */}
          <Button
            type="submit"
            variant="contained"
            fullWidth
            size="large"
            disabled={loginMutation.isPending || signupMutation.isPending}
            endIcon={<ArrowForwardIcon />}
            sx={{
              mb: 2.5,
              py: 1.3,
              bgcolor: '#1a1a1a',
              color: 'white',
              fontWeight: 600,
              fontSize: '14px',
              textTransform: 'none',
              borderRadius: 2,
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              '&:hover': {
                bgcolor: '#000',
                boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
              },
              '&:disabled': {
                bgcolor: 'action.disabledBackground',
                color: 'text.disabled',
              },
            }}
          >
            {(loginMutation.isPending || signupMutation.isPending) ? (
              <CircularProgress size={22} sx={{ color: 'white' }} />
            ) : isSignupMode ? (
              'Create Admin Account'
            ) : (
              'Sign in to Admin'
            )}
          </Button>
          
          {/* Warning Message */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              p: 1.3,
              bgcolor: '#fff9e6',
              borderRadius: 2,
              border: '1px solid #ffe082',
            }}
          >
            <WarningAmberIcon sx={{ color: '#f57c00', fontSize: 16 }} />
            <Typography 
              variant="caption" 
              sx={{ 
                color: '#5d4037',
                fontSize: '11px',
                lineHeight: 1.4
              }}
            >
              This area is restricted to authorized administrators only.
            </Typography>
          </Box>
        </form>
        
        {/* Footer */}
        <Typography 
          variant="caption" 
          align="center" 
          sx={{ 
            display: 'block',
            mt: 3,
            color: 'text.secondary',
            fontSize: '10px'
          }}
        >
          © {new Date().getFullYear()} WhatsCRM. All rights reserved.
        </Typography>
      </Paper>
    </Box>
  );
};

export default AdminLogin;
