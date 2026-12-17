import { useState } from 'react';
import {
  Box, Paper, Typography, Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Chip, Tooltip,
} from '@mui/material';
import {
  Add as AddIcon, Delete as DeleteIcon, Phone as PhoneIcon, Edit as EditIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';
import { callFlowAPI } from '../../api/callFlow.service';
import CallFlowBuilder from './CallFlowBuilder';

const CreateCallFlow = () => {
  const qc = useQueryClient();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<{
    flow_id: string; name: string; data: any;
  } | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ['waCallFlows'], queryFn: callFlowAPI.getFlows });
  const flows: any[] = data?.data?.data || data?.data || [];

  const delMutation = useMutation({
    mutationFn: callFlowAPI.delFlow,
    onSuccess: () => { toast.success('Deleted'); qc.invalidateQueries({ queryKey: ['waCallFlows'] }); },
    onError: () => toast.error('Failed to delete'),
  });

  const openCreate = () => { setEditing(null); setEditorOpen(true); };
  const openEdit = (f: any) => {
    setEditing({ flow_id: f.flow_id, name: f.name, data: f.data || {} });
    setEditorOpen(true);
  };

  const stepCount = (f: any) =>
    Array.isArray(f.data?.steps) ? f.data.steps.length : (f.data?.nodes?.length ?? 0);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ width: 42, height: 42, borderRadius: 2, bgcolor: '#fce7f3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <PhoneIcon sx={{ color: '#ec4899', fontSize: 24 }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight={700}>Create Call Flow</Typography>
            <Typography variant="body2" color="text.secondary">Design AI-powered WhatsApp voice call flows</Typography>
          </Box>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}
          sx={{ bgcolor: '#ec4899', '&:hover': { bgcolor: '#db2777' }, textTransform: 'none', fontWeight: 600 }}>
          New Flow
        </Button>
      </Box>

      {/* Info */}
      <Paper variant="outlined" sx={{ p: 2.5, mb: 3, borderRadius: 3, bgcolor: '#fdf2f8', borderColor: '#f9a8d4' }}>
        <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#9d174d', mb: 0.5 }}>About WA AI Calling</Typography>
        <Typography variant="body2" color="text.secondary">
          Build automated voice call flows powered by AI voice (Google Gemini — free — or ElevenLabs). A flow is an ordered set of steps —
          greeting, spoken messages, questions that listen for a reply, and a hang-up. After creating a flow,
          activate it from <strong>Setup WA Calls</strong> so it answers inbound WhatsApp calls.
        </Typography>
      </Paper>

      {isLoading ? (
        <PageLoader inline subtitle="Loading flows…" />
      ) : flows.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 6, textAlign: 'center', borderRadius: 3, borderStyle: 'dashed' }}>
          <PhoneIcon sx={{ fontSize: 56, color: '#fbcfe8', mb: 2 }} />
          <Typography variant="h6" fontWeight={600} gutterBottom>No call flows yet</Typography>
          <Typography color="text.secondary" mb={3}>Create your first AI call flow to handle inbound WA calls</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}
            sx={{ bgcolor: '#ec4899', '&:hover': { bgcolor: '#db2777' }, textTransform: 'none' }}>
            Create Flow
          </Button>
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                {['Flow Name', 'Flow ID', 'Steps', 'Voice', 'Created', 'Actions'].map(h => (
                  <TableCell key={h} sx={{ fontWeight: 600, fontSize: 13 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {flows.map((f: any) => (
                <TableRow key={f.id} hover>
                  <TableCell><Typography fontWeight={600}>{f.name}</Typography></TableCell>
                  <TableCell>
                    <Chip label={(f.flow_id || '').slice(0, 12) + '…'} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell sx={{ fontSize: 13 }}>{stepCount(f)} steps</TableCell>
                  <TableCell sx={{ fontSize: 13, color: 'text.secondary' }}>
                    {f.data?.voice?.voiceName || '—'}
                  </TableCell>
                  <TableCell sx={{ fontSize: 13, color: 'text.secondary' }}>
                    {f.createdAt ? new Date(f.createdAt).toLocaleDateString() : '—'}
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEdit(f)} sx={{ color: '#6366f1' }}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" onClick={() => delMutation.mutate(f.id)} sx={{ color: '#ef5350' }}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <CallFlowBuilder
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        onSaved={() => qc.invalidateQueries({ queryKey: ['waCallFlows'] })}
        initial={editing}
      />
    </Box>
  );
};

export default CreateCallFlow;
