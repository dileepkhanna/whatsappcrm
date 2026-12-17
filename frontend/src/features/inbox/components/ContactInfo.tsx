import { useState, useEffect } from 'react';
import {
  Box, Typography, Avatar, IconButton, Divider, List, ListItem, ListItemText,
  TextField, Button, Chip, Accordion, AccordionSummary, AccordionDetails,
  Dialog, DialogTitle, DialogContent, DialogActions, Select, MenuItem,
  FormControl, InputLabel, LinearProgress, Alert, Tooltip, CircularProgress, useTheme,
} from '@mui/material';
import {
  Close as CloseIcon, Label as LabelIcon, Note as NoteIcon, Delete as DeleteIcon,
  ExpandMore as ExpandMoreIcon, Person as PersonIcon, AttachFile as AttachIcon,
  History as HistoryIcon, Timer as TimerIcon, Star as StarIcon, Download as DownloadIcon,
  Save as SaveIcon, SupervisorAccount as AgentIcon, CheckCircle as CheckIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inboxAPI } from '../../../api/inbox.service';
import { client } from '../../../api/client';
import toast from 'react-hot-toast';

const AVATAR_COLORS = ['#00a884','#25d366','#128c7e','#0084ff','#e91e63','#9c27b0','#ff9800'];
const avatarBg = (name?: string) => AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];

const LABELS = [
  { value: '', label: '— None —' },
  { value: 'important', label: '🔴 Important' },
  { value: 'follow-up', label: '🟡 Follow Up' },
  { value: 'pending', label: '🔵 Pending' },
  { value: 'closed', label: '✅ Closed' },
];

interface ContactInfoProps { chatId: string; onClose: () => void; }

