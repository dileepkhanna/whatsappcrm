import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  TextField,
  Typography,
  Alert,
  Paper,
} from '@mui/material';
import {
  Save as SaveIcon,
  ArrowBack as BackIcon,
  Shield as PrivacyIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { client } from '../../../api/client';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { ensureOk, errMsg } from './pageUtils';

const AdminPrivacyPolicy = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [content, setContent] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['privacy-policy-page'],
    queryFn: async () => {
      const res = await client.get('/api/admin/get_pages');
      const pages = res.data?.data || [];
      const privacyPage = pages.find((p: any) => p.slug === 'privacy-policy');
      return privacyPage;
    },
  });

  useEffect(() => {
    if (data?.content) {
      setContent(data.content);
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (data?.id) {
        // Update existing page
        return ensureOk(await client.post('/api/admin/update_page_content', {
          id: data.id,
          content,
        }));
      } else {
        // Create new page
        return ensureOk(await client.post('/api/admin/add_page', {
          title: 'Privacy Policy',
          slug: 'privacy-policy',
          content,
        }));
      }
    },
    onSuccess: () => {
      toast.success('Privacy Policy saved successfully');
      queryClient.invalidateQueries({ queryKey: ['privacy-policy-page'] });
      queryClient.invalidateQueries({ queryKey: ['admin-pages'] });
    },
    onError: (err: any) => {
      toast.error(errMsg(err, 'Failed to save Privacy Policy'));
    },
  });

  const handleSave = () => {
    if (!content.trim()) {
      toast.error('Content cannot be empty');
      return;
    }
    saveMutation.mutate();
  };

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
        Failed to load Privacy Policy
      </Alert>
    );
  }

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
              bgcolor: '#eff6ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PrivacyIcon sx={{ fontSize: 24, color: '#1e40af' }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5 }}>
              Privacy Policy
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px' }}>
              Edit the privacy policy content for your website
            </Typography>
          </Box>
        </Box>
        <Button
          variant="outlined"
          startIcon={<BackIcon />}
          onClick={() => navigate('/admin/pages')}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            borderColor: 'divider',
            color: 'text.secondary',
            '&:hover': {
              borderColor: 'text.secondary',
              bgcolor: 'action.hover',
            },
          }}
        >
          Back
        </Button>
      </Box>

      {/* Content Editor */}
      <Paper
        elevation={0}
        sx={{
          p: 3,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
        }}
      >
        {isLoading ? (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress size={32} />
          </Box>
        ) : (
          <>
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1, fontSize: '13px' }}>
                Content (HTML)
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mb: 1.5, display: 'block', fontSize: '12px' }}>
                You can use HTML tags to format your content. This will be displayed on the /privacy-policy page.
              </Typography>
              <TextField
                fullWidth
                multiline
                rows={20}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="<h1>Privacy Policy</h1>&#10;<p>Your privacy policy content here...</p>"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    fontSize: '13px',
                    fontFamily: 'monospace',
                    '& fieldset': { borderColor: 'divider' },
                    '&:hover fieldset': { borderColor: 'text.disabled' },
                    '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                  },
                  '& .MuiInputBase-input': {
                    padding: '12px',
                  },
                }}
              />
            </Box>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                variant="contained"
                startIcon={<SaveIcon />}
                onClick={handleSave}
                disabled={saveMutation.isPending || !content.trim()}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  height: 38,
                  bgcolor: '#1a1a1a',
                  '&:hover': { bgcolor: '#000' },
                  borderRadius: 1.5,
                }}
              >
                {saveMutation.isPending ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Save Changes'}
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate('/admin/pages')}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  height: 38,
                  borderColor: 'divider',
                  color: 'text.secondary',
                  '&:hover': {
                    borderColor: 'text.secondary',
                    bgcolor: 'action.hover',
                  },
                }}
              >
                Cancel
              </Button>
            </Box>
          </>
        )}
      </Paper>
    </Box>
  );
};

export default AdminPrivacyPolicy;
