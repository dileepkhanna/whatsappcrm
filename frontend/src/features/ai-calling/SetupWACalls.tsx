import { useState } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Chip, Switch, FormControl, InputLabel, Select, MenuItem,
  TextField, Divider, Alert,
} from '@mui/material';
import {
  Add as AddIcon, Delete as DeleteIcon, Phone as PhoneIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';

const setupAPI = {
  getBots: () => client.get('/api/wa_call/get_call_bot'),
  getFlows: () => client.get('/api/wa_call/get_flows'),
  addBot: (d: { title: string; flowId: string }) => client.post('/api/wa_call/add_in_bot', d),
  toggleBot: (id: number, active: number) =>
    client.post('/api/wa_call/change_wa_call_bot_status', { id, active }),
  delBot: (id: number) => client.post('/api/wa_call/del_call_bot', { id }),
};

const SetupWACalls = () => {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', flowId: '' });

  const { data: botData, isLoading } = useQuery({ queryKey: ['waCallBots'], queryFn: setupAPI.getBots });
  const { data: flowData } = useQuery({ queryKey: ['waCallFlows'], queryFn: setupAPI.getFlows });

  const bots: any[] = botData?.data?.data || botData?.data || [];
  const flows: any[] = flowData?.data?.data || flowData?.data || [];

  const addMutation = useMutation({
    mutationFn: setupAPI.addBot,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Call bot configured');
        qc.invalidateQueries({ queryKey: ['waCallBots'] });
        setOpen(false);
        setForm({ title: '', flowId: '' });
      } else toast.error(res.data?.msg || 'Failed');
    },
    onError: () => toast.error('Something went wrong'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: number; active: number }) => setupAPI.toggleBot(id, active),
    onSuccess: (res) => {
      if (res.data?.success) qc.invalidateQueries({ queryKey: ['waCallBots'] });
      else toast.error(res.data?.msg || 'Failed');
    },
  });

  const delMutation = useMutation({
    mutationFn: setupAPI.delBot,
    onSuccess: () => { toast.success('Bot removed'); qc.invalidateQueries({ queryKey: ['waCallBots'] }); },
  });

  const activeBot = bots.find(b => b.active);

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ width: 42, height: 42, borderRadius: 2, bgcolor: '#fce7f3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <SettingsIcon sx={{ color: '#ec4899', fontSize: 24 }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight={700}>Setup WA Calls</Typography>
            <Typography variant="body2" color="text.secondary">Configure which flow handles inbound WhatsApp calls</Typography>
          </Box>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}
          disabled={!!activeBot}
          sx={{ bgcolor: '#ec4899', '&:hover': { bgcolor: '#db2777' }, textTransform: 'none', fontWeight: 600 }}>
          Add Bot
        </Button>
      </Box>

      {/* Status banner */}
      {activeBot ? (
        <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }}>
          <strong>Active bot: {activeBot.title}</strong> — Your call bot is running and will handle inbound WA calls.
        </Alert>
      ) : (
        <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
          No active call bot. Add a bot below to start handling inbound WA calls automatically.
        </Alert>
      )}

      {/* How it works */}
      <Paper variant="outlined" sx={{ p: 2.5, mb: 3, borderRadius: 3, bgcolor: '#fdf2f8', borderColor: '#f9a8d4' }}>
        <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#9d174d', mb: 1 }}>Setup guide</Typography>
        <Box component="ol" sx={{ m: 0, pl: 2.5 }}>
          {[
            'Create a call flow in "Create Call Flow" page',
            'Click "Add Bot" and select the flow to use',
            'Only one bot can be active at a time',
            'Toggle the bot ON to start handling calls',
          ].map((s, i) => (
            <Box component="li" key={i}>
              <Typography variant="body2" color="text.secondary">{s}</Typography>
            </Box>
          ))}
        </Box>
      </Paper>

      {isLoading ? (
        <PageLoader inline subtitle="Loading bots…" />
      ) : bots.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 6, textAlign: 'center', borderRadius: 3, borderStyle: 'dashed' }}>
          <PhoneIcon sx={{ fontSize: 56, color: '#fbcfe8', mb: 2 }} />
          <Typography variant="h6" fontWeight={600} gutterBottom>No call bot configured</Typography>
          <Typography color="text.secondary" mb={3}>
            Add a bot to start routing inbound WA calls through your AI flow
          </Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}
            sx={{ bgcolor: '#ec4899', '&:hover': { bgcolor: '#db2777' }, textTransform: 'none' }}>
            Add Bot
          </Button>
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                {['Bot Name', 'Flow ID', 'Status', 'Active', 'Actions'].map(h => (
                  <TableCell key={h} sx={{ fontWeight: 600, fontSize: 13 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {bots.map((b: any) => (
                <TableRow key={b.id} hover>
                  <TableCell><Typography fontWeight={600}>{b.title}</Typography></TableCell>
                  <TableCell>
                    <Chip label={b.flow_id?.slice(0, 14) + '…'} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={b.active ? 'Running' : 'Stopped'}
                      size="small"
                      color={b.active ? 'success' : 'default'}
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      size="small"
                      checked={!!b.active}
                      onChange={e => toggleMutation.mutate({ id: b.id, active: e.target.checked ? 1 : 0 })}
                    />
                  </TableCell>
                  <TableCell>
                    <IconButton size="small" onClick={() => delMutation.mutate(b.id)} sx={{ color: '#ef5350' }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Add Bot dialog */}
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Add Call Bot</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '16px !important' }}>
          <TextField
            label="Bot Name" value={form.title}
            onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            fullWidth size="small" placeholder="e.g. Inbound Support Bot"
          />
          <FormControl fullWidth size="small">
            <InputLabel>Select Call Flow</InputLabel>
            <Select
              value={form.flowId} label="Select Call Flow"
              onChange={e => setForm(p => ({ ...p, flowId: e.target.value }))}>
              {flows.length === 0
                ? <MenuItem disabled>No flows found — create one first</MenuItem>
                : flows.map((f: any) => <MenuItem key={f.flow_id} value={f.flow_id}>{f.name}</MenuItem>)
              }
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={() => setOpen(false)} variant="outlined" sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button
            onClick={() => addMutation.mutate(form)}
            variant="contained"
            disabled={addMutation.isPending || !form.title || !form.flowId}
            sx={{ bgcolor: '#ec4899', '&:hover': { bgcolor: '#db2777' }, textTransform: 'none', fontWeight: 600 }}>
            {addMutation.isPending ? <CircularProgress size={18} color="inherit" /> : 'Add Bot'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SetupWACalls;
