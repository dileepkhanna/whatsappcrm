import { useState, useMemo } from 'react';
import {
  Box,
  Button,
  Paper,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  ToggleButtonGroup,
  ToggleButton,
  Chip,
  Divider,
  InputAdornment,
} from '@mui/material';
import {
  Send as SendIcon,
  Campaign as CampaignIcon,
  People as PeopleIcon,
  Person as PersonIcon,
  SupportAgent as AgentIcon,
  Title as TitleIcon,
  Link as LinkIcon,
  Image as ImageIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useQuery, useMutation } from '@tanstack/react-query';
import { settingsAPI } from '../../../api/settings.service';
import toast from 'react-hot-toast';

interface Subscriber {
  id: number;
  uid: string;
  token: string;
  userEmail: string;
  userName: string;
  userType: 'user' | 'agent';
}

type Audience = 'all' | 'user' | 'agent';

const AdminWebPush = () => {
  const [audience, setAudience] = useState<Audience>('all');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [icon, setIcon] = useState('');
  const [url, setUrl] = useState('');

  const subsQuery = useQuery({
    queryKey: ['admin-fcm-subs'],
    queryFn: async () => {
      const res = await settingsAPI.getFcmSubs();
      return res.data;
    },
  });

  const subscribers: Subscriber[] = subsQuery.data?.data || [];

  const counts = useMemo(() => {
    const users = subscribers.filter((s) => s.userType === 'user').length;
    const agents = subscribers.filter((s) => s.userType === 'agent').length;
    return { all: subscribers.length, user: users, agent: agents };
  }, [subscribers]);

  const targetTokens = useMemo(() => {
    const filtered =
      audience === 'all'
        ? subscribers
        : subscribers.filter((s) => s.userType === audience);
    // De-duplicate tokens
    return Array.from(new Set(filtered.map((s) => s.token).filter(Boolean)));
  }, [subscribers, audience]);

  const sendMutation = useMutation({
    mutationFn: async () =>
      settingsAPI.sendFcmManual({
        tokens: targetTokens,
        audienceType: audience,
        totalRecipients: targetTokens.length,
        notification: {
          title: title.trim(),
          body: body.trim(),
          ...(icon.trim() ? { icon: icon.trim() } : {}),
          ...(url.trim() ? { url: url.trim() } : {}),
        },
      }),
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success(res.data?.msg || 'Push sent');
        setTitle('');
        setBody('');
        setIcon('');
        setUrl('');
      } else {
        toast.error(res.data?.msg || 'Failed to send push');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to send push');
    },
  });

  const handleSend = () => {
    if (!title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!body.trim()) {
      toast.error('Message body is required');
      return;
    }
    if (targetTokens.length === 0) {
      toast.error('No active subscribers in the selected audience');
      return;
    }
    sendMutation.mutate();
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 900, mx: 'auto' }}>
      {/* Header */}
      <Paper
        sx={{
          p: 3,
          mb: 3,
          borderRadius: 3,
          background: 'linear-gradient(135deg,#7b1fa2 0%,#ab47bc 100%)',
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
          <CampaignIcon sx={{ fontSize: 32 }} />
        </Box>
        <Box>
          <Typography variant="h5" fontWeight="bold">
            Manual Web Push
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.9 }}>
            Send a one-off browser push notification to your subscribers.
          </Typography>
        </Box>
      </Paper>

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        Notifications are delivered via Firebase Cloud Messaging. Make sure the
        FCM credentials are configured under <strong>Web Notification</strong>{' '}
        first, and that users have subscribed from their browser.
      </Alert>

      <Paper sx={{ p: { xs: 2, md: 4 }, borderRadius: 3 }}>
        {/* Audience */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1.5,
            mb: 1.5,
          }}
        >
          <Typography variant="subtitle1" fontWeight="bold">
            Audience
          </Typography>
          <Button
            size="small"
            startIcon={
              subsQuery.isFetching ? (
                <CircularProgress size={14} />
              ) : (
                <RefreshIcon />
              )
            }
            onClick={() => subsQuery.refetch()}
            disabled={subsQuery.isFetching}
          >
            Refresh subscribers
          </Button>
        </Box>

        <ToggleButtonGroup
          exclusive
          value={audience}
          onChange={(_, v) => v && setAudience(v)}
          sx={{ flexWrap: 'wrap', gap: 1, mb: 1 }}
        >
          <ToggleButton value="all" sx={{ borderRadius: 2, px: 2 }}>
            <PeopleIcon fontSize="small" sx={{ mr: 1 }} /> All
            <Chip label={counts.all} size="small" sx={{ ml: 1 }} />
          </ToggleButton>
          <ToggleButton value="user" sx={{ borderRadius: 2, px: 2 }}>
            <PersonIcon fontSize="small" sx={{ mr: 1 }} /> Users
            <Chip label={counts.user} size="small" sx={{ ml: 1 }} />
          </ToggleButton>
          <ToggleButton value="agent" sx={{ borderRadius: 2, px: 2 }}>
            <AgentIcon fontSize="small" sx={{ mr: 1 }} /> Agents
            <Chip label={counts.agent} size="small" sx={{ ml: 1 }} />
          </ToggleButton>
        </ToggleButtonGroup>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {subsQuery.isLoading
            ? 'Loading subscribers…'
            : `${targetTokens.length} active ${
                targetTokens.length === 1 ? 'device' : 'devices'
              } will receive this notification.`}
        </Typography>

        <Divider sx={{ mb: 3 }} />

        {/* Composer */}
        <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2 }}>
          Notification
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <TextField
            label="Title"
            fullWidth
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            inputProps={{ maxLength: 100 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <TitleIcon color="action" />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label="Message"
            fullWidth
            multiline
            minRows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            inputProps={{ maxLength: 240 }}
            helperText={`${body.length}/240`}
          />
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2.5,
            }}
          >
            <TextField
              label="Icon URL (optional)"
              fullWidth
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="https://.../icon.png"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <ImageIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              label="Click URL (optional)"
              fullWidth
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="/user/dashboard"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LinkIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Box>
        </Box>

        {/* Preview */}
        {(title || body) && (
          <Paper
            variant="outlined"
            sx={{ mt: 3, p: 2, borderRadius: 2, bgcolor: 'action.hover' }}
          >
            <Typography variant="caption" color="text.secondary">
              Preview
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5, mt: 1 }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 1,
                  flexShrink: 0,
                  bgcolor: 'primary.main',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CampaignIcon fontSize="small" />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" fontWeight="bold" noWrap>
                  {title || 'Notification title'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {body || 'Your message will appear here.'}
                </Typography>
              </Box>
            </Box>
          </Paper>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 4 }}>
          <Button
            variant="contained"
            size="large"
            color="secondary"
            startIcon={
              sendMutation.isPending ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <SendIcon />
              )
            }
            onClick={handleSend}
            disabled={sendMutation.isPending || subsQuery.isLoading}
            sx={{ px: 4 }}
          >
            {sendMutation.isPending
              ? 'Sending...'
              : `Send to ${targetTokens.length} ${
                  targetTokens.length === 1 ? 'device' : 'devices'
                }`}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default AdminWebPush;
