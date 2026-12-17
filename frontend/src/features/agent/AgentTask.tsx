/**
 * AgentTask — Owner's page at /user/agent-task
 *
 * Lets the owner:
 *  • View all tasks assigned to their agents (with agent name)
 *  • Assign a new task to a specific agent (Title + Description + pick agent from dropdown)
 *  • Delete a task
 *
 * Backend (all require owner's session JWT via validateUser):
 *  POST /api/user/add_task_for_agent   { title, des, agent_uid }
 *  GET  /api/user/get_my_agent_tasks   → { data: [ { ...task, agent_email }, ... ] }
 *  POST /api/user/del_task_for_agent   { id }
 *  GET  /api/agent/get_my_agents       → agents list (for the dropdown)
 */
import { useState } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Chip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Select, MenuItem, FormControl, InputLabel,
  Avatar, Tooltip, Stack, Alert, Divider,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Task as TaskIcon,
  CheckCircle as CheckIcon,
  HourglassEmpty as PendingIcon,
  Refresh as RefreshIcon,
  Person as PersonIcon,
  Close as CloseIcon,
  Info as InfoIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';

// ─── colours ─────────────────────────────────────────────────────────────────
const GREEN = '#008069';
const GREEN_LIGHT = '#e7f7ee';
const GREEN_GRAD = 'linear-gradient(135deg, #008069 0%, #25d366 100%)';

// ─── API (inline to avoid broken agent.service.ts) ───────────────────────────
const api = {
  getAgents: ()                     => client.get('/api/agent/get_my_agents'),
  getTasks:  ()                     => client.get('/api/user/get_my_agent_tasks'),
  addTask:   (d: any)               => client.post('/api/user/add_task_for_agent', d),
  delTask:   (id: number)           => client.post('/api/user/del_task_for_agent', { id }),
};

interface Agent {
  id: number; uid: string; name: string; email: string;
  mobile: string; is_active: number;
}
interface Task {
  id: number; title: string; description: string;
  status: string; agent_email: string; uid: string; createdAt: string;
}

const STATUS_CHIP: Record<string, { label: string; bg: string; color: string; icon: React.ReactNode }> = {
  PENDING:   { label: 'Pending',   bg: '#fef9c3', color: '#854d0e', icon: <PendingIcon sx={{ fontSize: 13 }} /> },
  COMPLETED: { label: 'Completed', bg: '#dcfce7', color: '#15803d', icon: <CheckIcon  sx={{ fontSize: 13 }} /> },
};

