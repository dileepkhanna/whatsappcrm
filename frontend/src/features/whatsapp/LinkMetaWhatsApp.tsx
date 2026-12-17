import { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Paper,
  Stack,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Info as InfoIcon,
  Link as LinkIcon,
  Cloud as CloudIcon,
  Key as KeyIcon,
  ContentCopy as ContentCopyIcon,
} from '@mui/icons-material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { whatsappAPI } from '../../api/whatsapp.service';
import PageLoader from '../../components/common/PageLoader';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`tabpanel-${index}`}
      aria-labelledby={`tab-${index}`}
      {...other}
    >
      {value === index && <Box>{children}</Box>}
    </div>
  );
}

declare global {
  interface Window {
    FB?: any;
    fbAsyncInit?: () => void;
  }
}

const LinkMetaWhatsApp = () => {
  const [tabValue, setTabValue] = useState(0);
  const [showToken, setShowToken] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [responseData, setResponseData] = useState<any>(null);

  // Embedded-signup state
  const [embedKeys, setEmbedKeys] = useState<{ embed_app_id: string | null; embed_app_config: string | null }>({
    embed_app_id: null,
    embed_app_config: null,
  });
  const [sdkReady, setSdkReady] = useState(false);
  const [embedProcessing, setEmbedProcessing] = useState(false);
  const [embedError, setEmbedError] = useState('');
  const [embedSuccess, setEmbedSuccess] = useState('');
  // Captured from the WhatsApp Embedded Signup message event
  const sessionInfoRef = useRef<{ waba_id?: string; phone_number_id?: string; business_id?: string; isCoexistence?: boolean }>({});

  // Simple controlled form state
  const [waba_id, setWabaId] = useState('');
  const [access_token, setAccessToken] = useState('');
  const [business_phone_number_id, setBusinessPhoneNumberId] = useState('');
  const [app_id, setAppId] = useState('');

  // Get base URL - prefer ngrok header if available, then env var, then current origin
  const getBaseUrl = () => {
    // Check if accessed via ngrok (ngrok adds a special header that shows in the browser URL)
    const currentUrl = window.location.origin;
    if (currentUrl.includes('ngrok')) {
      return currentUrl;
    }
    // Otherwise use env var or localhost
    return import.meta.env.VITE_API_URL || currentUrl;
  };

  const apiBaseUrl = getBaseUrl();

  // Fetch existing Meta API configuration
  const metaKeysQuery = useQuery({
    queryKey: ['metaKeys'],
    queryFn: whatsappAPI.getMetaKeys,
  });

  useEffect(() => {
    // Fetch user UID to construct webhook URL automatically
    const fetchWebhookUrl = async () => {
      try {
        // Check both possible token locations
        const token = localStorage.getItem('wacrm_token') || localStorage.getItem('wacrm_user');
        console.log('[LinkMetaWhatsApp] Token exists:', !!token);
        console.log('[LinkMetaWhatsApp] Token from wacrm_token:', !!localStorage.getItem('wacrm_token'));
        console.log('[LinkMetaWhatsApp] Token from wacrm_user:', !!localStorage.getItem('wacrm_user'));
        
        if (!token) {
          console.log('[LinkMetaWhatsApp] No token found in localStorage, using placeholder');
          setWebhookUrl(`${apiBaseUrl}/api/inbox/embed/webhook/USER_UID_HERE`);
          return;
        }

        // Try to decode JWT to get UID directly
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          console.log('[LinkMetaWhatsApp] Decoded token payload:', payload);
          
          if (payload.uid) {
            const url = `${apiBaseUrl}/api/inbox/embed/webhook/${payload.uid}`;
            console.log('[LinkMetaWhatsApp] Generated webhook URL from token:', url);
            setWebhookUrl(url);
            return;
          }
        } catch (decodeError) {
          console.log('[LinkMetaWhatsApp] Could not decode token, fetching from API');
        }

        // Fallback: fetch from API
        console.log('[LinkMetaWhatsApp] Fetching user data from:', `${apiBaseUrl}/api/user/get_me?userOnly=true`);
        
        const response = await fetch(`${apiBaseUrl}/api/user/get_me?userOnly=true`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        console.log('[LinkMetaWhatsApp] Response status:', response.status);
        
        const result = await response.json();
        console.log('[LinkMetaWhatsApp] API Response:', result);
        
        if (result.success && result.data?.uid) {
          const uid = result.data.uid;
          const url = `${apiBaseUrl}/api/inbox/embed/webhook/${uid}`;
          console.log('[LinkMetaWhatsApp] Generated webhook URL from API:', url);
          setWebhookUrl(url);
        } else {
          console.error('[LinkMetaWhatsApp] Failed to get UID from API:', result);
          setWebhookUrl(`${apiBaseUrl}/api/inbox/embed/webhook/USER_UID_HERE`);
        }
      } catch (error) {
        console.error('[LinkMetaWhatsApp] Error fetching webhook URL:', error);
        setWebhookUrl(`${apiBaseUrl}/api/inbox/embed/webhook/USER_UID_HERE`);
      }
    };
    
    fetchWebhookUrl();
  }, [apiBaseUrl]);

  useEffect(() => {
    console.log('[LinkMetaWhatsApp] metaKeysQuery.data:', metaKeysQuery.data);
    
    const response = metaKeysQuery.data?.data;
    console.log('[LinkMetaWhatsApp] Extracted response:', response);

    if (response?.success && response?.data) {
      const data = response.data;
      console.log('[LinkMetaWhatsApp] Setting form fields with data:', data);

      setWabaId(data.waba_id || '');
      setAccessToken(data.access_token || '');
      setBusinessPhoneNumberId(data.business_phone_number_id || '');
      setAppId(data.app_id || '');

      // Don't override webhook URL from database
      // Keep the auto-generated one with UID
    } else {
      console.log('[LinkMetaWhatsApp] No valid data in response');
    }
  }, [metaKeysQuery.data]);

  // Fetch the embedded-signup app config (App ID + Login Configuration ID)
  useEffect(() => {
    whatsappAPI
      .getEmbedKeys()
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          setEmbedKeys({
            embed_app_id: res.data.data.embed_app_id || null,
            embed_app_config: res.data.data.embed_app_config || null,
          });
        }
      })
      .catch((e) => console.error('[LinkMetaWhatsApp] getEmbedKeys error:', e));
  }, []);

  // Load the Facebook JS SDK once we know the App ID
  useEffect(() => {
    const appId = embedKeys.embed_app_id;
    if (!appId) return;
    if (window.FB) {
      setSdkReady(true);
      return;
    }

    window.fbAsyncInit = () => {
      window.FB.init({
        appId,
        cookie: true,
        xfbml: true,
        version: 'v20.0',
      });
      setSdkReady(true);
    };

    if (!document.getElementById('facebook-jssdk')) {
      const script = document.createElement('script');
      script.id = 'facebook-jssdk';
      script.src = 'https://connect.facebook.net/en_US/sdk.js';
      script.async = true;
      script.defer = true;
      script.crossOrigin = 'anonymous';
      document.body.appendChild(script);
    }
  }, [embedKeys.embed_app_id]);

  // Listen for the WhatsApp Embedded Signup message event that carries the
  // waba_id / phone_number_id / business_id.
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!event.origin?.endsWith('facebook.com')) return;
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data?.type === 'WA_EMBEDDED_SIGNUP') {
          if (
            data.event === 'FINISH' ||
            data.event === 'FINISH_ONLY_WABA' ||
            data.event === 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING'
          ) {
            sessionInfoRef.current = {
              waba_id: data.data?.waba_id,
              phone_number_id: data.data?.phone_number_id,
              business_id: data.data?.business_id,
              // Coexistence: number stays on the WhatsApp Business app too
              isCoexistence: data.event === 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING',
            };
          } else if (data.event === 'CANCEL') {
            setEmbedProcessing(false);
            setEmbedError('Signup was cancelled before completion.');
          }
        }
      } catch {
        // non-JSON messages from FB are ignored
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Update manual configuration
  const updateMetaMutation = useMutation({
    mutationFn: whatsappAPI.updateMeta,
    onSuccess: async (response) => {
      if (response.data?.success) {
        await metaKeysQuery.refetch();
      }
    },
    onError: (error) => {
      console.error('Update error:', error);
    },
  });

  const handleManualSubmit = () => {
    if (!waba_id || !access_token || !app_id) {
      return;
    }
    
    updateMetaMutation.mutate({
      waba_id,
      access_token,
      business_phone_number_id,
      app_id,
    });
  };

  const handleFetchData = async () => {
    try {
      // First refetch the meta keys
      await metaKeysQuery.refetch();
      
      // Then fetch business details from Meta API
      const token = localStorage.getItem('wacrm_token') || localStorage.getItem('wacrm_user');
      if (!token) {
        console.error('No token found');
        return;
      }

      // Check if we have business_phone_number_id and access_token
      if (!business_phone_number_id || !access_token) {
        console.log('Waiting for Meta keys to be populated...');
        return;
      }

      // Fetch business details directly from Meta API
      const metaUrl = `https://graph.facebook.com/v18.0/${business_phone_number_id}`;
      const response = await fetch(metaUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${access_token}`
        }
      });

      const data = await response.json();
      console.log('[LinkMetaWhatsApp] Meta API Response:', data);
      
      // Set response data to display
      setResponseData(data);
    } catch (error) {
      console.error('[LinkMetaWhatsApp] Error fetching business details:', error);
      setResponseData({ error: 'Failed to fetch business details' });
    }
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
  };

  const handleEmbeddedLogin = () => {
    setEmbedError('');
    setEmbedSuccess('');

    if (!embedKeys.embed_app_id || !embedKeys.embed_app_config) {
      setEmbedError('Embedded signup is not configured. Ask the admin to set the App ID and Configuration ID.');
      return;
    }
    if (!window.FB || !sdkReady) {
      setEmbedError('Facebook SDK is still loading. Please try again in a moment.');
      return;
    }

    setEmbedProcessing(true);
    sessionInfoRef.current = {};

    // The FB SDK rejects async callbacks ("Expression is of type asyncfunction"),
    // so this must be a plain function; async work happens inside setTimeout.
    window.FB.login(
      (response: any) => {
        const authCode = response?.authResponse?.code;
        if (!authCode) {
          setEmbedProcessing(false);
          setEmbedError('Login was not completed. No authorization code returned.');
          return;
        }

        // Give the message event a brief moment to populate session info
        setTimeout(async () => {
          const info = sessionInfoRef.current;
          try {
            const res = await whatsappAPI.exchangeEmbedToken({
              authCode,
              wabaId: info.waba_id,
              phoneNumId: info.phone_number_id,
              businessId: info.business_id,
              isCoexistence: !!info.isCoexistence,
            });
            if (res.data?.success) {
              const warnings: string[] = res.data?.data?.warnings || [];
              setEmbedSuccess(
                warnings.length
                  ? `Connected, but please check: ${warnings.join(' | ')}`
                  : 'WhatsApp Business Account connected successfully!'
              );
              await metaKeysQuery.refetch();
            } else {
              setEmbedError(res.data?.msg || 'Failed to connect. Please try again.');
            }
          } catch (e: any) {
            setEmbedError(e?.response?.data?.msg || 'Failed to exchange token. Please try again.');
          } finally {
            setEmbedProcessing(false);
          }
        }, 800);
      },
      {
        config_id: embedKeys.embed_app_config,
        response_type: 'code',
        override_default_response_type: true,
        extras: { setup: {}, featureType: '', sessionInfoVersion: '3' },
      }
    );
  };

  if (metaKeysQuery.isLoading) {
    return <PageLoader inline subtitle="Loading…" />;
  }

  const isConnected = metaKeysQuery.data?.data?.success && metaKeysQuery.data?.data?.data;

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', p: { xs: 1.5, sm: 3 } }}>
      <Box sx={{ maxWidth: 900, mx: 'auto' }}>
        {/* Hero Header */}
        <Paper
          elevation={0}
          sx={{
            borderRadius: '16px',
            overflow: 'hidden',
            mb: 3,
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
              flexWrap: 'wrap',
              p: 3,
              background: 'linear-gradient(135deg, #008069 0%, #25d366 100%)',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 52,
                  height: 52,
                  borderRadius: '14px',
                  bgcolor: 'rgba(255,255,255,0.18)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CloudIcon sx={{ fontSize: 28, color: '#fff' }} />
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 700, fontSize: '22px', color: '#fff', lineHeight: 1.2 }}>
                  Link Meta WhatsApp
                </Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: '13px' }}>
                  Connect your WhatsApp Business Account with the Meta Cloud API
                </Typography>
              </Box>
            </Box>

            <Chip
              icon={
                isConnected ? (
                  <CheckCircleIcon sx={{ fontSize: 16, color: '#fff !important' }} />
                ) : (
                  <ErrorIcon sx={{ fontSize: 16, color: '#fff !important' }} />
                )
              }
              label={isConnected ? 'Connected' : 'Not Connected'}
              size="small"
              sx={{
                fontWeight: 700,
                fontSize: '12px',
                height: 30,
                color: '#fff',
                bgcolor: isConnected ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)',
                border: '1px solid rgba(255,255,255,0.35)',
              }}
            />
          </Box>

          {/* Tabs - pill style inside header card */}
          <Box sx={{ display: 'flex', gap: 1, p: 1.5, bgcolor: 'background.paper', borderTop: '1px solid', borderColor: 'divider' }}>
            {[
              { i: 0, label: 'Embed Login', icon: <LinkIcon sx={{ fontSize: 16 }} /> },
              { i: 1, label: 'Manual Setup', icon: <KeyIcon sx={{ fontSize: 16 }} /> },
            ].map((t) => (
              <Button
                key={t.i}
                onClick={() => setTabValue(t.i)}
                startIcon={t.icon}
                sx={{
                  textTransform: 'none',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  px: 2.5,
                  py: 1,
                  borderRadius: '10px',
                  color: tabValue === t.i ? '#fff' : '#54656f',
                  bgcolor: tabValue === t.i ? '#008069' : 'transparent',
                  '&:hover': {
                    bgcolor: tabValue === t.i ? '#006e5a' : '#e7f7ee',
                  },
                }}
              >
                {t.label}
              </Button>
            ))}
          </Box>
        </Paper>

        <Paper
          elevation={0}
          sx={{ borderRadius: '16px', border: '1px solid', borderColor: 'divider', p: 3 }}
        >
          {/* Embedded Login Tab */}
          <TabPanel value={tabValue} index={0}>
            <Stack spacing={3}>
              {/* Info Alert */}
              <Alert severity="info" icon={<InfoIcon />}>
                <Typography variant="body2" sx={{ mb: 0.5, fontWeight: 600 }}>
                  Easiest way to connect
                </Typography>
                <Typography variant="caption" sx={{ display: 'block' }}>
                  Use Meta's embedded login to automatically configure your WhatsApp Business Account.
                  This is the recommended method for most users.
                </Typography>
              </Alert>

              {/* Features */}
              <Paper elevation={0} sx={{ bgcolor: 'action.hover', p: 3, borderRadius: 2 }}>
                <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
                  What you'll get:
                </Typography>
                <Stack spacing={1.5}>
                  {[
                    'Automatic configuration setup',
                    'Secure token management',
                    'Business profile verification',
                    'Phone number selection',
                    'Instant connection',
                  ].map((feature, index) => (
                    <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <CheckCircleIcon sx={{ fontSize: 18, color: 'success.main' }} />
                      <Typography variant="body2">{feature}</Typography>
                    </Box>
                  ))}
                </Stack>
              </Paper>

              {/* Not-configured notice */}
              {!embedKeys.embed_app_id && (
                <Alert severity="warning" icon={<InfoIcon />}>
                  Embedded signup isn't configured yet. Ask your administrator to set the Meta
                  App ID and Login Configuration ID, or use the Manual Setup tab.
                </Alert>
              )}

              {/* Status messages */}
              {embedError && (
                <Alert severity="error" icon={<ErrorIcon />} onClose={() => setEmbedError('')}>
                  {embedError}
                </Alert>
              )}
              {embedSuccess && (
                <Alert severity="success" icon={<CheckCircleIcon />} onClose={() => setEmbedSuccess('')}>
                  {embedSuccess}
                </Alert>
              )}

              {/* Login Button */}
              <Box sx={{ textAlign: 'center', pt: 2 }}>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={!embedProcessing && <CloudIcon />}
                  onClick={handleEmbeddedLogin}
                  disabled={embedProcessing || !embedKeys.embed_app_id || !sdkReady}
                  sx={{
                    bgcolor: '#1877F2',
                    px: 4,
                    py: 1.5,
                    fontSize: '15px',
                    textTransform: 'none',
                    fontWeight: 600,
                    borderRadius: '10px',
                    '&:hover': {
                      bgcolor: '#166FE5',
                    },
                  }}
                >
                  {embedProcessing ? (
                    <CircularProgress size={20} color="inherit" />
                  ) : !sdkReady && embedKeys.embed_app_id ? (
                    'Loading…'
                  ) : (
                    'Login with Meta'
                  )}
                </Button>
                <Typography variant="caption" sx={{ mt: 1.5, display: 'block' }} color="text.secondary">
                  A Meta popup will open for authentication
                </Typography>
              </Box>

              {/* Instructions */}
              <Divider />
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600 }}>
                  Steps to connect:
                </Typography>
                <Stack spacing={1}>
                  {[
                    'Click "Login with Meta" button above',
                    'Sign in to your Meta Business Account',
                    'Select your WhatsApp Business Account',
                    'Choose the phone number to connect',
                    'Grant necessary permissions',
                    'Complete the setup',
                  ].map((step, index) => (
                    <Box key={index} sx={{ display: 'flex', gap: 2 }}>
                      <Chip
                        label={index + 1}
                        size="small"
                        sx={{
                          width: 24,
                          height: 24,
                          fontSize: '12px',
                          fontWeight: 700,
                        }}
                      />
                      <Typography variant="body2" sx={{ pt: 0.2 }}>
                        {step}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Stack>
          </TabPanel>

          {/* Manual Configuration Tab */}
          <TabPanel value={tabValue} index={1}>
            <Stack spacing={2}>
              {/* Connection Status Card */}
              {metaKeysQuery.data?.data?.success && metaKeysQuery.data?.data?.data && waba_id && (
                <Alert 
                  severity="success" 
                  icon={<CheckCircleIcon />}
                  sx={{ mb: 1 }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                    Meta WhatsApp is Connected
                  </Typography>
                  <Typography variant="caption" sx={{ display: 'block' }}>
                    Account ID: {waba_id} • Phone ID: {business_phone_number_id}
                  </Typography>
                </Alert>
              )}

              {/* Webhook Configuration Instructions */}
              <Alert severity="info" icon={<InfoIcon />} sx={{ mb: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                  Webhook Configuration for Meta
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', mb: 0.5 }}>
                  The webhook URL below is automatically generated with your user ID. Use it in Meta Developer Console:
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', fontFamily: 'monospace', fontSize: '11px' }}>
                  1. For local testing, use ngrok: ngrok http 3010 (Meta requires public HTTPS URL)
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', fontFamily: 'monospace', fontSize: '11px' }}>
                  2. Callback URL: Replace localhost with your ngrok URL
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', fontFamily: 'monospace', fontSize: '11px' }}>
                  3. Verify Token: Use the UID from the webhook URL
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', fontFamily: 'monospace', fontSize: '11px' }}>
                  4. Subscribe to "messages" field in webhook configuration
                </Typography>
              </Alert>

              {/* Your Webhook URL */}
              <Box>
                <TextField
                  fullWidth
                  label="Your Webhook URL"
                  size="small"
                  value={webhookUrl}
                  disabled
                  variant="outlined"
                  sx={{
                    '& .MuiInputLabel-root': { fontSize: '12px', color: '#6c757d' },
                    '& .MuiInputLabel-root.Mui-disabled': { color: '#6c757d' },
                    '& .MuiInputBase-input': { fontSize: '13px', fontFamily: 'monospace', color: '#212529', py: 1.5 },
                    '& .MuiInputBase-input.Mui-disabled': { WebkitTextFillColor: '#495057' },
                    '& .MuiOutlinedInput-root': {
                      bgcolor: 'action.hover',
                      '& fieldset': { borderColor: '#dee2e6' },
                      '&.Mui-disabled fieldset': { borderColor: '#dee2e6' },
                    },
                  }}
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton size="small" onClick={handleCopyWebhook} edge="end" title="Copy to clipboard">
                            <ContentCopyIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Box>

              {/* WhatsApp Business Account ID */}
              <Box>
                <TextField
                  fullWidth
                  label="WhatsApp Business Account ID"
                  size="small"
                  value={waba_id}
                  onChange={(e) => setWabaId(e.target.value)}
                  variant="outlined"
                  sx={{
                    '& .MuiInputLabel-root': { fontSize: '12px', color: '#6c757d' },
                    '& .MuiInputBase-input': { fontSize: '14px', color: '#212529', py: 1.5 },
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: '#dee2e6' },
                      '&:hover fieldset': { borderColor: '#adb5bd' },
                    },
                  }}
                />
              </Box>

              {/* Meta Access Token */}
              <Box>
                <TextField
                  fullWidth
                  label="Meta Access Token"
                  size="small"
                  type={showToken ? 'text' : 'password'}
                  value={access_token}
                  onChange={(e) => setAccessToken(e.target.value)}
                  variant="outlined"
                  helperText="Permanent token recommended"
                  sx={{
                    '& .MuiInputLabel-root': { fontSize: '12px', color: '#6c757d' },
                    '& .MuiInputBase-input': { fontSize: '14px', color: '#212529', py: 1.5 },
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: '#dee2e6' },
                      '&:hover fieldset': { borderColor: '#adb5bd' },
                    },
                    '& .MuiFormHelperText-root': { fontSize: '11px', color: '#6c757d', mx: 0 },
                  }}
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton size="small" onClick={() => setShowToken(!showToken)} edge="end">
                            {showToken ? <VisibilityOffIcon sx={{ fontSize: 18 }} /> : <VisibilityIcon sx={{ fontSize: 18 }} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Box>

              {/* Business Phone Number ID */}
              <Box>
                <TextField
                  fullWidth
                  label="Business Phone Number ID"
                  size="small"
                  value={business_phone_number_id}
                  onChange={(e) => setBusinessPhoneNumberId(e.target.value)}
                  variant="outlined"
                  sx={{
                    '& .MuiInputLabel-root': { fontSize: '12px', color: '#6c757d' },
                    '& .MuiInputBase-input': { fontSize: '14px', color: '#212529', py: 1.5 },
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: '#dee2e6' },
                      '&:hover fieldset': { borderColor: '#adb5bd' },
                    },
                  }}
                />
              </Box>

              {/* App ID */}
              <Box>
                <TextField
                  fullWidth
                  label="App ID"
                  size="small"
                  value={app_id}
                  onChange={(e) => setAppId(e.target.value)}
                  variant="outlined"
                  sx={{
                    '& .MuiInputLabel-root': { fontSize: '12px', color: '#6c757d' },
                    '& .MuiInputBase-input': { fontSize: '14px', color: '#212529', py: 1.5 },
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: '#dee2e6' },
                      '&:hover fieldset': { borderColor: '#adb5bd' },
                    },
                  }}
                />
              </Box>

              {/* Action Buttons */}
              <Box sx={{ display: 'flex', gap: 2, pt: 1 }}>
                <Button
                  variant="contained"
                  onClick={handleManualSubmit}
                  disabled={!waba_id || !access_token || !app_id || updateMetaMutation.isPending}
                  startIcon={updateMetaMutation.isPending ? <CircularProgress size={14} color="inherit" /> : <CheckCircleIcon sx={{ fontSize: 16 }} />}
                  sx={{
                    flex: 1,
                    textTransform: 'none',
                    bgcolor: '#008069',
                    color: 'white',
                    fontWeight: 600,
                    fontSize: '13px',
                    py: 1,
                    borderRadius: '10px',
                    boxShadow: 'none',
                    '&:hover': {
                      bgcolor: '#006e5a',
                      boxShadow: 'none',
                    },
                    '&:disabled': {
                      bgcolor: '#e9ecef',
                      color: '#adb5bd',
                    },
                  }}
                >
                  Save Configuration
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleFetchData}
                  disabled={metaKeysQuery.isFetching}
                  sx={{
                    textTransform: 'none',
                    borderColor: '#008069',
                    color: '#008069',
                    fontWeight: 600,
                    fontSize: '13px',
                    py: 1,
                    px: 3,
                    borderRadius: '10px',
                    '&:hover': {
                      borderColor: '#006e5a',
                      bgcolor: '#e7f7ee',
                    },
                    '&:disabled': {
                      opacity: 0.6,
                    },
                  }}
                >
                  {metaKeysQuery.isFetching ? <CircularProgress size={14} sx={{ mr: 1 }} /> : 'Fetch Details'}
                </Button>
              </Box>

              {metaKeysQuery.isError && (
                <Alert severity="error" icon={<ErrorIcon />} sx={{ fontSize: '13px' }}>
                  Failed to load Meta configuration
                </Alert>
              )}

              {/* Status Messages */}
              {updateMetaMutation.isError && (
                <Alert severity="error" icon={<ErrorIcon />} sx={{ fontSize: '13px' }}>
                  {(updateMetaMutation.error as any)?.response?.data?.msg || 'Failed to update configuration'}
                </Alert>
              )}
              {updateMetaMutation.isSuccess && updateMetaMutation.data?.data?.success && (
                <Alert severity="success" icon={<CheckCircleIcon />} sx={{ fontSize: '13px' }}>
                  {updateMetaMutation.data.data.msg || 'Configuration updated successfully!'}
                </Alert>
              )}

              {/* Response Data Section */}
              {responseData && (
                <Box sx={{ mt: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                    <InfoIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, fontSize: '13px', color: 'text.primary' }}>
                      Response Data
                    </Typography>
                    <Chip 
                      label="JSON" 
                      size="small" 
                      sx={{ 
                        height: 20, 
                        fontSize: '11px', 
                        fontWeight: 600,
                        bgcolor: 'action.hover',
                        color: 'text.secondary'
                      }} 
                    />
                  </Box>
                  <Paper 
                    elevation={0} 
                    sx={{ 
                      bgcolor: '#1e1e1e',
                      color: '#d4d4d4',
                      p: 2,
                      borderRadius: 1,
                      maxHeight: 400,
                      overflow: 'auto',
                      fontFamily: 'Consolas, Monaco, "Courier New", monospace',
                      fontSize: '12px',
                      lineHeight: 1.6,
                      border: '1px solid #333',
                    }}
                  >
                    <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {JSON.stringify(responseData, null, 2)}
                    </pre>
                  </Paper>
                </Box>
              )}
            </Stack>
          </TabPanel>
        </Paper>
      </Box>
    </Box>
  );
};

export default LinkMetaWhatsApp;
