import { useState, useEffect } from 'react';
import {
  Box,
  Dialog,
  Typography,
  TextField,
  Button,
  Avatar,
  CircularProgress,
  IconButton,
  Select,
  MenuItem,
  FormControl,
  Divider,
  InputAdornment,
  Chip,
} from '@mui/material';
import {
  Close as CloseIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Schedule as ScheduleIcon,
  Lock as LockIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  CheckCircle as CheckCircleIcon,
  CalendarToday as CalendarIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { profileAPI } from '../../api/profile.service';
import PageLoader from '../../components/common/PageLoader';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

interface ProfileProps {
  open: boolean;
  onClose: () => void;
  user?: any;
}

const TIMEZONES = [
  'UTC',
  'Africa/Cairo',
  'Africa/Johannesburg',
  'Africa/Lagos',
  'Africa/Nairobi',
  'America/Bogota',
  'America/Buenos_Aires',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Mexico_City',
  'America/New_York',
  'America/Sao_Paulo',
  'America/Toronto',
  'Asia/Baghdad',
  'Asia/Bangkok',
  'Asia/Colombo',
  'Asia/Dhaka',
  'Asia/Dubai',
  'Asia/Hong_Kong',
  'Asia/Jakarta',
  'Asia/Karachi',
  'Asia/Kolkata',
  'Asia/Kuala_Lumpur',
  'Asia/Manila',
  'Asia/Riyadh',
  'Asia/Seoul',
  'Asia/Shanghai',
  'Asia/Singapore',
  'Asia/Taipei',
  'Asia/Tehran',
  'Asia/Tokyo',
  'Australia/Melbourne',
  'Australia/Sydney',
  'Europe/Amsterdam',
  'Europe/Athens',
  'Europe/Berlin',
  'Europe/Brussels',
  'Europe/Istanbul',
  'Europe/London',
  'Europe/Madrid',
  'Europe/Moscow',
  'Europe/Paris',
  'Europe/Rome',
  'Europe/Warsaw',
  'Pacific/Auckland',
  'Pacific/Honolulu',
];

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 2,
    bgcolor: 'action.hover',
    transition: 'all 0.2s',
    color: 'text.primary',
    '& fieldset': { borderColor: 'divider' },
    '&:hover fieldset': { borderColor: '#00bfa5' },
    '&.Mui-focused fieldset': { borderColor: '#00bfa5', borderWidth: 2 },
    '&.Mui-focused': { bgcolor: 'background.paper' },
  },
  '& .MuiOutlinedInput-input': {
    color: 'text.primary',
    '&::placeholder': { color: 'text.disabled', opacity: 1 },
  },
};