const AgentTask = () => {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [title, setTitle] = useState('');
  const [des, setDes] = useState('');
  const [agentUid, setAgentUid] = useState('');

  // ── Queries ──
  const agentsQuery = useQuery({ queryKey: ['myAgents'],     queryFn: api.getAgents });
  const tasksQuery  = useQuery({ queryKey: ['agentTasks'],   queryFn: api.getTasks  });

  const agents: Agent[] = agentsQuery.data?.data?.data || agentsQuery.data?.data || [];
  const tasks: Task[]   = tasksQuery.data?.data?.data  || tasksQuery.data?.data  || [];

  const pending   = tasks.filter(t => t.status !== 'COMPLETED');
  const completed = tasks.filter(t => t.status === 'COMPLETED');

  // ── Mutations ──
  const addMutation = useMutation({
    mutationFn: api.addTask,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Task assigned!');
        setAddOpen(false);
        setTitle(''); setDes(''); setAgentUid('');
        qc.invalidateQueries({ queryKey: ['agentTasks'] });
      } else {
        toast.error(res.data?.msg || 'Failed to assign task');
      }
    },
    onError: () => toast.error('Something went wrong'),
  });

  const delMutation = useMutation({
    mutationFn: (id: number) => api.delTask(id),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Task deleted');
        qc.invalidateQueries({ queryKey: ['agentTasks'] });
      } else {
        toast.error(res.data?.msg || 'Failed to delete');
      }
    },
    onError: () => toast.error('Something went wrong'),
  });

  const handleAdd = () => {
    if (!title.trim()) { toast.error('Enter a task title'); return; }
    if (!des.trim())   { toast.error('Enter a description'); return; }
    if (!agentUid)     { toast.error('Select an agent'); return; }
    addMutation.mutate({ title: title.trim(), des: des.trim(), agent_uid: agentUid });
  };

  const getAgentName = (uid: string) =>
    agents.find(a => a.uid === uid)?.name || uid;

  const TaskRow = ({ task }: { task: Task }) => {
    const chip = STATUS_CHIP[task.status] || STATUS_CHIP.PENDING;
    return (
      <TableRow
        sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
        onClick={() => setDetailTask(task)}
      >
        <TableCell>
          <Typography fontWeight={600} fontSize={13.5} color="text.primary">{task.title}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {task.description}
          </Typography>
        </TableCell>
        <TableCell>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Avatar sx={{ width: 24, height: 24, background: GREEN_GRAD, fontSize: 11, fontWeight: 700 }}>
              {task.agent_email?.charAt(0)?.toUpperCase() || '?'}
            </Avatar>
            <Typography fontSize={13} color="text.primary">{task.agent_email}</Typography>
          </Box>
        </TableCell>
        <TableCell>
          <Chip
            icon={chip.icon as any}
            label={chip.label}
            size="small"
            sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: chip.bg, color: chip.color }}
          />
        </TableCell>
        <TableCell sx={{ fontSize: 12, color: 'text.secondary' }}>
          {new Date(task.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </TableCell>
        <TableCell>
          <Tooltip title="Delete task">
            <IconButton
              size="small"
              onClick={(e) => { e.stopPropagation(); delMutation.mutate(task.id); }}
              disabled={delMutation.isPending}
              sx={{ color: 'text.secondary', '&:hover': { color: '#ef4444', bgcolor: '#fee2e2' } }}
            >
              <DeleteIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </TableCell>
      </TableRow>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ maxWidth: 900, mx: 'auto' }}>

      {/* ── PAGE HEADER ── */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3, overflow: 'hidden' }}>
        <Box sx={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 2, px: 3, py: 2.5, background: GREEN_GRAD, flexWrap: 'wrap',
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 52, height: 52, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <TaskIcon sx={{ fontSize: 28, color: '#fff' }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '1.2rem', color: '#fff' }}>Agent Tasks</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>
                Assign and track tasks for your agents
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Refresh">
              <IconButton size="small" onClick={() => qc.invalidateQueries({ queryKey: ['agentTasks'] })}
                sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.18)', '&:hover': { bgcolor: 'rgba(255,255,255,0.32)' } }}>
                {tasksQuery.isFetching ? <CircularProgress size={16} sx={{ color: '#fff' }} /> : <RefreshIcon sx={{ fontSize: 18 }} />}
              </IconButton>
            </Tooltip>
            <Button
              variant="contained" size="small" startIcon={<AddIcon />}
              onClick={() => setAddOpen(true)}
              disabled={agents.length === 0}
              sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 700, borderRadius: 2, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' }, '&:disabled': { opacity: 0.5, color: '#fff' } }}
            >
              Assign Task
            </Button>
          </Box>
        </Box>

        {/* Stats strip */}
        <Box sx={{ px: 3, py: 1.75, bgcolor: GREEN_LIGHT, borderTop: '1px solid #c8e6c9', display: 'flex', alignItems: 'center', gap: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <PendingIcon sx={{ fontSize: 16, color: '#f59e0b' }} />
            <Typography variant="body2" fontWeight={700} sx={{ color: 'text.primary' }}>
              {pending.length} Pending
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <CheckIcon sx={{ fontSize: 16, color: GREEN }} />
            <Typography variant="body2" fontWeight={700} sx={{ color: 'text.primary' }}>
              {completed.length} Completed
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <PersonIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
            <Typography variant="body2" sx={{ color: 'text.primary' }}>
              {agents.length} Agent{agents.length !== 1 ? 's' : ''}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* ── No agents warning ── */}
      {!agentsQuery.isLoading && agents.length === 0 && (
        <Alert severity="warning" icon={<PersonIcon />} sx={{ mb: 3, borderRadius: 2 }}
          action={
            <Button size="small" href="/user/agent-login"
              sx={{ textTransform: 'none', fontWeight: 600, color: '#92400e' }}>
              Add Agent →
            </Button>
          }
        >
          No agents found. Add agents first before assigning tasks.
        </Alert>
      )}

      {/* ── Tasks table ── */}
      {tasksQuery.isLoading ? (
        <PageLoader inline subtitle="Loading tasks…" />
      ) : tasks.length === 0 ? (
        <Paper variant="outlined" sx={{ borderRadius: 3, borderStyle: 'dashed', borderColor: '#c8e6c9', p: 5, textAlign: 'center', bgcolor: 'background.paper' }}>
          <Box sx={{ width: 72, height: 72, borderRadius: '18px', mx: 'auto', mb: 2, background: GREEN_GRAD, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TaskIcon sx={{ color: '#fff', fontSize: 36 }} />
          </Box>
          <Typography variant="h6" fontWeight={700} gutterBottom color="text.primary">No tasks yet</Typography>
          <Typography color="text.secondary" mb={3} sx={{ maxWidth: 360, mx: 'auto', fontSize: 14 }}>
            Assign tasks to your agents so they can see them in their panel and mark them as done.
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Button variant="contained" size="large" startIcon={<AddIcon />}
              onClick={() => setAddOpen(true)} disabled={agents.length === 0}
              sx={{ background: GREEN_GRAD, textTransform: 'none', fontWeight: 700, px: 4, py: 1.25, borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,128,105,0.3)', '&:hover': { background: GREEN_GRAD, opacity: 0.9 } }}>
              Assign First Task
            </Button>
          </Box>
        </Paper>
      ) : (
        <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                {['Task', 'Assigned To', 'Status', 'Date', ''].map((h) => (
                  <TableCell key={h} sx={{ fontWeight: 700, fontSize: 12, color: 'text.primary', py: 1.5 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {tasks.map((task) => <TaskRow key={task.id} task={task} />)}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* ══ ASSIGN TASK DIALOG ══ */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2.25, background: GREEN_GRAD }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 40, height: 40, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TaskIcon sx={{ color: '#fff', fontSize: 22 }} />
              </Box>
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Assign Task</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Create and assign a task to an agent</Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => setAddOpen(false)} sx={{ color: '#fff', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' } }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ px: 3, py: 3 }}>
          <Stack spacing={2.5}>
            {/* Select Agent */}
            <FormControl fullWidth size="small">
              <InputLabel>Assign To *</InputLabel>
              <Select
                value={agentUid}
                label="Assign To *"
                onChange={(e) => setAgentUid(e.target.value)}
              >
                {agents.map((a) => (
                  <MenuItem key={a.uid} value={a.uid}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                      <Avatar sx={{ width: 26, height: 26, background: GREEN_GRAD, fontSize: 12, fontWeight: 700 }}>
                        {a.name?.charAt(0).toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography fontSize={13.5} fontWeight={600}>{a.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{a.email}</Typography>
                      </Box>
                      {!a.is_active && (
                        <Chip label="Inactive" size="small" sx={{ height: 18, fontSize: 10, bgcolor: 'action.hover', color: 'text.secondary', ml: 0.5 }} />
                      )}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Title */}
            <TextField
              label="Task Title *"
              size="small"
              fullWidth
              placeholder="e.g. Review customer complaint #1234"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
            />

            {/* Description */}
            <TextField
              label="Description *"
              size="small"
              fullWidth
              multiline
              rows={4}
              placeholder="Describe what the agent needs to do in detail…"
              value={des}
              onChange={(e) => setDes(e.target.value)}
              sx={{ '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: GREEN } }}
            />

            <Alert severity="info" icon={<InfoIcon sx={{ fontSize: 16 }} />} sx={{ borderRadius: 2, fontSize: 12.5 }}>
              The agent will see this task in their panel under <strong>My Tasks</strong> and can mark it as complete with a comment.
            </Alert>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5, borderTop: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button onClick={() => setAddOpen(false)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Cancel</Button>
          <Button
            variant="contained"
            disabled={addMutation.isPending || !title || !des || !agentUid}
            onClick={handleAdd}
            sx={{ textTransform: 'none', fontWeight: 700, background: GREEN_GRAD, boxShadow: 'none', borderRadius: 2, px: 3, '&:hover': { background: GREEN_GRAD, opacity: 0.9 }, '&:disabled': { opacity: 0.5 } }}
          >
            {addMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Assign Task'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ══ TASK DETAIL DIALOG ══ */}
      <Dialog open={!!detailTask} onClose={() => setDetailTask(null)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2.25, background: GREEN_GRAD }}>
            <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Task Details</Typography>
            <IconButton size="small" onClick={() => setDetailTask(null)} sx={{ color: '#fff', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' } }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        {detailTask && (
          <DialogContent sx={{ px: 3, py: 3 }}>
            <Stack spacing={2}>
              <Box>
                <Typography variant="caption" color="text.disabled" fontWeight={600} sx={{ textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.5px' }}>Title</Typography>
                <Typography fontWeight={700} fontSize={15} color="text.primary">{detailTask.title}</Typography>
              </Box>
              <Divider />
              <Box>
                <Typography variant="caption" color="text.disabled" fontWeight={600} sx={{ textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.5px' }}>Description</Typography>
                <Typography fontSize={14} color="text.primary" sx={{ mt: 0.5, lineHeight: 1.7 }}>{detailTask.description || '—'}</Typography>
              </Box>
              <Divider />
              <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                <Box>
                  <Typography variant="caption" color="text.disabled" fontWeight={600} sx={{ textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.5px' }}>Status</Typography>
                  <Box sx={{ mt: 0.5 }}>
                    {(() => {
                      const chip = STATUS_CHIP[detailTask.status] || STATUS_CHIP.PENDING;
                      return (
                        <Chip icon={chip.icon as any} label={chip.label} size="small"
                          sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: chip.bg, color: chip.color }} />
                      );
                    })()}
                  </Box>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.disabled" fontWeight={600} sx={{ textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.5px' }}>Assigned To</Typography>
                  <Typography fontSize={13.5} color="text.primary" sx={{ mt: 0.5 }}>{detailTask.agent_email}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.disabled" fontWeight={600} sx={{ textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.5px' }}>Created</Typography>
                  <Typography fontSize={13.5} color="text.primary" sx={{ mt: 0.5 }}>
                    {new Date(detailTask.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </Typography>
                </Box>
              </Box>
            </Stack>
          </DialogContent>
        )}
        <DialogActions sx={{ px: 3, pb: 2, borderTop: '1px solid', borderColor: 'divider', gap: 1 }}>
          <Button
            variant="outlined" color="error"
            startIcon={<DeleteIcon sx={{ fontSize: 16 }} />}
            disabled={delMutation.isPending}
            onClick={() => { detailTask && delMutation.mutate(detailTask.id); setDetailTask(null); }}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
          >
            Delete Task
          </Button>
          <Button onClick={() => setDetailTask(null)} sx={{ textTransform: 'none', color: 'text.secondary' }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AgentTask;
