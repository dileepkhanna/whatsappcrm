import { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  IconButton,
  Chip,
  TextField,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Checkbox,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  CircularProgress,
} from '@mui/material';
import {
  Search as SearchIcon,
  MoreVert as MoreIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  ArrowBack as BackIcon,
  CheckCircle as CheckIcon,
  Cancel as CancelIcon,
  DeleteSweep as DeleteSweepIcon,
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import { automationAPI } from '../../api/automation.service';
import toast from 'react-hot-toast';

interface Session {
  id: number;
  sender_mobile: string;
  flow_id: string;
  data: any;
  createdAt?: string;
  origin?: string;
}

const FlowSessions = () => {
  const { flowId } = useParams();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [filteredSessions, setFilteredSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selected, setSelected] = useState<number[]>([]);
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [sessionDetailsOpen, setSessionDetailsOpen] = useState(false);

  useEffect(() => {
    if (flowId) {
      loadSessions();
    }
  }, [flowId]);

  useEffect(() => {
    filterSessions();
  }, [searchQuery, sessions]);

  const loadSessions = async () => {
    if (!flowId) return;

    try {
      setLoading(true);
      const response = await automationAPI.getBetaFlowSessions(flowId);
      if (response.data.success) {
        setSessions(response.data.data || []);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const filterSessions = () => {
    let filtered = sessions;

    if (searchQuery) {
      filtered = filtered.filter((session) =>
        session.sender_mobile.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredSessions(filtered);
  };

  const handleSelectAll = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      const newSelected = filteredSessions.map((s) => s.id);
      setSelected(newSelected);
    } else {
      setSelected([]);
    }
  };

  const handleSelect = (id: number) => {
    const selectedIndex = selected.indexOf(id);
    let newSelected: number[] = [];

    if (selectedIndex === -1) {
      newSelected = [...selected, id];
    } else {
      newSelected = selected.filter((selectedId) => selectedId !== id);
    }

    setSelected(newSelected);
  };

  const handleMenuOpen = (
    event: React.MouseEvent<HTMLElement>,
    session: Session
  ) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setSelectedSession(session);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
  };

  const handleEnableChat = async () => {
    if (!selectedSession) return;

    try {
      const response = await automationAPI.resetDisabledChat(selectedSession.id);
      if (response.data.success) {
        toast.success('Bot resumed for this contact');
        loadSessions();
      } else {
        toast.error(response.data.msg || 'Failed to resume auto-reply');
      }
    } catch (error) {
      toast.error('Failed to enable auto-reply');
    }
    handleMenuClose();
  };

  const handleDisableChat = async () => {
    if (!selectedSession) return;

    try {
      const response = await automationAPI.disableChat(selectedSession.id);
      if (response.data.success) {
        toast.success('Bot paused for this contact');
        loadSessions();
      } else {
        toast.error(response.data.msg || 'Failed to pause auto-reply');
      }
    } catch (error) {
      toast.error('Failed to disable auto-reply');
    }
    handleMenuClose();
  };

  const handleResetSession = async () => {
    if (!selectedSession) return;

    try {
      const response = await automationAPI.deleteFlowSession(selectedSession.id);
      if (response.data.success) {
        toast.success('Flow restarted: the next message starts from the beginning');
        loadSessions();
      } else {
        toast.error(response.data.msg || 'Failed to restart flow');
      }
    } catch (error) {
      toast.error('Failed to reset session');
    }
    handleMenuClose();
  };

  const handleDeleteSession = async () => {
    if (!selectedSession) return;

    try {
      const response = await automationAPI.deleteFlowSession(selectedSession.id);
      if (response.data.success) {
        toast.success('Session deleted');
        loadSessions();
      } else {
        toast.error(response.data.msg || 'Failed to delete session');
      }
    } catch (error) {
      toast.error('Failed to delete session');
    }
    setDeleteDialogOpen(false);
    handleMenuClose();
  };

  const handleBulkDelete = async () => {
    if (selected.length === 0) return;

    try {
      const response = await automationAPI.deleteMultipleFlowSessions(selected);
      if (response.data.success) {
        toast.success(`${selected.length} sessions deleted`);
        setSelected([]);
        loadSessions();
      }
    } catch (error) {
      toast.error('Failed to delete sessions');
    }
    setBulkDeleteDialogOpen(false);
  };

  const parseData = (session: Session | null): any => {
    if (!session?.data) return {};
    if (typeof session.data === 'object') return session.data;
    try {
      return JSON.parse(session.data);
    } catch {
      return {};
    }
  };

  const isPaused = (session: Session) => {
    const ts = Number(parseData(session).disableChat?.timestamp || 0);
    return ts > Date.now();
  };

  const getSessionStatus = (session: Session) => {
    const data = parseData(session);
    if (isPaused(session)) return { label: 'Bot paused', color: 'warning' as const };
    if (data.assignedToAi) return { label: 'With AI', color: 'secondary' as const };
    if (data.awaiting) return { label: 'Waiting for reply', color: 'info' as const };
    if (data.node) return { label: 'In progress', color: 'success' as const };
    return { label: 'Idle', color: 'default' as const };
  };

  const getSessionProgress = (session: Session) => {
    const node = parseData(session).node;
    if (!node) return 'Not started';
    return String(node.data?.label || node.type || node.id);
  };

  const pausedUntil = (session: Session) => {
    const ts = Number(parseData(session).disableChat?.timestamp || 0);
    if (ts <= Date.now()) return '';
    // The manual pause is ~1 year; show it as "until resumed".
    return ts - Date.now() > 180 * 24 * 3600 * 1000 ? 'until resumed' : new Date(ts).toLocaleString();
  };

  const fmtDate = (v?: string) => {
    if (!v) return '—';
    const d = new Date(v);
    return isNaN(d.getTime()) ? '—' : d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', minHeight: '100vh' }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <IconButton onClick={() => navigate(-1)} size="small">
            <BackIcon />
          </IconButton>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Flow Sessions
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary">
          Manage active chat sessions for this flow
        </Typography>
      </Box>

      {/* Toolbar */}
      <Paper sx={{ p: 2, mb: 3, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <TextField
            size="small"
            placeholder="Search by phone number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: 'text.secondary', fontSize: 18 }} />
                </InputAdornment>
              ),
            }}
            sx={{
              minWidth: { xs: '100%', sm: 300 },
              '& .MuiOutlinedInput-root': {
                fontSize: '13px',
                bgcolor: 'action.hover',
              },
            }}
          />

          <Box sx={{ display: 'flex', gap: 1 }}>
            {selected.length > 0 && (
              <Button
                size="small"
                variant="outlined"
                color="error"
                startIcon={<DeleteSweepIcon />}
                onClick={() => setBulkDeleteDialogOpen(true)}
                sx={{
                  textTransform: 'none',
                  fontSize: '13px',
                }}
              >
                Delete Selected ({selected.length})
              </Button>
            )}
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={loadSessions}
              sx={{
                textTransform: 'none',
                fontSize: '13px',
                borderColor: 'divider',
                color: 'text.secondary',
              }}
            >
              Refresh
            </Button>
          </Box>
        </Box>
      </Paper>

      {/* Sessions Table */}
      <TableContainer
        component={Paper}
        sx={{ bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}
      >
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: 'action.hover' }}>
              <TableCell padding="checkbox">
                <Checkbox
                  indeterminate={
                    selected.length > 0 && selected.length < filteredSessions.length
                  }
                  checked={
                    filteredSessions.length > 0 &&
                    selected.length === filteredSessions.length
                  }
                  onChange={handleSelectAll}
                />
              </TableCell>
              <TableCell sx={{ fontWeight: 600, fontSize: '13px' }}>
                Phone Number
              </TableCell>
              <TableCell sx={{ fontWeight: 600, fontSize: '13px' }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 600, fontSize: '13px' }}>
                Progress
              </TableCell>
              <TableCell sx={{ fontWeight: 600, fontSize: '13px' }}>
                Started
              </TableCell>
              <TableCell sx={{ fontWeight: 600, fontSize: '13px' }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredSessions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" color="text.secondary">
                    {searchQuery
                      ? 'No sessions match your search'
                      : 'No active sessions yet'}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filteredSessions
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((session) => {
                  const status = getSessionStatus(session);
                  const progress = getSessionProgress(session);
                  const isSelected = selected.indexOf(session.id) !== -1;

                  return (
                    <TableRow
                      key={session.id}
                      hover
                      onClick={() => handleSelect(session.id)}
                      selected={isSelected}
                      sx={{ cursor: 'pointer' }}
                    >
                      <TableCell padding="checkbox">
                        <Checkbox
                          checked={isSelected}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => handleSelect(session.id)}
                        />
                      </TableCell>
                      <TableCell sx={{ fontSize: '13px' }}>
                        {session.sender_mobile}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={status.label}
                          color={status.color}
                          size="small"
                          sx={{ fontSize: '11px', height: 22 }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontSize: '12px', color: 'text.secondary' }}>
                        {progress}
                      </TableCell>
                      <TableCell sx={{ fontSize: '12px', color: 'text.secondary' }}>
                        {fmtDate(session.createdAt)}
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMenuOpen(e, session);
                          }}
                        >
                          <MoreIcon sx={{ fontSize: 18 }} />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })
            )}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={filteredSessions.length}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </TableContainer>

      {/* Context Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
        slotProps={{
          paper: {
            sx: {
              minWidth: 180,
              '& .MuiMenuItem-root': {
                fontSize: '13px',
                py: 1,
              },
            },
          },
        }}
      >
        <MenuItem
          onClick={() => {
            setSessionDetailsOpen(true);
            handleMenuClose();
          }}
        >
          <CheckIcon sx={{ fontSize: 16, mr: 1.5, color: 'text.secondary' }} />
          View Details
        </MenuItem>
        {selectedSession && isPaused(selectedSession) ? (
          <MenuItem onClick={handleEnableChat}>
            <PlayIcon sx={{ fontSize: 16, mr: 1.5, color: '#4caf50' }} />
            Resume bot for this contact
          </MenuItem>
        ) : (
          <MenuItem onClick={handleDisableChat}>
            <PauseIcon sx={{ fontSize: 16, mr: 1.5, color: '#ff9800' }} />
            Pause bot (human takeover)
          </MenuItem>
        )}
        <MenuItem onClick={handleResetSession}>
          <RefreshIcon sx={{ fontSize: 16, mr: 1.5, color: '#2196f3' }} />
          Restart flow from Start
        </MenuItem>
        <MenuItem
          onClick={() => {
            setDeleteDialogOpen(true);
            handleMenuClose();
          }}
          sx={{ color: '#d32f2f' }}
        >
          <DeleteIcon sx={{ fontSize: 16, mr: 1.5 }} />
          Delete Session
        </MenuItem>
      </Menu>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle sx={{ fontSize: '16px', fontWeight: 600 }}>
          Delete Session?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to delete this session? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setDeleteDialogOpen(false)}
            sx={{ textTransform: 'none', color: 'text.secondary', fontSize: '13px' }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeleteSession}
            variant="contained"
            color="error"
            sx={{
              textTransform: 'none',
              fontSize: '13px',
              boxShadow: 'none',
              '&:hover': { boxShadow: 'none' },
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Bulk Delete Dialog */}
      <Dialog
        open={bulkDeleteDialogOpen}
        onClose={() => setBulkDeleteDialogOpen(false)}
      >
        <DialogTitle sx={{ fontSize: '16px', fontWeight: 600 }}>
          Delete {selected.length} Sessions?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to delete {selected.length} selected sessions? This
            action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setBulkDeleteDialogOpen(false)}
            sx={{ textTransform: 'none', color: 'text.secondary', fontSize: '13px' }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleBulkDelete}
            variant="contained"
            color="error"
            sx={{
              textTransform: 'none',
              fontSize: '13px',
              boxShadow: 'none',
              '&:hover': { boxShadow: 'none' },
            }}
          >
            Delete All
          </Button>
        </DialogActions>
      </Dialog>

      {/* Session Details Dialog */}
      <Dialog
        open={sessionDetailsOpen}
        onClose={() => setSessionDetailsOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ fontSize: '16px', fontWeight: 600 }}>
          Session Details
        </DialogTitle>
        <DialogContent>
          {selectedSession && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Phone:</strong> {selectedSession.sender_mobile}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Flow ID:</strong> {selectedSession.flow_id}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Started:</strong> {fmtDate(selectedSession.createdAt)}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Current step:</strong> {getSessionProgress(selectedSession)}
                {parseData(selectedSession).awaiting ? ' (waiting for reply)' : ''}
              </Typography>
              {pausedUntil(selectedSession) && (
                <Typography variant="body2" sx={{ mb: 1, color: '#b45309' }}>
                  <strong>Bot paused</strong> {pausedUntil(selectedSession)}
                </Typography>
              )}
              <Typography variant="body2" sx={{ mb: 1, mt: 2, fontWeight: 600 }}>
                Collected variables
              </Typography>
              <Box sx={{ mb: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1.5, overflow: 'hidden' }}>
                {Object.entries(parseData(selectedSession).variables || {}).length === 0 ? (
                  <Typography variant="body2" sx={{ p: 1.5, color: 'text.secondary' }}>None yet</Typography>
                ) : (
                  Object.entries(parseData(selectedSession).variables || {}).map(([k, v]) => (
                    <Box key={k} sx={{ display: 'flex', gap: 2, px: 1.5, py: 0.75, borderTop: '1px solid', borderColor: 'divider', '&:first-of-type': { borderTop: 'none' }, fontSize: 13 }}>
                      <Box sx={{ minWidth: 140, fontFamily: 'monospace', color: '#0369a1' }}>{`{{${k}}}`}</Box>
                      <Box sx={{ wordBreak: 'break-word' }}>{String(v ?? '')}</Box>
                    </Box>
                  ))
                )}
              </Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>
                Session Data:
              </Typography>
              <Paper
                sx={{
                  p: 2,
                  bgcolor: 'action.hover',
                  fontFamily: 'monospace',
                  fontSize: '11px',
                  maxHeight: 300,
                  overflow: 'auto',
                }}
              >
                <pre>{JSON.stringify(parseData(selectedSession), null, 2)}</pre>
              </Paper>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setSessionDetailsOpen(false)}
            sx={{ textTransform: 'none', color: 'text.secondary', fontSize: '13px' }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default FlowSessions;