const ContactInfo = ({ chatId, onClose }: ContactInfoProps) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(0);
  const [editingNote, setEditingNote] = useState(false);
  const [label, setLabel] = useState('');
  const [delChatOpen, setDelChatOpen] = useState(false);
  const [delNoteOpen, setDelNoteOpen] = useState(false);
  const [respHrs, setRespHrs] = useState(0);
  const [respMin, setRespMin] = useState(0);
  // Agent assignment
  const [selectedAgentUid, setSelectedAgentUid] = useState('');
  const qc = useQueryClient();

  // Data
  const { data: chatsData } = useQuery({ queryKey: ['chats'], queryFn: inboxAPI.getChats });
  const { data: msgData, isLoading } = useQuery({
    queryKey: ['messages', chatId], queryFn: () => inboxAPI.getMessages(chatId), enabled: !!chatId,
  });
  const { data: filesData } = useQuery({
    queryKey: ['shared-files', chatId], queryFn: () => inboxAPI.getSharedFiles(chatId), enabled: !!chatId,
  });

  const chatList: any[] = chatsData?.data?.data || [];
  const chat = chatList.find(c => c.chat_id === chatId) || msgData?.data?.data?.chat || msgData?.data?.chat;
  const files: any[] = filesData?.data?.data || [];

  // Agents for this owner
  const agentsQuery = useQuery({
    queryKey: ['myAgents'],
    queryFn: () => client.get('/api/agent/get_my_agents'),
  });
  const agents: any[] = agentsQuery.data?.data?.data || agentsQuery.data?.data || [];

  // Currently assigned agent for this chat
  const assignedAgentQuery = useQuery({
    queryKey: ['assignedAgent', chatId],
    queryFn: () => client.post('/api/agent/get_assigned_chat_agent', { chatId }),
    enabled: !!chatId,
  });
  const assignedAgent: any = assignedAgentQuery.data?.data?.data || null;

  // Sync agent select with currently assigned agent
  useEffect(() => {
    setSelectedAgentUid(assignedAgent?.uid || '');
  }, [assignedAgent?.uid, chatId]);

  // Assign agent mutation
  const assignMutation = useMutation({
    mutationFn: (agentUid: string) => {
      const agent = agents.find(a => a.uid === agentUid);
      return client.post('/api/agent/update_agent_in_chat', {
        chatId,
        assignAgent: agentUid ? { uid: agent?.uid, email: agent?.email } : null,
        agentUid: agentUid || null,
      });
    },
    onSuccess: (res) => {
      if (res.data?.success) {
        const agent = agents.find(a => a.uid === selectedAgentUid);
        toast.success(selectedAgentUid ? `Assigned to ${agent?.name || 'agent'}` : 'Agent unassigned');
        qc.invalidateQueries({ queryKey: ['assignedAgent', chatId] });
        qc.invalidateQueries({ queryKey: ['chats'] });
      } else {
        toast.error(res.data?.msg || 'Failed to update assignment');
      }
    },
    onError: () => toast.error('Failed to update agent assignment'),
  });

  // Sync state from chat
  useEffect(() => {
    if (chat) {
      setNote(chat.chat_note || '');
      setRating(Number(chat.chat_rating) || 0);
      setLabel(chat.chat_label || '');
      setEditingNote(false);
    }
  }, [chat?.chat_note, chat?.chat_rating, chat?.chat_label, chatId]);

  // 24h response window
  useEffect(() => {
    const lastTime = chat?.last_message_time || chat?.updatedAt;
    if (!lastTime) return;
    const update = () => {
      const elapsed = Date.now() - new Date(lastTime).getTime();
      const rem = Math.max(0, 24 * 3600_000 - elapsed);
      setRespHrs(Math.floor(rem / 3600_000));
      setRespMin(Math.floor((rem % 3600_000) / 60_000));
    };
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [chat?.last_message_time, chat?.updatedAt, chatId]);

  const windowPct = Math.min(100, ((respHrs * 60 + respMin) / (24 * 60)) * 100);
  const windowColor: 'success' | 'warning' | 'error' = windowPct > 50 ? 'success' : windowPct > 20 ? 'warning' : 'error';

  // Mutations
  const saveNote = useMutation({
    mutationFn: () => inboxAPI.saveNote(chatId, note, rating),
    onSuccess: () => {
      toast.success('Note saved');
      setEditingNote(false);
      qc.invalidateQueries({ queryKey: ['chats'] });
      qc.invalidateQueries({ queryKey: ['messages', chatId] });
    },
    onError: () => toast.error('Failed to save note'),
  });

  const delNote = useMutation({
    mutationFn: () => inboxAPI.deleteNote(chatId),
    onSuccess: () => {
      toast.success('Note deleted');
      setNote(''); setRating(0); setEditingNote(false);
      setDelNoteOpen(false);
      qc.invalidateQueries({ queryKey: ['chats'] });
      qc.invalidateQueries({ queryKey: ['messages', chatId] });
    },
    onError: () => toast.error('Failed to delete note'),
  });

  const updateLabel = useMutation({
    mutationFn: (v: string) => inboxAPI.updateLabel(chatId, v),
    onSuccess: () => {
      toast.success('Label updated');
      qc.invalidateQueries({ queryKey: ['chats'] });
    },
    onError: () => toast.error('Failed to update label'),
  });

  const delChat = useMutation({
    mutationFn: () => inboxAPI.deleteChat(chatId),
    onSuccess: () => {
      toast.success('Conversation deleted');
      setDelChatOpen(false);
      qc.invalidateQueries({ queryKey: ['chats'] });
      onClose();
    },
    onError: () => toast.error('Failed to delete conversation'),
  });

  const handleLabelChange = (v: string) => { setLabel(v); updateLabel.mutate(v); };

  const getFileIcon = (type: string) => ({ image: '🖼️', video: '🎥', audio: '🎵', document: '📄', sticker: '🎨' }[type] || '📎');

  if (isLoading && !chat) {
    return (
      <Box sx={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <CircularProgress sx={{ color: '#00a884' }} />
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.paper' }}>
      {/* Header */}
      <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderBottomColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: isDark ? '#202c33' : '#f0f2f5' }}>
        <Typography fontWeight={700} sx={{ fontSize: '15px' }}>Contact Info</Typography>
        <Tooltip title="Close"><IconButton size="small" onClick={onClose} sx={{ color: 'text.secondary' }}><CloseIcon fontSize="small" /></IconButton></Tooltip>
      </Box>

      {/* Scrollable body */}
      <Box sx={{ flex: 1, overflowY: 'auto', '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: '#ccc', borderRadius: 2 } }}>
        {/* Avatar + name */}
        <Box sx={{ textAlign: 'center', py: 3, px: 2 }}>
          <Avatar src={chat?.profile_pic || chat?.profile} sx={{ width: 72, height: 72, mx: 'auto', mb: 1.5, bgcolor: avatarBg(chat?.contact_name || chat?.sender_name), fontSize: 28, fontWeight: 700 }}>
            {(chat?.contact_name || chat?.sender_name || chat?.contact_phone || chat?.sender_mobile || '?').charAt(0).toUpperCase()}
          </Avatar>
          <Typography variant="h6" fontWeight={700} sx={{ fontSize: '17px', mb: 0.25 }}>
            {chat?.contact_name || chat?.sender_name || 'Unknown'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>{chat?.contact_phone || chat?.sender_mobile}</Typography>
          <Chip label={chat?.origin === 'webchat' ? 'WEBSITE' : chat?.origin?.toUpperCase() || 'WhatsApp'} size="small" sx={{ bgcolor: '#e0f2f1', color: '#00796b', fontWeight: 700, fontSize: 11 }} />
        </Box>

        <Divider />

        {/* ── 24-hour window ── */}
        <Accordion defaultExpanded disableGutters elevation={0} sx={{ '&::before': { display: 'none' }, borderBottom: '1px solid', borderBottomColor: 'divider' }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2, minHeight: 48 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TimerIcon fontSize="small" color={windowColor} />
              <Typography variant="subtitle2" fontWeight={700} sx={{ fontSize: '12.5px', textTransform: 'uppercase', letterSpacing: 0.5 }}>Response Window</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 2, pt: 0, pb: 2 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Time remaining to reply without a template
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
              <Typography variant="h4" fontWeight={700} color={`${windowColor}.main`}>
                {String(respHrs).padStart(2, '0')}
              </Typography>
              <Typography fontWeight={700} color="text.secondary">:</Typography>
              <Typography variant="h4" fontWeight={700} color={`${windowColor}.main`}>
                {String(respMin).padStart(2, '0')}
              </Typography>
              <Typography variant="caption" color="text.secondary">hrs : min</Typography>
            </Box>
            <LinearProgress variant="determinate" value={windowPct} color={windowColor} sx={{ height: 6, borderRadius: 3 }} />
            {windowPct < 20 && <Alert severity="warning" sx={{ mt: 1, fontSize: 12 }}>Window closing soon — reply now!</Alert>}
          </AccordionDetails>
        </Accordion>

        {/* ── Contact details ── */}
        <Accordion defaultExpanded disableGutters elevation={0} sx={{ '&::before': { display: 'none' }, borderBottom: '1px solid', borderBottomColor: 'divider' }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2, minHeight: 48 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <PersonIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              <Typography variant="subtitle2" fontWeight={700} sx={{ fontSize: '12.5px', textTransform: 'uppercase', letterSpacing: 0.5 }}>Contact Info</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 2, pt: 0, pb: 1.5 }}>
            <List dense disablePadding>
              <ListItem disablePadding sx={{ py: 0.5 }}>
                <ListItemText primary={<Typography variant="caption" color="text.secondary">Name</Typography>} secondary={<Typography variant="body2" fontWeight={500}>{chat?.contact_name || chat?.sender_name || '—'}</Typography>} />
              </ListItem>
              <ListItem disablePadding sx={{ py: 0.5 }}>
                <ListItemText primary={<Typography variant="caption" color="text.secondary">Phone</Typography>} secondary={<Typography variant="body2" fontWeight={500}>{chat?.contact_phone || chat?.sender_mobile || '—'}</Typography>} />
              </ListItem>
            </List>
          </AccordionDetails>
        </Accordion>

        {/* ── Labels ── */}
        <Accordion disableGutters elevation={0} sx={{ '&::before': { display: 'none' }, borderBottom: '1px solid', borderBottomColor: 'divider' }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2, minHeight: 48 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <LabelIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              <Typography variant="subtitle2" fontWeight={700} sx={{ fontSize: '12.5px', textTransform: 'uppercase', letterSpacing: 0.5 }}>Label</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 2, pt: 0, pb: 2 }}>
            <FormControl fullWidth size="small">
              <Select value={label} onChange={e => handleLabelChange(e.target.value)} displayEmpty sx={{ fontSize: 13 }}>
                {LABELS.map(l => <MenuItem key={l.value} value={l.value} sx={{ fontSize: 13 }}>{l.label}</MenuItem>)}
              </Select>
            </FormControl>
          </AccordionDetails>
        </Accordion>

        {/* ── Assign Agent ── */}
        <Accordion defaultExpanded disableGutters elevation={0} sx={{ '&::before': { display: 'none' }, borderBottom: '1px solid', borderBottomColor: 'divider' }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2, minHeight: 48 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AgentIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              <Typography variant="subtitle2" fontWeight={700} sx={{ fontSize: '12.5px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Assign Agent
              </Typography>
              {assignedAgent?.name && (
                <Chip
                  label={assignedAgent.name}
                  size="small"
                  icon={<CheckIcon sx={{ fontSize: 11, color: '#008069 !important' }} />}
                  sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#e7f7ee', color: '#008069', ml: 0.5 }}
                />
              )}
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 2, pt: 0, pb: 2 }}>
            {agents.length === 0 ? (
              <Alert severity="info" sx={{ fontSize: 12, borderRadius: 2 }}>
                No agents yet. Add agents in the <strong>Agent Login</strong> section.
              </Alert>
            ) : (
              <>
                <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
                  <Select
                    value={selectedAgentUid}
                    onChange={e => setSelectedAgentUid(e.target.value)}
                    displayEmpty
                    sx={{ fontSize: 13 }}
                  >
                    <MenuItem value="" sx={{ fontSize: 13, color: 'text.disabled' }}>
                      — Unassigned —
                    </MenuItem>
                    {agents.map((a: any) => (
                      <MenuItem key={a.uid} value={a.uid} sx={{ fontSize: 13 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar sx={{ width: 22, height: 22, bgcolor: '#008069', fontSize: 10, fontWeight: 700 }}>
                            {a.name?.charAt(0).toUpperCase()}
                          </Avatar>
                          <Box>
                            <Typography fontSize={13} fontWeight={600} lineHeight={1.2}>{a.name}</Typography>
                            <Typography variant="caption" color="text.secondary" fontSize={10}>{a.email}</Typography>
                          </Box>
                          {!a.is_active && (
                            <Chip label="Inactive" size="small" sx={{ height: 16, fontSize: 9, bgcolor: 'action.hover', color: 'text.disabled', ml: 0.5 }} />
                          )}
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Button
                  fullWidth
                  size="small"
                  variant="contained"
                  disabled={assignMutation.isPending || selectedAgentUid === (assignedAgent?.uid || '')}
                  onClick={() => assignMutation.mutate(selectedAgentUid)}
                  sx={{
                    textTransform: 'none',
                    fontSize: 13,
                    fontWeight: 600,
                    bgcolor: '#008069',
                    '&:hover': { bgcolor: '#006e5a' },
                    '&:disabled': { bgcolor: 'action.disabledBackground', color: 'text.disabled' },
                    boxShadow: 'none',
                  }}
                >
                  {assignMutation.isPending ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : selectedAgentUid ? (
                    selectedAgentUid === assignedAgent?.uid ? 'Currently Assigned' : 'Assign Agent'
                  ) : (
                    'Remove Assignment'
                  )}
                </Button>

                {assignedAgent?.name && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, textAlign: 'center' }}>
                    Currently: <strong>{assignedAgent.name}</strong> ({assignedAgent.email})
                  </Typography>
                )}
              </>
            )}
          </AccordionDetails>
        </Accordion>

        {/* ── Notes ── */}
        <Accordion disableGutters elevation={0} sx={{ '&::before': { display: 'none' }, borderBottom: '1px solid', borderBottomColor: 'divider' }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2, minHeight: 48 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <NoteIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              <Typography variant="subtitle2" fontWeight={700} sx={{ fontSize: '12.5px', textTransform: 'uppercase', letterSpacing: 0.5 }}>Notes</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 2, pt: 0, pb: 2 }}>
            <TextField
              fullWidth multiline rows={2} size="small"
              placeholder="Add a note…"
              value={note}
              onChange={e => { setNote(e.target.value); setEditingNote(true); }}
              onFocus={() => setEditingNote(true)}
              sx={{ mb: 1.5, '& .MuiOutlinedInput-root': { fontSize: 13 } }}
            />
            {/* Star rating */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25, mb: 1.5 }}>
              <Typography variant="caption" color="text.secondary" sx={{ mr: 0.75 }}>Rating:</Typography>
              {[...Array(10)].map((_, i) => (
                <IconButton key={i} size="small" onClick={() => { setRating(i + 1); setEditingNote(true); }} sx={{ p: 0.25 }}>
                  <StarIcon sx={{ fontSize: 16, color: i < rating ? '#ffb400' : 'action.disabled', transition: 'color 0.15s' }} />
                </IconButton>
              ))}
              <Typography variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>{rating}/10</Typography>
            </Box>
            {editingNote && (
              <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                <Button size="small" variant="contained" fullWidth onClick={() => saveNote.mutate()} disabled={saveNote.isPending || !note.trim()}
                  sx={{ bgcolor: '#00a884', '&:hover': { bgcolor: '#008069' }, textTransform: 'none', fontSize: 13 }}>
                  {saveNote.isPending ? <CircularProgress size={16} color="inherit" /> : 'Save'}
                </Button>
                <Button size="small" variant="outlined" fullWidth onClick={() => { setNote(chat?.chat_note || ''); setRating(Number(chat?.chat_rating) || 0); setEditingNote(false); }}
                  sx={{ textTransform: 'none', fontSize: 13 }}>
                  Cancel
                </Button>
              </Box>
            )}
            {chat?.chat_note && !editingNote && (
              <Button size="small" variant="outlined" color="error" fullWidth startIcon={<DeleteIcon fontSize="small" />}
                onClick={() => setDelNoteOpen(true)} sx={{ textTransform: 'none', fontSize: 12 }}>
                Delete Note
              </Button>
            )}
            {!chat?.chat_note && !note && !editingNote && (
              <Typography variant="caption" color="text.disabled" sx={{ display: 'block', textAlign: 'center', py: 1 }}>
                No notes yet
              </Typography>
            )}
          </AccordionDetails>
        </Accordion>

        {/* ── Shared Files ── */}
        <Accordion disableGutters elevation={0} sx={{ '&::before': { display: 'none' }, borderBottom: '1px solid', borderBottomColor: 'divider' }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2, minHeight: 48 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AttachIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              <Typography variant="subtitle2" fontWeight={700} sx={{ fontSize: '12.5px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Shared Files {files.length > 0 && `(${files.length})`}
              </Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 2, pt: 0, pb: 1.5 }}>
            {files.length === 0 ? (
              <Typography variant="caption" color="text.disabled" sx={{ display: 'block', textAlign: 'center', py: 1.5 }}>No files shared yet</Typography>
            ) : (
              <List dense disablePadding>
                {files.map((f: any) => (
                  <ListItem key={f.id} disablePadding sx={{ py: 0.75, borderBottom: '1px solid', borderColor: 'divider' }}>
                    <Box sx={{ width: 30, textAlign: 'center', mr: 1, fontSize: 18 }}>{getFileIcon(f.type)}</Box>
                    <ListItemText
                      primary={<Typography variant="body2" noWrap sx={{ fontSize: 12.5, fontWeight: 500 }}>{f.filename || f.caption || `${f.type}-file`}</Typography>}
                      secondary={<Typography variant="caption" color="text.disabled">{f.type} · {f.createdAt ? new Date(f.createdAt).toLocaleDateString() : ''}</Typography>}
                    />
                    {f.url && (
                      <IconButton size="small" onClick={() => { const a = document.createElement('a'); a.href = f.url; a.download = f.filename || 'file'; a.target = '_blank'; document.body.appendChild(a); a.click(); document.body.removeChild(a); }}>
                        <DownloadIcon sx={{ fontSize: 16, color: '#00a884' }} />
                      </IconButton>
                    )}
                  </ListItem>
                ))}
              </List>
            )}
          </AccordionDetails>
        </Accordion>

        {/* ── Activity ── */}
        <Accordion disableGutters elevation={0} sx={{ '&::before': { display: 'none' }, borderBottom: '1px solid', borderBottomColor: 'divider' }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2, minHeight: 48 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <HistoryIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              <Typography variant="subtitle2" fontWeight={700} sx={{ fontSize: '12.5px', textTransform: 'uppercase', letterSpacing: 0.5 }}>Activity</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 2, pt: 0, pb: 1.5 }}>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: 12.5 }}>
              Chat created: {chat?.createdAt ? new Date(chat.createdAt).toLocaleString() : '—'}
            </Typography>
          </AccordionDetails>
        </Accordion>

        {/* ── Danger zone ── */}
        <Box sx={{ p: 2, mx: 2, my: 2, bgcolor: '#fff3f3', borderRadius: 2, border: '1px solid #ffcdd2' }}>
          <Typography variant="caption" fontWeight={700} sx={{ color: '#c62828', textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1.25 }}>Danger Zone</Typography>
          <Button fullWidth size="small" variant="outlined" color="error" startIcon={<DeleteIcon fontSize="small" />}
            onClick={() => setDelChatOpen(true)}
            sx={{ textTransform: 'none', fontSize: 13, borderColor: '#ef9a9a', '&:hover': { borderColor: '#e53935', bgcolor: '#fff3f3' } }}>
            Delete Conversation
          </Button>
        </Box>
      </Box>

      {/* Delete chat dialog */}
      <Dialog open={delChatOpen} onClose={() => setDelChatOpen(false)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Delete Conversation?</DialogTitle>
        <DialogContent><Typography variant="body2">This will permanently delete this conversation and all messages. Cannot be undone.</Typography></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={() => setDelChatOpen(false)} variant="outlined" sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button onClick={() => delChat.mutate()} color="error" variant="contained" disabled={delChat.isPending} sx={{ textTransform: 'none' }}>
            {delChat.isPending ? <CircularProgress size={16} color="inherit" /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete note dialog */}
      <Dialog open={delNoteOpen} onClose={() => setDelNoteOpen(false)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Delete Note?</DialogTitle>
        <DialogContent><Typography variant="body2">This will permanently delete this note and rating.</Typography></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={() => setDelNoteOpen(false)} variant="outlined" sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button onClick={() => delNote.mutate()} color="error" variant="contained" disabled={delNote.isPending} sx={{ textTransform: 'none' }}>
            {delNote.isPending ? <CircularProgress size={16} color="inherit" /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ContactInfo;