const Profile = ({ open, onClose, user: userProp }: ProfileProps) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile_with_country_code: '',
    timezone: 'UTC',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const queryClient = useQueryClient();
  const updateUser = useAuthStore((state) => state.updateUser);

  // Reset password fields (but keep profile fields) when dialog closes
  useEffect(() => {
    if (!open) {
      setFormData((prev) => ({ ...prev, password: '', confirmPassword: '' }));
      setShowPassword(false);
      setShowConfirm(false);
    }
  }, [open]);

  // Fetch fresh profile data every time the dialog opens
  const { data: profileResponse, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: profileAPI.fetchProfile,
    enabled: open,
    staleTime: 0,       // always re-fetch on open
    refetchOnMount: true,
  });

  // Resolve profile data from API response (axios wraps server JSON in .data)
  // Server returns: { data: {...user, contact}, success, addon }
  const profileData = (() => {
    if (profileResponse?.data?.data) return profileResponse.data.data;
    if (profileResponse?.data?.success === false) return userProp || null; // api error
    if (profileResponse?.data) return profileResponse.data;
    return userProp || null;
  })();

  // Pre-fill form whenever the resolved profile data changes
  // We use profileResponse as the trigger so any change in the response re-runs this
  useEffect(() => {
    const source = profileData || userProp;
    if (!source) return;
    setFormData({
      name: source.name || '',
      email: source.email || '',
      mobile_with_country_code:
        source.mobile_with_country_code || source.phone || '',
      timezone: source.timezone || 'UTC',
      password: '',
      confirmPassword: '',
    });
    setIsDirty(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileResponse, userProp]);

  const updateMutation = useMutation({
    mutationFn: (data: Omit<typeof formData, 'confirmPassword'>) =>
      profileAPI.updateProfile(data),
    onSuccess: (response) => {
      const serverData = response?.data;
      if (serverData?.success) {
        // Refresh query cache so the profile dropdown updates immediately
        queryClient.invalidateQueries({ queryKey: ['profile'] });
        queryClient.invalidateQueries({ queryKey: ['user'] });
        // Also update the Zustand store so the top nav reflects the new name
        updateUser({
          name: formData.name,
          email: formData.email,
        });
        toast.success(serverData.msg || 'Profile updated successfully');
        setIsDirty(false);
        onClose();
      } else {
        toast.error(serverData?.msg || 'Failed to update profile');
      }
    },
    onError: () => {
      toast.error('Something went wrong. Please try again.');
    },
  });

  const handleChange = (field: keyof typeof formData) => (e: any) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    setIsDirty(true);
  };

  const handleSave = () => {
    if (formData.password && formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (formData.password && formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    const payload: any = {
      name: formData.name.trim() || ' ',
      email: formData.email.trim(),
      mobile_with_country_code: formData.mobile_with_country_code.trim() || ' ',
      timezone: formData.timezone,
    };
    if (formData.password) {
      payload.newPassword = formData.password;
    }

    updateMutation.mutate(payload);
  };

  const displayName = profileData?.name || formData.name || 'User';
  const displayEmail = profileData?.email || formData.email || '';
  const userInitial = displayName.charAt(0).toUpperCase();
  const memberSince = profileData?.createdAt
    ? new Date(profileData.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: 4,
            maxWidth: 480,
            overflow: 'hidden',
          },
        },
      }}
    >
      {/* ── Header ── */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #00bfa5 0%, #009688 100%)',
          px: 3,
          pt: 3,
          pb: 4,
          position: 'relative',
        }}
      >
        {/* Close button */}
        <IconButton
          onClick={onClose}
          size="small"
          sx={{
            position: 'absolute',
            top: 12,
            right: 12,
            color: 'rgba(255,255,255,0.8)',
            bgcolor: 'rgba(255,255,255,0.15)',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.25)', color: '#fff' },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>

        {/* Avatar + name */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar
            sx={{
              width: 68,
              height: 68,
              bgcolor: 'rgba(255,255,255,0.25)',
              color: '#fff',
              fontSize: 28,
              fontWeight: 700,
              border: '3px solid rgba(255,255,255,0.4)',
            }}
          >
            {userInitial}
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, lineHeight: 1.2 }}>
              {displayName}
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', mt: 0.25 }}>
              {displayEmail}
            </Typography>
            {memberSince && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.75 }}>
                <CalendarIcon sx={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }} />
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  Member since {memberSince}
                </Typography>
              </Box>
            )}
          </Box>
        </Box>

        {/* Plan chip (if available) */}
        {profileData?.plan && (
          <Chip
            label={profileData.plan?.name || 'Pro'}
            size="small"
            sx={{
              position: 'absolute',
              top: 14,
              left: 16,
              bgcolor: '#fbbf24',
              color: '#fff',
              fontWeight: 700,
              fontSize: '11px',
              height: 22,
            }}
          />
        )}
      </Box>

      {/* ── Body ── */}
      {isLoading ? (
        <PageLoader inline subtitle="Loading profile…" />
      ) : (
        <Box sx={{ px: 3, py: 2.5, overflowY: 'auto', maxHeight: '60vh' }}>

          {/* Personal Info section */}
          <Typography
            variant="overline"
            sx={{ color: 'text.disabled', fontWeight: 700, letterSpacing: 1, fontSize: '10px' }}
          >
            Personal Information
          </Typography>

          {/* Name */}
          <Box sx={{ mt: 1.5, mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
              <PersonIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                Full Name
              </Typography>
            </Box>
            <TextField
              fullWidth
              value={formData.name}
              onChange={handleChange('name')}
              placeholder="Enter your full name"
              variant="outlined"
              size="small"
              sx={fieldSx}
            />
          </Box>

          {/* Email */}
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
              <EmailIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                Email Address
              </Typography>
            </Box>
            <TextField
              fullWidth
              type="email"
              value={formData.email}
              onChange={handleChange('email')}
              placeholder="Enter your email"
              variant="outlined"
              size="small"
              sx={fieldSx}
            />
          </Box>

          {/* Mobile */}
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
              <PhoneIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                Mobile Number
              </Typography>
            </Box>
            <TextField
              fullWidth
              value={formData.mobile_with_country_code}
              onChange={handleChange('mobile_with_country_code')}
              placeholder="e.g. +91 98765 43210"
              variant="outlined"
              size="small"
              sx={fieldSx}
            />
          </Box>

          {/* Timezone */}
          <Box sx={{ mb: 2.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
              <ScheduleIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                Timezone
              </Typography>
            </Box>
            <FormControl fullWidth size="small">
              <Select
                value={formData.timezone}
                onChange={handleChange('timezone')}
                sx={{
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                  color: 'text.primary',
                  '& fieldset': { borderColor: 'divider' },
                  '&:hover fieldset': { borderColor: '#00bfa5' },
                  '&.Mui-focused fieldset': { borderColor: '#00bfa5', borderWidth: 2 },
                }}
              >
                {TIMEZONES.map((tz) => (
                  <MenuItem key={tz} value={tz}>
                    {tz.replace('_', ' ')}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Divider sx={{ my: 2 }} />

          {/* Security section */}
          <Typography
            variant="overline"
            sx={{ color: 'text.disabled', fontWeight: 700, letterSpacing: 1, fontSize: '10px' }}
          >
            Change Password
          </Typography>

          {/* New Password */}
          <Box sx={{ mt: 1.5, mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
              <LockIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                New Password
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.disabled', ml: 'auto' }}>
                Leave blank to keep current
              </Typography>
            </Box>
            <TextField
              fullWidth
              type={showPassword ? 'text' : 'password'}
              value={formData.password}
              onChange={handleChange('password')}
              placeholder="Enter new password"
              variant="outlined"
              size="small"
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setShowPassword((v) => !v)}
                        edge="end"
                        tabIndex={-1}
                      >
                        {showPassword ? (
                          <VisibilityOffIcon sx={{ fontSize: 18 }} />
                        ) : (
                          <VisibilityIcon sx={{ fontSize: 18 }} />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
              sx={fieldSx}
            />
          </Box>

          {/* Confirm Password — only shown when password has content */}
          {formData.password && (
            <Box sx={{ mb: 2.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
                <LockIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                  Confirm Password
                </Typography>
                {formData.confirmPassword && formData.password === formData.confirmPassword && (
                  <CheckCircleIcon sx={{ fontSize: 14, color: '#00bfa5', ml: 0.5 }} />
                )}
              </Box>
              <TextField
                fullWidth
                type={showConfirm ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={handleChange('confirmPassword')}
                placeholder="Confirm new password"
                variant="outlined"
                size="small"
                error={
                  !!formData.confirmPassword &&
                  formData.password !== formData.confirmPassword
                }
                helperText={
                  formData.confirmPassword &&
                  formData.password !== formData.confirmPassword
                    ? 'Passwords do not match'
                    : ''
                }
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={() => setShowConfirm((v) => !v)}
                          edge="end"
                          tabIndex={-1}
                        >
                          {showConfirm ? (
                            <VisibilityOffIcon sx={{ fontSize: 18 }} />
                          ) : (
                            <VisibilityIcon sx={{ fontSize: 18 }} />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
                sx={fieldSx}
              />
            </Box>
          )}
        </Box>
      )}

      {/* ── Footer ── */}
      {!isLoading && (
        <Box
          sx={{
            px: 3,
            pb: 3,
            pt: 1,
            borderTop: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            gap: 1.5,
          }}
        >
          <Button
            fullWidth
            variant="outlined"
            onClick={onClose}
            disabled={updateMutation.isPending}
            sx={{
              borderRadius: 2,
              py: 1.25,
              textTransform: 'none',
              fontWeight: 600,
              borderColor: 'divider',
              color: 'text.secondary',
              '&:hover': { borderColor: '#bdbdbd', bgcolor: 'action.hover' },
            }}
          >
            Cancel
          </Button>
          <Button
            fullWidth
            variant="contained"
            onClick={handleSave}
            disabled={updateMutation.isPending}
            startIcon={
              updateMutation.isPending ? (
                <CircularProgress size={16} sx={{ color: '#fff' }} />
              ) : null
            }
            sx={{
              borderRadius: 2,
              py: 1.25,
              bgcolor: '#00bfa5',
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '14px',
              boxShadow: '0 4px 12px rgba(0,191,165,0.3)',
              '&:hover': { bgcolor: '#009688', boxShadow: '0 4px 16px rgba(0,191,165,0.4)' },
              '&.Mui-disabled': { bgcolor: '#b2dfdb', color: '#fff', boxShadow: 'none' },
            }}
          >
            {updateMutation.isPending ? 'Saving…' : 'Save Changes'}
          </Button>
        </Box>
      )}
    </Dialog>
  );
};

export default Profile;
