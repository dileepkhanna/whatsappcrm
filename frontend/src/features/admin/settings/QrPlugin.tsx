import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Paper,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  RadioGroup,
  FormControlLabel,
  Radio,
  FormControl,
  Collapse,
  Divider,
  Chip,
  Stack,
} from '@mui/material';
import {
  Save as SaveIcon,
  QrCode as QrCodeIcon,
  Storage as LocalIcon,
  TableChart as MysqlIcon,
  Cloud as MongoIcon,
  CheckCircle as CheckIcon,
  Info as InfoIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../../api/client';
import toast from 'react-hot-toast';

type StorageType = 'local' | 'mysql' | 'mongodb';

interface StorageOption {
  value: StorageType;
  label: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const STORAGE_OPTIONS: StorageOption[] = [
  {
    value: 'local',
    label: 'Local File System',
    description: 'Store WhatsApp QR session files directly on the server. Simple setup, no extra dependencies. Best for single-server deployments.',
    icon: <LocalIcon />,
    color: '#1976d2',
  },
  {
    value: 'mysql',
    label: 'MySQL Database',
    description: 'Store sessions in the same MySQL database used by WhatsCRM. No extra credentials needed — uses your existing .env DB connection. Recommended for most deployments.',
    icon: <MysqlIcon />,
    color: '#e65100',
  },
  {
    value: 'mongodb',
    label: 'MongoDB',
    description: 'Store sessions in a dedicated MongoDB collection. Only needed if you have a separate MongoDB instance.',
    icon: <MongoIcon />,
    color: '#2e7d32',
  },
];

const AdminQrPlugin = () => {
  const [storageType, setStorageType]   = useState<StorageType>('local');
  const [mongodbString, setMongoString] = useState('');
  const queryClient = useQueryClient();

  // ── Load ───────────────────────────────────────────────────────────────────
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-qr-settings'],
    queryFn:  async () => {
      const res = await client.get('/api/admin/get_qr_set');
      return res.data;
    },
  });

  useEffect(() => {
    if (data?.data) {
      setStorageType((data.data.qr_storage as StorageType) || 'mysql');
      setMongoString(data.data.mongodb_string || '');
    }
  }, [data]);

  // ── Save ───────────────────────────────────────────────────────────────────
  const saveMutation = useMutation({
    mutationFn: async () =>
      client.post('/api/admin/update_qr_set', {
        type: storageType,
        mongodbString: storageType === 'mongodb' ? mongodbString.trim() : undefined,
      }),
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success(res.data?.msg || 'QR plugin settings saved');
        queryClient.invalidateQueries({ queryKey: ['admin-qr-settings'] });
      } else {
        toast.error(res.data?.msg || 'Failed to save settings');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to save settings');
    },
  });

  const handleSave = () => {
    if (storageType === 'mongodb' && !mongodbString.trim()) {
      toast.error('MongoDB connection string is required');
      return;
    }
    saveMutation.mutate();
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
        <Alert severity="error">Failed to load QR Plugin settings. Please try again.</Alert>
      </Box>
    );
  }

  const currentOption = STORAGE_OPTIONS.find((o) => o.value === storageType);

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 800, mx: 'auto' }}>

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <Paper sx={{
        p: 3, mb: 3, borderRadius: 3,
        background: 'linear-gradient(135deg,#455a64 0%,#78909c 100%)',
        color: '#fff', display: 'flex', alignItems: 'center', gap: 2,
      }}>
        <Box sx={{
          width: 56, height: 56, borderRadius: 2,
          bgcolor: 'rgba(255,255,255,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <QrCodeIcon sx={{ fontSize: 32 }} />
        </Box>
        <Box>
          <Typography variant="h5" fontWeight="bold">QR Plugin Settings</Typography>
          <Typography variant="body2" sx={{ opacity: 0.9 }}>
            Choose where WhatsApp QR session data is stored. Changes take effect
            after restarting the server.
          </Typography>
        </Box>
      </Paper>

      {/* ── Info ────────────────────────────────────────────────────────── */}
      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }} icon={<InfoIcon />}>
        Currently active: <strong>{currentOption?.label || storageType}</strong>
        {storageType !== (data?.data?.qr_storage || 'local') && (
          <Chip label="Unsaved change" color="warning" size="small" sx={{ ml: 1 }} />
        )}
      </Alert>

      <Paper sx={{ p: { xs: 2, md: 4 }, borderRadius: 3 }}>

        {/* ── Storage type selection ───────────────────────────────────── */}
        <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2 }}>
          Storage Backend
        </Typography>

        <FormControl component="fieldset" fullWidth>
          <RadioGroup
            value={storageType}
            onChange={(e) => setStorageType(e.target.value as StorageType)}
          >
            <Stack spacing={1.5}>
              {STORAGE_OPTIONS.map((opt) => (
                <Paper
                  key={opt.value}
                  variant="outlined"
                  onClick={() => setStorageType(opt.value)}
                  sx={{
                    p: 2, borderRadius: 2, cursor: 'pointer',
                    borderColor: storageType === opt.value ? opt.color : 'divider',
                    borderWidth: storageType === opt.value ? 2 : 1,
                    bgcolor: storageType === opt.value ? `${opt.color}08` : 'transparent',
                    transition: 'all 0.15s',
                    '&:hover': { borderColor: opt.color, bgcolor: `${opt.color}06` },
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                    <FormControlLabel
                      value={opt.value}
                      control={
                        <Radio
                          size="small"
                          sx={{ color: opt.color, '&.Mui-checked': { color: opt.color } }}
                        />
                      }
                      label=""
                      sx={{ m: 0, mr: -1 }}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <Box
                      sx={{
                        color: storageType === opt.value ? opt.color : 'text.secondary',
                        display: 'flex', alignItems: 'center', mt: 0.15,
                      }}
                    >
                      {opt.icon}
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography variant="body1" fontWeight={600}>
                          {opt.label}
                        </Typography>
                        {opt.value === 'mysql' && (
                          <Chip label="Recommended" size="small" color="warning" variant="outlined" sx={{ height: 20, fontSize: 10 }} />
                        )}
                        {storageType === opt.value && (
                          <CheckIcon sx={{ fontSize: 16, color: opt.color }} />
                        )}
                      </Box>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                        {opt.description}
                      </Typography>
                    </Box>
                  </Box>
                </Paper>
              ))}
            </Stack>
          </RadioGroup>
        </FormControl>

        {/* ── MongoDB connection string ────────────────────────────────── */}
        <Collapse in={storageType === 'mongodb'}>
          <Divider sx={{ my: 3 }} />
          <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
            MongoDB Connection String
          </Typography>
          <TextField
            fullWidth
            label="Connection String"
            value={mongodbString}
            onChange={(e) => setMongoString(e.target.value)}
            placeholder="mongodb+srv://user:password@cluster.mongodb.net/dbname"
            helperText="The server will test the connection before saving. Make sure the MongoDB user has read/write access."
            multiline
            minRows={1}
          />
          <Alert severity="info" sx={{ mt: 2, borderRadius: 2 }}>
            You can get a free cluster at{' '}
            <a href="https://www.mongodb.com/atlas" target="_blank" rel="noopener noreferrer">
              MongoDB Atlas
            </a>
            . Use the <strong>Connect → Drivers</strong> option and copy the connection string.
          </Alert>
        </Collapse>

        {/* ── Save ────────────────────────────────────────────────────── */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 4 }}>
          <Button
            variant="contained"
            size="large"
            startIcon={
              saveMutation.isPending
                ? <CircularProgress size={18} color="inherit" />
                : <SaveIcon />
            }
            onClick={handleSave}
            disabled={saveMutation.isPending}
            sx={{ px: 4 }}
          >
            {saveMutation.isPending ? 'Saving…' : 'Save Settings'}
          </Button>
        </Box>

        <Divider sx={{ my: 4 }} />

        {/* ── Notes ───────────────────────────────────────────────────── */}
        <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
          Important Notes
        </Typography>
        <Stack spacing={0.75}>
          {[
            'Changes to the storage backend take effect only after restarting the Node.js server.',
            'Existing QR sessions are NOT migrated automatically when you switch backends. Users will need to reconnect their WhatsApp after a backend change.',
            'MySQL storage uses the same database credentials already in your .env — no extra setup required.',
            'Local storage sessions are saved in the auth_info_baileys directory on the server.',
          ].map((note, i) => (
            <Box key={i} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.1, flexShrink: 0 }}>•</Typography>
              <Typography variant="body2" color="text.secondary">{note}</Typography>
            </Box>
          ))}
        </Stack>

      </Paper>
    </Box>
  );
};

export default AdminQrPlugin;
