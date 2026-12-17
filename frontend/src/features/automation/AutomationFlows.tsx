import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Paper,
  Typography,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Chip,
} from '@mui/material';
import {
  Add as AddIcon,
  Close as CloseIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  PlayArrow as PlayIcon,
  AccountTree as FlowIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { automationAPI, AutomationFlow } from '../../api/automation.service';
import toast from 'react-hot-toast';

const AutomationFlows = () => {
  const navigate = useNavigate();
  const [flows, setFlows] = useState<AutomationFlow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newFlowName, setNewFlowName] = useState('');
  const [newFlowDescription, setNewFlowDescription] = useState('');
  const [newFlowSource, setNewFlowSource] = useState('Chatbot');

  // Load flows - Using Beta API
  const loadFlows = async () => {
    try {
      setLoading(true);
      const response = await automationAPI.getBetaFlows('all');
      if (response.data.success) {
        setFlows(response.data.data || []);
      }
    } catch (error: any) {
      console.error(error);
      toast('Failed to load flows', { icon: '❌' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFlows();
  }, []);

  // Create new flow - Using Beta API
  const handleCreateFlow = async () => {
    if (!newFlowName.trim()) {
      toast('Flow name is required', { icon: '⚠️' });
      return;
    }

    try {
      const flowId = `flow-${Date.now()}`;
      const response = await automationAPI.insertFlowBeta({
        name: newFlowName,
        flow_id: flowId,
        data: {
          nodes: [{
            id: 'initialNode',
            type: 'initial',
            position: { x: 400, y: 200 },
            data: { label: 'Start', source: newFlowSource }
          }],
          edges: []
        },
        source: newFlowSource === 'WA Chatbot' ? 'wa_chatbot' : 'wa_chatbot'
      });

      if (response.data.success) {
        toast.success('Flow created successfully');
        setDialogOpen(false);
        setNewFlowName('');
        setNewFlowDescription('');
        loadFlows();
        // Navigate to flow builder
        navigate(`/user/automation-flows/${flowId}/builder`);
      }
    } catch (error: any) {
      toast('Failed to create flow', { icon: '❌' });
      console.error(error);
    }
  };

  // Delete flow - Using Beta API
  const handleDeleteFlow = async (id: number) => {
    if (!confirm('Are you sure you want to delete this flow?')) return;

    try {
      const response = await automationAPI.deleteFlowBeta(id);
      if (response.data.success) {
        toast.success('Flow deleted successfully');
        loadFlows();
      }
    } catch (error: any) {
      toast('Failed to delete flow', { icon: '❌' });
      console.error(error);
    }
  };

  // Edit flow
  const handleEditFlow = (flowId: string) => {
    navigate(`/user/automation-flows/${flowId}/builder`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return '#4caf50';
      case 'draft':
        return '#ff9800';
      case 'inactive':
        return '#9e9e9e';
      default:
        return '#9e9e9e';
    }
  };

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', p: { xs: 1.5, sm: 3 } }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, gap: 1, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 1,
              bgcolor: 'background.paper',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}
          >
            <FlowIcon sx={{ color: 'text.primary', fontSize: 24 }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
            Automation Flows
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setDialogOpen(true)}
          sx={{
            textTransform: 'none',
            bgcolor: '#1a1a1a',
            fontWeight: 600,
            px: 3,
            boxShadow: 'none',
            '&:hover': {
              bgcolor: '#000',
              boxShadow: 'none',
            },
          }}
        >
          Create New Flow
        </Button>
      </Box>

      {/* Flows List */}
      <Paper elevation={0} sx={{ borderRadius: 2, overflow: 'hidden' }}>
        {loading ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography sx={{ color: 'text.secondary' }}>Loading flows...</Typography>
          </Box>
        ) : flows.length === 0 ? (
          <Box sx={{ p: 8, textAlign: 'center' }}>
            <FlowIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" sx={{ color: 'text.secondary', mb: 1 }}>
              No automation flows yet
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
              Create your first flow to get started
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setDialogOpen(true)}
              sx={{
                textTransform: 'none',
                bgcolor: '#1a1a1a',
                fontWeight: 600,
                boxShadow: 'none',
                '&:hover': {
                  bgcolor: '#000',
                  boxShadow: 'none',
                },
              }}
            >
              Create Flow
            </Button>
          </Box>
        ) : (
          <List sx={{ p: 0 }}>
            {flows.map((flow, index) => (
              <ListItem
                key={flow.id}
                sx={{
                  borderBottom: index < flows.length - 1 ? '1px solid' : 'none',
                  borderColor: 'divider',
                  py: 2,
                  '&:hover': {
                    bgcolor: 'action.hover',
                  },
                }}
              >
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {flow.name}
                      </Typography>
                      <Chip
                        label={flow.source || 'chatbot'}
                        size="small"
                        sx={{
                          bgcolor: '#e3f2fd',
                          color: '#1976d2',
                          fontWeight: 600,
                          fontSize: '10px',
                          height: 20,
                        }}
                      />
                      {flow.is_active ? (
                        <Chip
                          label="Active"
                          size="small"
                          sx={{
                            bgcolor: '#4caf5020',
                            color: '#4caf50',
                            fontWeight: 600,
                            fontSize: '11px',
                            height: 22,
                          }}
                        />
                      ) : (
                        <Chip
                          label="Inactive"
                          size="small"
                          sx={{
                            bgcolor: '#9e9e9e20',
                            color: '#9e9e9e',
                            fontWeight: 600,
                            fontSize: '11px',
                            height: 22,
                          }}
                        />
                      )}
                    </Box>
                  }
                  secondary={
                    <Box sx={{ mt: 0.5 }}>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        Flow ID: {flow.flow_id}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        Created: {new Date(flow.createdAt || Date.now()).toLocaleDateString()}
                      </Typography>
                    </Box>
                  }
                />
                <ListItemSecondaryAction>
                  <IconButton
                    size="small"
                    onClick={() => handleEditFlow(flow.flow_id)}
                    sx={{ mr: 1 }}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => handleDeleteFlow(flow.id)}
                    sx={{ color: 'error.main' }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        )}
      </Paper>

      {/* Create Flow Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Create New Flow
          </Typography>
          <IconButton size="small" onClick={() => setDialogOpen(false)}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <TextField
            fullWidth
            label="Flow Name"
            value={newFlowName}
            onChange={(e) => setNewFlowName(e.target.value)}
            sx={{ mb: 2 }}
            slotProps={{
              input: {
                sx: { height: 48 }
              }
            }}
          />
          <TextField
            fullWidth
            label="Description (Optional)"
            value={newFlowDescription}
            onChange={(e) => setNewFlowDescription(e.target.value)}
            multiline
            rows={3}
            sx={{ mb: 2 }}
          />
          <FormControl fullWidth>
            <InputLabel>Source</InputLabel>
            <Select
              value={newFlowSource}
              onChange={(e) => setNewFlowSource(e.target.value)}
              label="Source"
              sx={{ height: 48 }}
            >
              <MenuItem value="Chatbot">Chatbot</MenuItem>
              <MenuItem value="WA Chatbot">WA Chatbot</MenuItem>
              <MenuItem value="Template">Template</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button
            onClick={() => setDialogOpen(false)}
            sx={{
              textTransform: 'none',
              color: 'text.secondary',
              fontWeight: 500,
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleCreateFlow}
            sx={{
              textTransform: 'none',
              bgcolor: '#1a1a1a',
              fontWeight: 600,
              boxShadow: 'none',
              '&:hover': {
                bgcolor: '#000',
                boxShadow: 'none',
              },
            }}
          >
            Create Flow
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AutomationFlows;
