import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  Button,
  Paper,
  Typography,
  Card,
  CardContent,
  CardActions,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Menu,
  MenuItem,
} from '@mui/material';
import {
  Add as AddIcon,
  QrCode2 as QrCodeIcon,
  Delete as DeleteIcon,
  MoreVert as MoreVertIcon,
  CheckCircle as CheckCircleIcon,
  RadioButtonChecked as RadioButtonCheckedIcon,
  PhoneAndroid as PhoneIcon,
  Sync as SyncIcon,
} from '@mui/icons-material';
import { qrAPI, QRInstance, normalizeStatus, QRUiStatus } from '../../api/qr.service';
import toast from 'react-hot-toast';
import { socketService } from '../../services/socket.service';
import PageLoader from '../../components/common/PageLoader';

const WhatsAppQR = () => {
  const [instances, setInstances] = useState<QRInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openQRDialog, setOpenQRDialog] = useState(false);
  const [selectedInstance, setSelectedInstance] = useState<QRInstance | null>(null);
  const [qrCode, setQrCode] = useState<string>('');
  const [qrLoading, setQrLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [menuInstance, setMenuInstance] = useState<QRInstance | null>(null);

  const [title, setTitle] = useState('');
  const [uniqueId, setUniqueId] = useState('');

  // Track which uniqueId's QR dialog is open so socket handlers can react
  // even across re-renders.
  const activeUniqueIdRef = useRef<string | null>(null);

  // ── Load instances ──
  const loadInstances = useCallback(async () => {
    try {
      const response = await qrAPI.getAllInstances();
      if (response.data.success) {
        setInstances(response.data.data || []);
      }
    } catch (error) {
      toast.error('Failed to load devices');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInstances();
  }, [loadInstances]);

  // Buffer the most recent QR per sessionId so we never miss one that arrives
  // before the dialog's active id is set (Baileys won't re-emit for ~45s).
  const qrBufferRef = useRef<Record<string, string>>({});

  // ── Socket: connect once, listen for QR + connection events ──
  useEffect(() => {
    const socket = socketService.connect();
    if (!socket) return;

    // Global QR event — payload { sessionId, qr (dataURL), timestamp }
    const onQr = (data: any) => {
      if (!data?.qr || !data?.sessionId) return;
      console.log('[QR] received for', data.sessionId, 'active:', activeUniqueIdRef.current);
      // Always buffer it, keyed by sessionId.
      qrBufferRef.current[data.sessionId] = data.qr;
      // If it matches the dialog we're showing, display it now.
      if (data.sessionId === activeUniqueIdRef.current) {
        setQrCode(data.qr);
        setQrLoading(false);
      }
    };

    // Global connection event — payload { sessionId, isConnected, phoneNumber }
    const onSessionUpdate = (data: any) => {
      if (data?.isConnected) {
        if (data.sessionId === activeUniqueIdRef.current) {
          toast.success('WhatsApp connected successfully!');
          setOpenQRDialog(false);
          setQrCode('');
          activeUniqueIdRef.current = null;
        }
        delete qrBufferRef.current[data.sessionId];
        loadInstances();
      }
    };

    socket.on('qr', onQr);
    socket.on('session-update', onSessionUpdate);

    return () => {
      socket.off('qr', onQr);
      socket.off('session-update', onSessionUpdate);
    };
  }, [loadInstances]);

  // ── Poll while a QR dialog is open (fallback in case socket misses) ──
  useEffect(() => {
    if (!openQRDialog) return;
    const interval = setInterval(loadInstances, 4000);
    return () => clearInterval(interval);
  }, [openQRDialog, loadInstances]);

  const generateUniqueId = () =>
    `wa_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

  // ── Create instance → open QR dialog for it ──
  const handleAddInstance = async () => {
    if (!title.trim()) {
      toast.error('Please enter a device name');
      return;
    }
    setCreating(true);
    const finalUniqueId = uniqueId.trim() || generateUniqueId();

    try {
      const response = await qrAPI.createInstance({
        title: title.trim(),
        uniqueId: finalUniqueId,
      });

      if (response.data.success) {
        setOpenAddDialog(false);
        setTitle('');
        setUniqueId('');
        await loadInstances();

        // Open the QR dialog directly with the id we just created (no stale find).
        const newInstance: QRInstance = {
          id: 0,
          uid: '',
          title: title.trim(),
          uniqueId: finalUniqueId,
          number: null,
          status: 'GENERATING',
        };
        openQrFor(newInstance, true); // already created via createInstance above
      } else {
        // Backend plan-limit messages come back without success flag sometimes
        toast.error(response.data.msg || 'Failed to create device');
      }
    } catch (error) {
      toast.error('Failed to create device');
      console.error(error);
    } finally {
      setCreating(false);
    }
  };

  // Open the QR dialog AND (re)start the session so a QR is generated.
  // `alreadyCreated` = true when we just called gen_qr in handleAddInstance,
  // so we don't call it twice.
  const openQrFor = async (instance: QRInstance, alreadyCreated = false) => {
    setSelectedInstance(instance);
    activeUniqueIdRef.current = instance.uniqueId;

    const buffered = qrBufferRef.current[instance.uniqueId];
    if (buffered) {
      setQrCode(buffered);
      setQrLoading(false);
    } else {
      setQrCode('');
      setQrLoading(true);
    }
    setOpenQRDialog(true);

    // If this instance isn't freshly created, trigger session (re)generation.
    // gen_qr inserts-or-restarts the Baileys session and emits the QR via socket.
    if (!alreadyCreated) {
      try {
        const res = await qrAPI.createInstance({
          title: instance.title,
          uniqueId: instance.uniqueId,
        });
        if (!res.data.success && res.data.msg) {
          // Plan-limit or duplicate — surface the message but keep dialog open
          // in case the session still starts.
          console.warn('[QR] gen_qr responded:', res.data.msg);
        }
      } catch (e) {
        console.error('[QR] failed to (re)start session', e);
        toast.error('Failed to start QR session');
      }
    }
  };

  const closeQrDialog = () => {
    setOpenQRDialog(false);
    setQrCode('');
    setSelectedInstance(null);
    activeUniqueIdRef.current = null;
  };

  const handleDelete = async (instance: QRInstance) => {
    if (!confirm(`Delete "${instance.title}"? This will log out the WhatsApp session.`)) return;
    try {
      const response = await qrAPI.deleteInstance(instance.uniqueId);
      if (response.data.success) {
        toast.success('Device deleted');
        loadInstances();
      } else {
        toast.error(response.data.msg || 'Failed to delete device');
      }
    } catch (error) {
      toast.error('Failed to delete device');
      console.error(error);
    }
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, instance: QRInstance) => {
    setAnchorEl(event.currentTarget);
    setMenuInstance(instance);
  };
  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuInstance(null);
  };

  // ── Stats (using normalized status) ──
  const uiStatus = (s?: string): QRUiStatus => normalizeStatus(s);
  const totalInstances = instances.length;
  const activeInstances = instances.filter((i) => uiStatus(i.status) === 'CONNECTED').length;
  const generatingInstances = instances.filter((i) => uiStatus(i.status) === 'GENERATING').length;
  const inactiveInstances = instances.filter((i) => uiStatus(i.status) === 'INACTIVE').length;

  const statusColor = (s: QRUiStatus) =>
    s === 'CONNECTED' ? '#4caf50' : s === 'GENERATING' ? '#ff9800' : '#9e9e9e';
  const statusLabel = (s: QRUiStatus) =>
    s === 'CONNECTED' ? 'Connected' : s === 'GENERATING' ? 'Generating' : 'Disconnected';
  const statusIcon = (s: QRUiStatus) =>
    s === 'CONNECTED' ? (
      <CheckCircleIcon sx={{ fontSize: 20 }} />
    ) : s === 'GENERATING' ? (
      <CircularProgress size={16} />
    ) : (
      <RadioButtonCheckedIcon sx={{ fontSize: 20 }} />
    );

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* Header */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 48, height: 48, bgcolor: '#25D366', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <QrCodeIcon sx={{ fontSize: 28, color: 'white' }} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>WhatsApp QR Connection</Typography>
              <Typography variant="body2" color="text.secondary">Connect WhatsApp accounts by scanning a QR code</Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Button variant="outlined" startIcon={<SyncIcon />} onClick={loadInstances}
              sx={{ textTransform: 'none', borderColor: 'divider', color: 'text.primary', fontWeight: 500 }}>
              Refresh
            </Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenAddDialog(true)}
              sx={{ textTransform: 'none', bgcolor: '#25D366', fontWeight: 600, boxShadow: 'none', '&:hover': { bgcolor: '#1faa52', boxShadow: 'none' } }}>
              Add Device
            </Button>
          </Box>
        </Box>

        {/* Stats */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: 1.5 }}>
          {[
            { label: 'Total Devices', value: totalInstances, color: 'text.primary', bg: 'action.hover' },
            { label: 'Connected', value: activeInstances, color: '#2e7d32', bg: '#e8f5e9' },
            { label: 'Generating', value: generatingInstances, color: '#f57c00', bg: '#fff8e1' },
            { label: 'Disconnected', value: inactiveInstances, color: '#616161', bg: 'action.hover' },
          ].map((s) => (
            <Box key={s.label} sx={{ p: 2.5, bgcolor: s.bg, borderRadius: 2, textAlign: 'center' }}>
              <Typography variant="h3" sx={{ color: s.color, fontSize: '32px', fontWeight: 700, mb: 0.5 }}>{s.value}</Typography>
              <Typography variant="body2" sx={{ color: s.color, fontSize: '13px', fontWeight: 500 }}>{s.label}</Typography>
            </Box>
          ))}
        </Box>
      </Paper>

      {/* Instances */}
      <Paper elevation={0} sx={{ p: 3, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
        {loading ? (
          <PageLoader inline subtitle="Loading devices…" />
        ) : instances.length === 0 ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 10 }}>
            <Box sx={{ width: 80, height: 80, bgcolor: 'action.hover', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 3 }}>
              <QrCodeIcon sx={{ fontSize: 40, color: 'text.secondary' }} />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>No devices connected</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3, textAlign: 'center', maxWidth: 400 }}>
              Add your first WhatsApp device to start managing conversations
            </Typography>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenAddDialog(true)}
              sx={{ textTransform: 'none', bgcolor: '#25D366', fontWeight: 600, px: 3, boxShadow: 'none', '&:hover': { bgcolor: '#1faa52', boxShadow: 'none' } }}>
              Add Device
            </Button>
          </Box>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2.5 }}>
            {instances.map((instance) => {
              const s = uiStatus(instance.status);
              return (
                <Card key={instance.id || instance.uniqueId} variant="outlined"
                  sx={{ display: 'flex', flexDirection: 'column', '&:hover': { borderColor: '#25D366', boxShadow: '0 4px 12px rgba(37,211,102,0.15)' } }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box sx={{ width: 40, height: 40, bgcolor: statusColor(s) + '20', borderRadius: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <PhoneIcon sx={{ fontSize: 22, color: statusColor(s) }} />
                        </Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{instance.title}</Typography>
                      </Box>
                      <IconButton size="small" onClick={(e) => handleMenuOpen(e, instance)}>
                        <MoreVertIcon fontSize="small" />
                      </IconButton>
                    </Box>

                    <Chip icon={statusIcon(s)} label={statusLabel(s)} size="small"
                      sx={{ bgcolor: statusColor(s) + '20', color: statusColor(s), fontWeight: 600, fontSize: '11px', mb: instance.number ? 1.5 : 0, '& .MuiChip-icon': { color: statusColor(s) } }} />

                    {instance.number && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PhoneIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography variant="body2" color="text.secondary">+{instance.number}</Typography>
                      </Box>
                    )}
                  </CardContent>
                  <CardActions sx={{ px: 2, pb: 2 }}>
                    {s !== 'CONNECTED' ? (
                      <Button fullWidth variant="outlined" size="small" startIcon={<QrCodeIcon />} onClick={() => openQrFor(instance)}
                        sx={{ textTransform: 'none', fontWeight: 600, borderColor: '#25D366', color: '#25D366', '&:hover': { bgcolor: '#25D366', color: 'white', borderColor: '#25D366' } }}>
                        Show QR Code
                      </Button>
                    ) : (
                      <Button fullWidth variant="outlined" size="small" disabled startIcon={<CheckCircleIcon />}
                        sx={{ textTransform: 'none', fontWeight: 600 }}>
                        Connected
                      </Button>
                    )}
                  </CardActions>
                </Card>
              );
            })}
          </Box>
        )}
      </Paper>

      {/* Add Device Dialog */}
      <Dialog open={openAddDialog} onClose={() => setOpenAddDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>Add WhatsApp Device</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField fullWidth label="Device Name" placeholder="e.g. My WhatsApp Business"
              value={title} onChange={(e) => setTitle(e.target.value)} sx={{ mb: 2 }} required autoFocus />
            <TextField fullWidth label="Unique ID (optional)" placeholder="Leave empty to auto-generate"
              value={uniqueId} onChange={(e) => setUniqueId(e.target.value)}
              helperText="Identifies this device. Auto-generated if left empty." />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenAddDialog(false)} sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button onClick={handleAddInstance} variant="contained" disabled={creating}
            startIcon={creating ? <CircularProgress size={16} color="inherit" /> : <QrCodeIcon />}
            sx={{ textTransform: 'none', bgcolor: '#25D366', '&:hover': { bgcolor: '#1faa52' } }}>
            {creating ? 'Creating…' : 'Create & Generate QR'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* QR Dialog */}
      <Dialog open={openQRDialog} onClose={closeQrDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>
          Scan QR Code
          <Typography variant="body2" color="text.secondary">{selectedInstance?.title}</Typography>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 4 }}>
            {qrLoading && !qrCode ? (
              <Box sx={{ textAlign: 'center' }}>
                <CircularProgress sx={{ color: '#25D366', mb: 2 }} />
                <Typography variant="body2" color="text.secondary">Generating QR code…</Typography>
                <Typography variant="caption" color="text.disabled" sx={{ mt: 1, display: 'block' }}>
                  This can take a few seconds.
                </Typography>
              </Box>
            ) : qrCode ? (
              <Box sx={{ textAlign: 'center' }}>
                <Box sx={{ p: 2, bgcolor: '#fff', borderRadius: 2, display: 'inline-block', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                  <img src={qrCode} alt="WhatsApp QR Code" style={{ width: 280, height: 280, display: 'block' }} />
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                  Open WhatsApp on your phone and scan this QR code
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                  Tap Menu → Linked Devices → Link a Device
                </Typography>
              </Box>
            ) : (
              <Box sx={{ textAlign: 'center' }}>
                <QrCodeIcon sx={{ fontSize: 60, color: 'text.disabled', mb: 2 }} />
                <Typography variant="body2" color="text.secondary">Waiting for QR code…</Typography>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeQrDialog} sx={{ textTransform: 'none' }}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Context Menu */}
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem
          onClick={() => { if (menuInstance) openQrFor(menuInstance); handleMenuClose(); }}
          disabled={menuInstance ? uiStatus(menuInstance.status) === 'CONNECTED' : false}>
          <QrCodeIcon fontSize="small" sx={{ mr: 1 }} /> Show QR Code
        </MenuItem>
        <MenuItem onClick={() => { if (menuInstance) handleDelete(menuInstance); handleMenuClose(); }} sx={{ color: 'error.main' }}>
          <DeleteIcon fontSize="small" sx={{ mr: 1 }} /> Delete
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default WhatsAppQR;
