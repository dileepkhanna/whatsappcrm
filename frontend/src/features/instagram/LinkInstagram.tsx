import { useState, useEffect, useCallback } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, Alert,
  Avatar, Chip, IconButton, Tooltip, Divider, Stack,
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
} from '@mui/material';
import {
  Instagram as InstagramIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckIcon,
  Link as LinkIcon,
  Refresh as RefreshIcon,
  OpenInNew as OpenIcon,
  ContentCopy as CopyIcon,
  Info as InfoIcon,
  Warning as WarnIcon,
  Person as PersonIcon,
  CalendarToday as CalIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';

// ─── Colours (Instagram gradient) ────────────────────────────────────────────
const IG_GRAD = 'linear-gradient(135deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)';
const IG_PINK = '#E1306C';

// ─── API service ──────────────────────────────────────────────────────────────
const instaAPI = {
  getMe:      ()           => client.get('/api/user/get_me?userOnly=true'),
  getAuthUrl: ()           => client.get('/api/insta/auth-url'),
  getAccounts:()           => client.get('/api/insta/accounts'),
  deleteAccount:(id:number)=> client.post('/api/insta/delete-account', { id }),
};

interface InstaAccount {
  id: number;
  uid: string;
  webhook_id: string;
  ig_graph_id: string;
  user_id: string;
  username: string;
  name: string;
  profile_pic: string;
  token_type: string;
  expires_in: number | null;
  connected_at: string;
  createdAt: string;
}

// ─── Account card ─────────────────────────────────────────────────────────────
const AccountCard = ({
  acc,
  onDisconnect,
  disconnecting,
}: {
  acc: InstaAccount;
  onDisconnect: (acc: InstaAccount) => void;
  disconnecting: boolean;
}) => {
  const connectedDate = new Date(acc.connected_at || acc.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.5,
        borderRadius: 3,
        borderColor: '#f9a8d4',
        bgcolor: 'background.paper',
        transition: 'box-shadow 0.2s',
        '&:hover': { boxShadow: '0 4px 16px rgba(225,48,108,0.1)' },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {/* Avatar */}
        <Box sx={{ position: 'relative', flexShrink: 0 }}>
          <Avatar
            src={acc.profile_pic}
            sx={{
              width: 56,
              height: 56,
              background: IG_GRAD,
              fontSize: '1.25rem',
              fontWeight: 700,
            }}
          >
            {acc.username?.charAt(0).toUpperCase()}
          </Avatar>
          {/* Online badge */}
          <Box
            sx={{
              position: 'absolute',
              bottom: 1,
              right: 1,
              width: 14,
              height: 14,
              borderRadius: '50%',
              bgcolor: '#22c55e',
              border: '2px solid',
              borderColor: 'background.paper',
            }}
          />
        </Box>

        {/* Info */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
            <Typography fontWeight={700} fontSize={15} sx={{ color: 'text.primary' }}>
              @{acc.username}
            </Typography>
            <CheckIcon sx={{ fontSize: 15, color: '#22c55e' }} />
            <Chip
              label="Connected"
              size="small"
              sx={{
                height: 20,
                fontSize: 11,
                fontWeight: 700,
                bgcolor: '#dcfce7',
                color: '#15803d',
              }}
            />
          </Box>
          {acc.name && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.25 }}>
              <PersonIcon sx={{ fontSize: 13, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">
                {acc.name}
              </Typography>
            </Box>
          )}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.25 }}>
            <CalIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
            <Typography variant="caption" color="text.secondary">
              Connected {connectedDate}
            </Typography>
          </Box>
        </Box>

        {/* Actions */}
        <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
          <Tooltip title="View on Instagram">
            <IconButton
              size="small"
              component="a"
              href={`https://www.instagram.com/${acc.username}`}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ color: 'text.secondary', '&:hover': { color: IG_PINK } }}
            >
              <OpenIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Disconnect account">
            <IconButton
              size="small"
              onClick={() => onDisconnect(acc)}
              disabled={disconnecting}
              sx={{
                color: 'text.secondary',
                '&:hover': { color: '#ef4444', bgcolor: '#fee2e2' },
              }}
            >
              {disconnecting ? <CircularProgress size={16} /> : <DeleteIcon sx={{ fontSize: 17 }} />}
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Metadata */}
      <Divider sx={{ my: 1.5 }} />
      <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="caption" color="text.disabled" fontWeight={600} display="block">
            USER ID
          </Typography>
          <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.primary' }}>
            {acc.user_id || acc.webhook_id}
          </Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.disabled" fontWeight={600} display="block">
            TOKEN TYPE
          </Typography>
          <Typography variant="caption" sx={{ textTransform: 'capitalize', color: 'text.primary' }}>
            {acc.token_type || 'Bearer'}
          </Typography>
        </Box>
        {acc.expires_in && (
          <Box>
            <Typography variant="caption" color="text.disabled" fontWeight={600} display="block">
              EXPIRES IN
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.primary' }}>
              {Math.floor(acc.expires_in / 86400)} days
            </Typography>
          </Box>
        )}
      </Stack>
    </Paper>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────
