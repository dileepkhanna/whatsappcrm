import { useState } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, Alert, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions, List, ListItem,
  ListItemText, IconButton, Chip, Switch, FormControlLabel, Stack, Divider,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon, Delete as DeleteIcon, Whatshot as WarmerIcon,
  CheckCircle as CheckIcon, PhoneAndroid as DeviceIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { warmerAPI } from '../../api/warmer.service';
import toast from 'react-hot-toast';

const WhatsAppWarmer = () => {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [newMessage, setNewMessage] = useState('');

  // Warmer config (device pool + active flag)
  const { data: warmerRes, isLoading, error } = useQuery({
    queryKey: ['myWarmer'],
    queryFn: warmerAPI.getMyWarmer,
  });

  // Script messages
  const { data: scriptRes } = useQuery({
    queryKey: ['warmerScript'],
    queryFn: warmerAPI.getScriptMessages,
  });

  // Connected QR devices
  const { data: devicesRes } = useQuery({
    queryKey: ['warmer-devices'],
    queryFn: warmerAPI.getDevices,
  });

  const warmer = warmerRes?.data?.data || { instances: [], is_active: 0 };
  const pool: string[] = Array.isArray(warmer.instances) ? warmer.instances : [];
  const isActive = warmer.is_active === 1 || warmer.is_active === true;

  const messages: any[] = Array.isArray(scriptRes?.data?.data) ? scriptRes.data.data : [];
  const allDevices: any[] = Array.isArray(devicesRes?.data?.data) ? devicesRes.data.data : [];
  const connectedDevices = allDevices.filter((d) => d.status === 'connected' && d.number);

  const poolCount = pool.length;
  const canRun = poolCount >= 2 && messages.length >= 1;

  const statusMutation = useMutation({
    mutationFn: (active: boolean) => warmerAPI.changeStatus(active),
    onSuccess: () => {
      toast.success('Warmer status updated');
      qc.invalidateQueries({ queryKey: ['myWarmer'] });
    },
    onError: () => toast.error('Failed to update status'),
  });

  const toggleDeviceMutation = useMutation({
    mutationFn: (instance: string) => warmerAPI.toggleDevice(instance),
    onSuccess: (res: any) => {
      toast.success(res?.data?.msg || 'Pool updated');
      qc.invalidateQueries({ queryKey: ['myWarmer'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.msg || 'Failed to update pool'),
  });

  const addMessageMutation = useMutation({
    mutationFn: (message: string) => warmerAPI.addScriptMessage(message),
    onSuccess: () => {
      toast.success('Message added');
      setAddOpen(false);
      setNewMessage('');
      qc.invalidateQueries({ queryKey: ['warmerScript'] });
    },
    onError: () => toast.error('Failed to add message'),
  });

  const deleteMessageMutation = useMutation({
    mutationFn: (id: number) => warmerAPI.deleteScriptMessage(id),
    onSuccess: () => {
      toast.success('Message deleted');
      qc.invalidateQueries({ queryKey: ['warmerScript'] });
    },
    onError: () => toast.error('Failed to delete message'),
  });

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}>
        <CircularProgress />
      </Box>
    );
  }
  if (error) return <Alert severity="error">Failed to load warmer data</Alert>;

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: 'warning.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <WarmerIcon sx={{ color: 'white', fontSize: 28 }} />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" fontWeight={700}>WhatsApp Warmer</Typography>
          <Typography variant="body2" color="text.secondary">
            Keep your connected QR numbers active by having them chat with each other automatically
          </Typography>
        </Box>
      </Box>

      {/* How it works */}
      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        Add <b>2 or more connected QR devices</b> to the pool and a few short script messages.
        When active, your devices will send each other random messages at natural, spaced-out
        intervals to build activity and reduce the risk of new numbers being flagged.
      </Alert>

      {/* Status */}
      <Paper sx={{ p: 3, borderRadius: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h6" fontWeight={700}>Warmer Status</Typography>
            <Typography color="text.secondary">
              {isActive ? 'Active' : 'Paused'} — {poolCount} device(s) in pool, {messages.length} script message(s)
            </Typography>
            {isActive && !canRun && (
              <Typography variant="caption" color="warning.main">
                Needs at least 2 devices and 1 message to actually run.
              </Typography>
            )}
          </Box>
          <FormControlLabel
            control={
              <Switch
                checked={isActive}
                onChange={(e) => statusMutation.mutate(e.target.checked)}
                disabled={statusMutation.isPending}
              />
            }
            label={isActive ? 'On' : 'Off'}
          />
        </Box>
      </Paper>

      {/* Device pool */}
      <Paper sx={{ p: 3, borderRadius: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <DeviceIcon color="action" />
          <Typography variant="h6" fontWeight={700}>Device Pool</Typography>
          <Chip label={`${poolCount} selected`} size="small" color={poolCount >= 2 ? 'success' : 'default'} />
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Select which connected QR devices participate in warming. Click a device to add or remove it.
        </Typography>

        {connectedDevices.length === 0 ? (
          <Alert severity="warning">
            No connected QR devices found. Connect a device in "Add WhatsApp by QR" first.
          </Alert>
        ) : (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
            {connectedDevices.map((d) => {
              const selected = pool.includes(d.uniqueId);
              return (
                <Tooltip key={d.uniqueId} title={selected ? 'Click to remove' : 'Click to add'}>
                  <Chip
                    icon={selected ? <CheckIcon /> : <DeviceIcon />}
                    label={`${d.title || d.number} (${d.number})`}
                    color={selected ? 'success' : 'default'}
                    variant={selected ? 'filled' : 'outlined'}
                    onClick={() => toggleDeviceMutation.mutate(d.uniqueId)}
                    disabled={toggleDeviceMutation.isPending}
                    sx={{ cursor: 'pointer', fontWeight: 600 }}
                  />
                </Tooltip>
              );
            })}
          </Box>
        )}
      </Paper>

      {/* Script messages */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
        <Box sx={{ p: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant="h6" fontWeight={700}>Script Messages</Typography>
            <Typography variant="body2" color="text.secondary">
              Short, natural lines your devices will randomly send to each other
            </Typography>
          </Box>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAddOpen(true)}>
            Add Message
          </Button>
        </Box>
        <Divider />
        {messages.length === 0 ? (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <Typography color="text.secondary">
              No script messages yet. Add a few like "Hey, how are you?" to get started.
            </Typography>
          </Box>
        ) : (
          <List disablePadding>
            {messages.map((msg: any, i: number) => (
              <ListItem
                key={msg.id}
                divider={i < messages.length - 1}
                secondaryAction={
                  <IconButton
                    edge="end"
                    color="error"
                    onClick={() => deleteMessageMutation.mutate(msg.id)}
                    disabled={deleteMessageMutation.isPending}
                  >
                    <DeleteIcon />
                  </IconButton>
                }
              >
                <ListItemText
                  primary={msg.message}
                  secondary={msg.createdAt ? new Date(msg.createdAt).toLocaleString() : ''}
                />
              </ListItem>
            ))}
          </List>
        )}
      </Paper>

      {/* Add message dialog */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Add Script Message</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Message"
            placeholder="e.g. Hey, how's it going?"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => addMessageMutation.mutate(newMessage.trim())}
            disabled={addMessageMutation.isPending || !newMessage.trim()}
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default WhatsAppWarmer;
