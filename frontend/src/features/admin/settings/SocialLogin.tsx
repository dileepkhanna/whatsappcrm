import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Paper,
  Typography,
  Alert,
  CircularProgress,
  Chip,
} from '@mui/material';
import {
  Login as LoginIcon,
  Save as SaveIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../../api/client';
import PageLoader from '../../../components/common/PageLoader';
import toast from 'react-hot-toast';

interface SocialLoginSettings {
  google_client_id?: string;
  google_login_active?: number;
  fb_login_app_id?: string;
  fb_login_app_sec?: string;
  fb_login_active?: number;
}

interface ProviderCardProps {
  icon: string;
  title: string;
  description: string;
  disabled: boolean;
}

const ProviderCard = ({ icon, title, description, disabled }: ProviderCardProps) => {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        bgcolor: 'background.paper',
        mb: 2,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
        {/* Icon with gray background */}
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            bgcolor: 'action.hover',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px',
            color: 'text.secondary',
          }}
        >
          {icon}
        </Box>
        <Box>
          <Typography variant="subtitle1" fontWeight={600} sx={{ fontSize: '15px', mb: 0.3 }}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: '13px' }}>
            {description}
          </Typography>
        </Box>
      </Box>
      <Chip
        label="Disabled"
        size="small"
        sx={{
          fontSize: '12px',
          fontWeight: 500,
          bgcolor: 'action.hover',
          color: 'text.secondary',
          height: '24px',
        }}
      />
    </Paper>
  );
};

const AdminSocialLogin = () => {
  const [formData, setFormData] = useState<SocialLoginSettings>({});
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-social-login'],
    queryFn: async () => {
      const response = await client.get('/api/admin/get_social_login');
      return response.data;
    },
  });

  useEffect(() => {
    if (data?.data) {
      setFormData(data.data);
    }
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: async (payload: SocialLoginSettings) => {
      return client.post('/api/admin/update_social_login', payload);
    },
    onSuccess: () => {
      toast.success('Social login settings saved successfully!');
      queryClient.invalidateQueries({ queryKey: ['admin-social-login'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to save settings');
    },
  });

  const handleSave = () => {
    updateMutation.mutate(formData);
  };

  if (isLoading) {
    return <PageLoader inline subtitle="Loading settings…" />;
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
        Failed to load social login settings
      </Alert>
    );
  }

  const providers = [
    {
      icon: 'G',
      title: 'Google Login',
      description: 'Allow users to sign in with their Google accounts',
      disabled: !formData.google_client_id || formData.google_login_active !== 1,
    },
    {
      icon: 'f',
      title: 'Facebook Login',
      description: 'Allow users to sign in with their Facebook accounts',
      disabled: !formData.fb_login_app_id || formData.fb_login_active !== 1,
    },
  ];

  return (
    <Box width="100%">
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          mb: 3,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: 'action.hover',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <LoginIcon sx={{ fontSize: 24, color: 'text.secondary' }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5 }}>
              Social Login
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px' }}>
              Configure social media login options for your users
            </Typography>
          </Box>
        </Box>
        <Button
          variant="contained"
          startIcon={updateMutation.isPending ? <CircularProgress size={16} sx={{ color: '#fff' }} /> : <SaveIcon />}
          onClick={handleSave}
          disabled={updateMutation.isPending}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            bgcolor: '#000',
            color: '#fff',
            px: 3,
            '&:hover': { bgcolor: '#333' },
          }}
        >
          {updateMutation.isPending ? 'Saving...' : 'Save'}
        </Button>
      </Box>

      {/* Provider Cards */}
      <Box>
        {providers.map((provider) => (
          <ProviderCard key={provider.title} {...provider} />
        ))}
      </Box>
    </Box>
  );
};

export default AdminSocialLogin;