const LinkInstagram = () => {
  const qc = useQueryClient();
  const [connecting, setConnecting] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState<InstaAccount | null>(null);

  // ── Data ──
  const meQuery = useQuery({ queryKey: ['user'], queryFn: instaAPI.getMe });
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['instaAccounts'],
    queryFn: instaAPI.getAccounts,
    retry: false,
  });

  const accounts: InstaAccount[] = data?.data?.accounts || [];
  // checkInstaInbox middleware returns { msg: "..." } without success:false,
  // so check both: explicit success:false AND success absent when data loaded.
  const dataLoaded = !isLoading && data !== undefined;
  const apiError = error || (dataLoaded && !data?.data?.success);
  const errorMsg: string = (data?.data as any)?.msg || '';

  // Extract user UID for webhook URL
  const uid = meQuery.data?.data?.data?.uid || meQuery.data?.data?.uid || '';
  const webhookUrl = uid
    ? `${window.location.protocol}//${window.location.host}/api/insta/webhook/${uid}`
    : '';

  // ── Delete mutation ──
  const delMutation = useMutation({
    mutationFn: (id: number) => instaAPI.deleteAccount(id),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Instagram account disconnected');
        setAccountToDelete(null);
        qc.invalidateQueries({ queryKey: ['instaAccounts'] });
      } else {
        toast.error(res.data?.msg || 'Failed to disconnect');
      }
    },
    onError: () => toast.error('Something went wrong'),
  });

  // ── postMessage listener ── (listens for INSTA_CONNECTED from the OAuth popup)
  const handleMessage = useCallback(
    (e: MessageEvent) => {
      if (e.data?.type === 'INSTA_CONNECTED') {
        qc.invalidateQueries({ queryKey: ['instaAccounts'] });
        toast.success('Instagram account connected!');
        setConnecting(false);
      }
    },
    [qc],
  );

  useEffect(() => {
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [handleMessage]);

  // ── Connect handler ──
  const handleConnect = async () => {
    setConnecting(true);
    try {
      const res = await instaAPI.getAuthUrl();
      if (!res.data?.success || !res.data?.url) {
        toast.error(res.data?.msg || 'Instagram is not configured. Contact administrator.');
        setConnecting(false);
        return;
      }

      const popup = window.open(
        res.data.url,
        'instagram-oauth',
        'width=620,height=720,scrollbars=yes,resizable=yes',
      );

      // Poll for popup closure as a fallback (only stop connecting if
      // postMessage hasn't already resolved it)
      const poll = setInterval(() => {
        if (!popup || popup.closed) {
          clearInterval(poll);
          qc.invalidateQueries({ queryKey: ['instaAccounts'] });
          setConnecting((prev) => { if (prev) return false; return prev; });
        }
      }, 1000);
    } catch {
      toast.error('Failed to start Instagram connection');
      setConnecting(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ maxWidth: 760, mx: 'auto' }}>

      {/* ── PAGE HEADER ── */}
      <Paper
        elevation={0}
        sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}
      >
        {/* Gradient banner */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            px: 3,
            py: 2.5,
            background: IG_GRAD,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: '14px',
                bgcolor: 'rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <InstagramIcon sx={{ color: '#fff', fontSize: 30 }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '1.2rem', color: '#fff' }}>
                Link Instagram
              </Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: '13px' }}>
                Connect your Instagram Business account to manage DMs and comments
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Refresh accounts">
              <IconButton
                size="small"
                onClick={() => refetch()}
                disabled={isLoading}
                sx={{
                  color: '#fff',
                  bgcolor: 'rgba(255,255,255,0.18)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.32)' },
                }}
              >
                {isLoading ? <CircularProgress size={16} sx={{ color: '#fff' }} /> : <RefreshIcon sx={{ fontSize: 18 }} />}
              </IconButton>
            </Tooltip>
            {accounts.length > 0 && (
              <Chip
                icon={<CheckIcon sx={{ fontSize: 14, color: '#fff !important' }} />}
                label={`${accounts.length} connected`}
                size="small"
                sx={{
                  color: '#fff',
                  bgcolor: 'rgba(255,255,255,0.2)',
                  border: '1px solid rgba(255,255,255,0.35)',
                  fontWeight: 700,
                  fontSize: 11,
                }}
              />
            )}
          </Box>
        </Box>

        {/* Requirements strip */}
        <Box
          sx={{
            px: 3,
            py: 1.75,
            bgcolor: '#fff0f6',
            borderTop: '1px solid #fce7f3',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 1.25,
          }}
        >
          <InfoIcon sx={{ fontSize: 16, color: '#9d174d', mt: 0.15, flexShrink: 0 }} />
          <Box>
            <Typography variant="body2" fontWeight={700} sx={{ color: '#9d174d', mb: 0.5 }}>
              Requirements
            </Typography>
            <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
              {[
                'Instagram Business or Creator account',
                'Plan must include Instagram Inbox',
                'Instagram app configured by administrator',
              ].map((r, i) => (
                <Chip
                  key={i}
                  label={r}
                  size="small"
                  sx={{
                    bgcolor: '#fce7f3',
                    color: '#9d174d',
                    fontWeight: 500,
                    fontSize: 11,
                    height: 22,
                  }}
                />
              ))}
            </Stack>
          </Box>
        </Box>
      </Paper>

      {/* ── Plan / API error ── */}
      {apiError && errorMsg && (
        <Alert
          severity="warning"
          icon={<WarnIcon />}
          sx={{ mb: 3, borderRadius: 2 }}
        >
          {errorMsg}
        </Alert>
      )}

      {/* ── Loading ── */}
      {isLoading && (
        <PageLoader inline subtitle="Loading…" />
      )}

      {!isLoading && (
        <>
          {/* ── CONNECTED ACCOUNTS ── */}
          {accounts.length > 0 && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} mb={1.5} sx={{ color: 'text.primary' }}>
                Connected Accounts ({accounts.length})
              </Typography>
              <Stack spacing={1.5}>
                {accounts.map((acc) => (
                  <AccountCard
                    key={acc.id}
                    acc={acc}
                    onDisconnect={setAccountToDelete}
                    disconnecting={delMutation.isPending && accountToDelete?.id === acc.id}
                  />
                ))}
              </Stack>
            </Box>
          )}

          {/* ── CONNECT / ADD ACCOUNT CTA ── */}
          <Paper
            variant="outlined"
            sx={{
              borderRadius: 3,
              borderStyle: accounts.length === 0 ? 'dashed' : 'solid',
              borderColor: '#f9a8d4',
              p: 4,
              textAlign: 'center',
              bgcolor: 'background.paper',
            }}
          >
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: '18px',
                mx: 'auto',
                mb: 2,
                background: IG_GRAD,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <InstagramIcon sx={{ color: '#fff', fontSize: 36 }} />
            </Box>

            <Typography variant="h6" fontWeight={700} gutterBottom sx={{ color: 'text.primary' }}>
              {accounts.length === 0 ? 'Connect Instagram Account' : 'Add Another Account'}
            </Typography>

            <Typography color="text.secondary" mb={3} sx={{ maxWidth: 420, mx: 'auto', fontSize: 14 }}>
              A popup window will open for you to authenticate with Instagram. Make sure your
              browser doesn't block popups for this site.
            </Typography>

            {/* Button + caption stacked and centered */}
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
              <Button
                variant="contained"
                size="large"
                startIcon={
                  connecting ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <LinkIcon />
                  )
                }
                onClick={handleConnect}
                disabled={connecting}
                sx={{
                  background: IG_GRAD,
                  textTransform: 'none',
                  fontWeight: 700,
                  px: 4,
                  py: 1.25,
                  borderRadius: '10px',
                  boxShadow: '0 4px 14px rgba(225,48,108,0.35)',
                  '&:hover': {
                    background: IG_GRAD,
                    boxShadow: '0 6px 18px rgba(225,48,108,0.4)',
                    opacity: 0.92,
                  },
                }}
              >
                {connecting ? 'Connecting…' : 'Connect with Instagram'}
              </Button>

              <Typography variant="caption" color="text.disabled">
                You'll be redirected to Instagram for authentication
              </Typography>
            </Box>
          </Paper>

          {/* ── WEBHOOK URL ── */}
          {uid && (
            <Paper
              variant="outlined"
              sx={{ mt: 3, borderRadius: 3, p: 2.5, borderColor: 'divider', bgcolor: 'action.hover' }}
            >
              <Typography variant="subtitle2" fontWeight={700} mb={0.75} sx={{ color: 'text.primary' }}>
                Your Webhook URL
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
                Use this URL in your Instagram App settings under Webhooks → Callback URL.
                The verify token is your user ID (the last segment of the URL).
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Paper
                  variant="outlined"
                  sx={{
                    flex: 1,
                    px: 1.5,
                    py: 1,
                    borderRadius: 2,
                    bgcolor: 'background.paper',
                    borderColor: 'divider',
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{ fontFamily: 'monospace', fontSize: 12.5, color: 'text.primary', wordBreak: 'break-all' }}
                  >
                    {webhookUrl}
                  </Typography>
                </Paper>
                <Tooltip title="Copy webhook URL">
                  <IconButton
                    size="small"
                    onClick={() => {
                      navigator.clipboard.writeText(webhookUrl);
                      toast.success('Webhook URL copied!');
                    }}
                    sx={{ color: IG_PINK, border: '1px solid #fce7f3', borderRadius: 2 }}
                  >
                    <CopyIcon sx={{ fontSize: 17 }} />
                  </IconButton>
                </Tooltip>
              </Box>

              {/* Subscribed fields note */}
              <Alert
                severity="info"
                icon={<InfoIcon sx={{ fontSize: 16 }} />}
                sx={{ mt: 2, borderRadius: 2, fontSize: 12.5 }}
              >
                Subscribe to <strong>messages</strong> and <strong>comments</strong> fields
                in your Instagram webhook configuration to receive DMs and comment events.
              </Alert>
            </Paper>
          )}
        </>
      )}

      {/* ── Delete confirmation dialog ── */}
      <Dialog open={!!accountToDelete} onClose={() => setAccountToDelete(null)}>
        <DialogTitle fontWeight={700}>Disconnect Instagram Account?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to disconnect{' '}
            <strong>@{accountToDelete?.username}</strong>? You will stop receiving
            DMs and comments from this account until you reconnect.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setAccountToDelete(null)}
            sx={{ textTransform: 'none', color: 'text.secondary' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={() => accountToDelete && delMutation.mutate(accountToDelete.id)}
            disabled={delMutation.isPending}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: 2,
              boxShadow: 'none',
              bgcolor: '#ef4444',
              '&:hover': { bgcolor: '#dc2626' },
            }}
          >
            {delMutation.isPending ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              'Disconnect'
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default LinkInstagram;
