import { useState, useEffect, useRef } from 'react';
import {
  Box,
  Button,
  Paper,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Tooltip,
  IconButton,
  InputAdornment,
} from '@mui/material';
import {
  Save as SaveIcon,
  Settings as SettingsIcon,
  Image as ImageIcon,
  Title as TitleIcon,
  Description as DescriptionIcon,
  Favorite as FaviconIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../../api/client';
import toast from 'react-hot-toast';

// ─── Types ────────────────────────────────────────────────────────────────────
interface SiteForm {
  app_name:                   string;
  page_title:                 string;
  meta_description:           string;
  currency_code:              string;
  currency_symbol:            string;
  exchange_rate:              string;
  login_header_footer:        string;
  home_page_tutorial:         string;
  chatbot_screen_tutorial:    string;
  broadcast_screen_tutorial:  string;
  custom_home:                string;
  is_custom_home:             boolean;
  rtl:                        boolean;
  // stored filenames (read-only, from DB)
  logo:                       string;
  favicon:                    string;
}

const EMPTY: SiteForm = {
  app_name:                  '',
  page_title:                '',
  meta_description:          '',
  currency_code:             'USD',
  currency_symbol:           '$',
  exchange_rate:             '1.0000',
  login_header_footer:       '',
  home_page_tutorial:        '',
  chatbot_screen_tutorial:   '',
  broadcast_screen_tutorial: '',
  custom_home:               '',
  is_custom_home:            false,
  rtl:                       false,
  logo:                      '',
  favicon:                   '',
};

// ─── Upload box component ─────────────────────────────────────────────────────
interface UploadBoxProps {
  label:       string;
  accept:      string;
  preview:     string;
  hint:        string;
  onFile:      (f: File) => void;
  onClear?:    () => void;
  icon:        React.ReactNode;
}
const UploadBox = ({ label, accept, preview, hint, onFile, onClear, icon }: UploadBoxProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <Box>
      <Typography variant="body2" fontWeight={600} sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.75 }}>
        {icon} {label}
      </Typography>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        style={{ display: 'none' }}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }}
      />
      <Box
        onClick={() => inputRef.current?.click()}
        sx={{
          width: '100%', height: 130, border: '2px dashed', borderColor: 'divider',
          borderRadius: 2, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          bgcolor: 'action.hover', cursor: 'pointer', position: 'relative',
          overflow: 'hidden', transition: 'border-color 0.15s',
          '&:hover': { borderColor: 'primary.main', bgcolor: 'action.selected' },
        }}
      >
        {preview ? (
          <>
            <Box
              component="img" src={preview} alt={label}
              sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
            />
            <Box sx={{
              position: 'absolute', bottom: 0, left: 0, right: 0,
              bgcolor: 'rgba(0,0,0,0.65)', color: '#fff',
              fontSize: 12, py: 0.5, textAlign: 'center',
            }}>
              Click to replace
            </Box>
          </>
        ) : (
          <>
            <ImageIcon sx={{ fontSize: 36, color: 'text.disabled', mb: 0.5 }} />
            <Typography variant="caption" color="text.secondary">Click to upload</Typography>
            <Typography variant="caption" color="text.disabled" sx={{ fontSize: 11 }}>{hint}</Typography>
          </>
        )}
      </Box>
      {preview && onClear && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
          <Tooltip title={`Remove ${label}`}>
            <IconButton size="small" onClick={(e) => { e.stopPropagation(); onClear(); }}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      )}
    </Box>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const AdminSiteSettings = () => {
  const [form, setForm]               = useState<SiteForm>(EMPTY);
  const [logoFile, setLogoFile]       = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [favFile, setFavFile]         = useState<File | null>(null);
  const [favPreview, setFavPreview]   = useState('');
  const queryClient = useQueryClient();

  // ── Load ───────────────────────────────────────────────────────────────────
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-site-settings'],
    queryFn: async () => {
      const res = await client.get('/api/admin/get_web_public');
      return res.data;
    },
  });

  useEffect(() => {
    if (!data?.data) return;
    const d = data.data;
    setForm({
      app_name:                  d.app_name                  || '',
      page_title:                d.page_title                || '',
      meta_description:          d.meta_description          || '',
      currency_code:             d.currency_code             || 'USD',
      currency_symbol:           d.currency_symbol           || '$',
      exchange_rate:             String(d.exchange_rate ?? '1.0000'),
      login_header_footer:       d.login_header_footer       || '',
      home_page_tutorial:        d.home_page_tutorial        || '',
      chatbot_screen_tutorial:   d.chatbot_screen_tutorial   || '',
      broadcast_screen_tutorial: d.broadcast_screen_tutorial || '',
      custom_home:               d.custom_home               || '',
      is_custom_home:            Boolean(d.is_custom_home),
      rtl:                       Boolean(d.rtl),
      logo:                      d.logo                      || '',
      favicon:                   d.favicon                   || '',
    });
    if (d.logo)    setLogoPreview(`/media/${d.logo}`);
    if (d.favicon) setFavPreview(`/media/${d.favicon}`);
  }, [data]);

  // ── File helpers ───────────────────────────────────────────────────────────
  const handleLogoFile = (file: File) => {
    if (file.size > 500 * 1024) { toast.error('Logo must be under 500 KB'); return; }
    setLogoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setLogoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleFavFile = (file: File) => {
    if (file.size > 200 * 1024) { toast.error('Favicon must be under 200 KB'); return; }
    setFavFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setFavPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  // ── Save ───────────────────────────────────────────────────────────────────
  const saveMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      if (logoFile)           fd.append('file', logoFile);
      else if (form.logo)     fd.append('logo', form.logo);
      if (favFile)            fd.append('favicon', favFile);
      else if (form.favicon)  fd.append('favicon_name', form.favicon);

      fd.append('app_name',                  form.app_name);
      fd.append('page_title',                form.page_title || form.app_name);
      fd.append('meta_description',          form.meta_description);
      fd.append('currency_code',             form.currency_code);
      fd.append('currency_symbol',           form.currency_symbol);
      fd.append('exchange_rate',             form.exchange_rate);
      fd.append('login_header_footer',       form.login_header_footer);
      fd.append('home_page_tutorial',        form.home_page_tutorial);
      fd.append('chatbot_screen_tutorial',   form.chatbot_screen_tutorial);
      fd.append('broadcast_screen_tutorial', form.broadcast_screen_tutorial);
      fd.append('custom_home',               form.custom_home);
      fd.append('is_custom_home',            form.is_custom_home ? '1' : '0');

      return client.post('/api/web/update_web_config', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: (res: any) => {
      if (res.data?.success || res.data?.msg === 'Web config updated') {
        toast.success('Site settings saved');
        queryClient.invalidateQueries({ queryKey: ['admin-site-settings'] });
        queryClient.invalidateQueries({ queryKey: ['site-settings'] });
        setLogoFile(null);
        setFavFile(null);
      } else {
        toast.error(res.data?.msg || 'Failed to save');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to save');
    },
  });

  const set = (field: keyof SiteForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((p) => ({ ...p, [field]: e.target.value }));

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
        <Alert severity="error">Failed to load site settings.</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1000, mx: 'auto' }}>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <SettingsIcon sx={{ fontSize: 28, color: 'text.secondary' }} />
          <Box>
            <Typography variant="h5" fontWeight="bold">Site Settings</Typography>
            <Typography variant="body2" color="text.secondary">Customise your app name, branding, and SEO.</Typography>
          </Box>
        </Box>
        <Button
          variant="contained"
          size="large"
          startIcon={saveMutation.isPending ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          sx={{ px: 4 }}
        >
          {saveMutation.isPending ? 'Saving…' : 'Save Changes'}
        </Button>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>

        {/* ── Left column ───────────────────────────────────────────────── */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>

          {/* Branding */}
          <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <ImageIcon fontSize="small" color="primary" /> Branding
            </Typography>

            {/* Logo + Favicon side by side */}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2.5 }}>
              <UploadBox
                label="App Logo"
                accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                preview={logoPreview}
                hint="PNG/JPG/SVG · max 500 KB"
                icon={<ImageIcon sx={{ fontSize: 14 }} />}
                onFile={handleLogoFile}
                onClear={() => { setLogoFile(null); setLogoPreview(''); setForm((p) => ({ ...p, logo: '' })); }}
              />
              <UploadBox
                label="Favicon"
                accept="image/png,image/jpeg,image/jpg,image/x-icon,image/svg+xml"
                preview={favPreview}
                hint="PNG/ICO/SVG · max 200 KB · 64×64 ideal"
                icon={<FaviconIcon sx={{ fontSize: 14 }} />}
                onFile={handleFavFile}
                onClear={() => { setFavFile(null); setFavPreview(''); setForm((p) => ({ ...p, favicon: '' })); }}
              />
            </Box>

            <Alert severity="info" sx={{ mb: 2.5, borderRadius: 1.5, py: 0.5 }}>
              Uploading a <strong>logo</strong> automatically updates the favicon too. Upload a separate <strong>favicon</strong> to override it.
            </Alert>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label="Application Name"
                value={form.app_name}
                onChange={set('app_name')}
                fullWidth
                required
                placeholder="WhatsCRM"
                helperText="Shown in the sidebar, login page, and email notifications."
              />
              <TextField
                label="Browser Tab Title"
                value={form.page_title}
                onChange={set('page_title')}
                fullWidth
                placeholder="WhatsCRM — WhatsApp CRM"
                helperText="What appears in the browser tab. Defaults to App Name if left empty."
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <TitleIcon fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                }}
              />
            </Box>
          </Paper>

        </Box>

        {/* ── Right column ──────────────────────────────────────────────── */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>

          {/* SEO */}
          <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <DescriptionIcon fontSize="small" color="primary" /> SEO
            </Typography>
            <TextField
              label="Meta Description"
              value={form.meta_description}
              onChange={set('meta_description')}
              fullWidth
              multiline
              rows={3}
              placeholder="A short description of your app shown by search engines and social shares."
              helperText="Recommended length: 120–160 characters."
            />
          </Paper>

          {/* Tutorial URLs */}
          <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
              Tutorial URLs
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label="Home Page Tutorial"
                value={form.home_page_tutorial}
                onChange={set('home_page_tutorial')}
                fullWidth
                size="small"
                placeholder="https://youtube.com/embed/..."
              />
              <TextField
                label="Chatbot Screen Tutorial"
                value={form.chatbot_screen_tutorial}
                onChange={set('chatbot_screen_tutorial')}
                fullWidth
                size="small"
                placeholder="https://youtube.com/embed/..."
              />
              <TextField
                label="Broadcast Screen Tutorial"
                value={form.broadcast_screen_tutorial}
                onChange={set('broadcast_screen_tutorial')}
                fullWidth
                size="small"
                placeholder="https://youtube.com/embed/..."
              />
            </Box>
          </Paper>

        </Box>
      </Box>
    </Box>
  );
};

export default AdminSiteSettings;
