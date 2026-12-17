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
  Instagram as InstagramIcon,
  Visibility,
  VisibilityOff,
  ContentCopy as CopyIcon,
  Link as LinkIcon,
  Key as KeyIcon,
  Webhook as WebhookIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../../api/client';
import toast from 'react-hot-toast';

interface InstagramForm {
  insta_app_id: string;
  insta_app_secret: string;
  insta_callback_url: string;
}

const AdminInstagram = () => {
  const [formData, setFormData] = useState<InstagramForm>({
    insta_app_id: '',
    insta_app_secret: '',
    insta_callback_url: '',
  });
  const [showSecret, setShowSecret] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-instagram-config'],
    queryFn: async () => {
      const response = await client.get('/api/web/get_web_pvt');
      return response.data;
    },
  });

  useEffect(() => {
    if (data?.data) {
      setFormData({
        insta_app_id: data.data.insta_app_id || '',
        insta_app_secret: data.data.insta_app_secret || '',
        insta_callback_url:
          data.data.insta_callback_url || data.data.instaCallBack || '',
      });
      setWebhookUrl(data.data.instaWebhook || '');
    }
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: async (payload: InstagramForm) =>
      client.post('/api/web/update_insta_config', payload),
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success(res.data?.msg || 'Instagram config updated');
        queryClient.invalidateQueries({ queryKey: ['admin-instagram-config'] });
      } else {
        toast.error(res.data?.msg || 'Failed to update Instagram config');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to save Instagram config');
    },
  });

  const handleChange =
    (field: keyof InstagramForm) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    };

  const handleSubmit = () => {
    if (
      !formData.insta_app_id.trim() ||
      !formData.insta_app_secret.trim() ||
      !formData.insta_callback_url.trim()
    ) {
      toast.error('Please fill in all fields');
      return;
    }
    updateMutation.mutate({
      insta_app_id: formData.insta_app_id.trim(),
      insta_app_secret: formData.insta_app_secret.trim(),
      insta_callback_url: formData.insta_callback_url.trim(),
    });
  };

  const handleCopy = (value: string, label: string) => {
    if (!value) {
      toast.error(`${label} is not available yet`);
      return;
    }
    navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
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
          Failed to load Instagram configuration. Please try again.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 800, mx: 'auto' }}>
      {/* Header */}
      <Paper
        sx={{
          p: 3,
          mb: 3,
          borderRadius: 3,
          background:
            'linear-gradient(135deg,#f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: 2,
            bgcolor: 'rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <InstagramIcon sx={{ fontSize: 32 }} />
        </Box>
        <Box>
          <Typography variant="h5" fontWeight="bold">
            Instagram Config
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.9 }}>
            Configure the Instagram App so users can connect their Business
            accounts.
          </Typography>
        </Box>
      </Paper>

      {/* Instructions */}
      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        Use the <strong>Instagram App ID</strong> and{' '}
        <strong>Instagram App Secret</strong> from your Meta app under{' '}
        <em>Products → Instagram → API setup with Instagram login</em>. Do not
        use the top-level Facebook App ID, or connections will fail with
        "Invalid platform app".
      </Alert>

      <Paper sx={{ p: { xs: 2, md: 4 }, borderRadius: 3 }}>
        <Stack spacing={3}>
          <TextField
            label="Instagram App ID"
            fullWidth
            value={formData.insta_app_id}
            onChange={handleChange('insta_app_id')}
            placeholder="e.g. 1234567890123456"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <KeyIcon color="action" />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            label="Instagram App Secret"
            fullWidth
            type={showSecret ? 'text' : 'password'}
            value={formData.insta_app_secret}
            onChange={handleChange('insta_app_secret')}
            placeholder="Your Instagram app secret"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <KeyIcon color="action" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setShowSecret((s) => !s)}
                    edge="end"
                  >
                    {showSecret ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <TextField
            label="OAuth Callback URL"
            fullWidth
            value={formData.insta_callback_url}
            onChange={handleChange('insta_callback_url')}
            placeholder="https://yourdomain.com/api/insta/callback"
            helperText="Must exactly match the redirect URI configured in your Meta app."
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LinkIcon color="action" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <Tooltip title="Copy">
                    <IconButton
                      onClick={() =>
                        handleCopy(formData.insta_callback_url, 'Callback URL')
                      }
                      edge="end"
                    >
                      <CopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ),
            }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              size="large"
              startIcon={
                updateMutation.isPending ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <SaveIcon />
                )
              }
              onClick={handleSubmit}
              disabled={updateMutation.isPending}
              sx={{
                px: 4,
                background: 'linear-gradient(135deg,#dc2743,#bc1888)',
                '&:hover': {
                  background: 'linear-gradient(135deg,#c9203c,#a5147a)',
                },
              }}
            >
              {updateMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </Button>
          </Box>
        </Stack>

        <Divider sx={{ my: 4 }} />

        {/* Webhook info */}
        <Box>
          <Typography
            variant="subtitle1"
            fontWeight="bold"
            gutterBottom
            sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
          >
            <WebhookIcon fontSize="small" /> Webhook URL
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Add this URL in your Instagram App settings under Webhooks and
            subscribe to the <strong>messages</strong> and{' '}
            <strong>comments</strong> fields.
          </Typography>
          <TextField
            fullWidth
            value={webhookUrl}
            InputProps={{
              readOnly: true,
              endAdornment: (
                <InputAdornment position="end">
                  <Tooltip title="Copy">
                    <IconButton
                      onClick={() => handleCopy(webhookUrl, 'Webhook URL')}
                      edge="end"
                    >
                      <CopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ),
            }}
            placeholder="Save the App ID, App Secret and callback URL first to generate the webhook URL"
          />
          {webhookUrl && (
            <TextField
              fullWidth
              label="Verify Token"
              sx={{ mt: 2 }}
              value={webhookUrl.split('/').pop() || ''}
              helperText="Paste this into the Verify Token field next to the Callback URL in Meta."
              InputProps={{
                readOnly: true,
                endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title="Copy">
                      <IconButton
                        onClick={() => handleCopy(webhookUrl.split('/').pop() || '', 'Verify token')}
                        edge="end"
                      >
                        <CopyIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ),
              }}
            />
          )}
        </Box>
      </Paper>
    </Box>
  );
};

export default AdminInstagram;
