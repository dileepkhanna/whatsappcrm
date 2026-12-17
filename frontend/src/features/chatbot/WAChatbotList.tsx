import { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  IconButton,
  Divider,
  Card,
  CardContent,
  CardActions,
  Chip,
  TextField,
  InputAdornment,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Tooltip,
  CircularProgress,
  Select,
  FormControl,
  InputLabel,
  Switch,
  FormControlLabel,
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  MoreVert as MoreIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  ContentCopy as CopyIcon,
  Visibility as ViewIcon,
  Visibility as VisibilityIcon,
  TrendingUp as TrendingUpIcon,
  Message as MessageIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  SmartToy as RobotIcon,
  Close as CloseIcon,
  Facebook as MetaIcon,
  Webhook as WebhookIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { chatbotAPI } from '../../api/chatbot.service';
import { automationAPI as autoAPI } from '../../api/automation.service';
import toast from 'react-hot-toast';
import { client } from '../../api/client';

interface Chatbot {
  id: number;
  uid: string;
  title: string;
  source: string;
  flow_id: string;
  origin: any;
  origin_id: string;
  active: boolean;
  createdAt: string;
}

interface Flow {
  id: number;
  name: string;
  flow_id: string;
  source: string;
  status?: string;
  data: {
    nodes: any[];
    edges: any[];
  };
  created_at: string;
}

const WAChatbotList = () => {
  const navigate = useNavigate();
  const [chatbots, setChatbots] = useState<Chatbot[]>([]);
  const [flows, setFlows] = useState<Flow[]>([]);
  const [filteredChatbots, setFilteredChatbots] = useState<Chatbot[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedChatbot, setSelectedChatbot] = useState<Chatbot | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const [newChatbotTitle, setNewChatbotTitle] = useState('');
  const [selectedOrigin, setSelectedOrigin] = useState('META');
  const [selectedFlowId, setSelectedFlowId] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    loadChatbots();
    loadFlows();
    loadChannels();
  }, []);

  useEffect(() => {
    filterChatbots();
  }, [searchQuery, chatbots]);

  // Channels this page can attach a WhatsApp-style chatbot to. Instagram
  // bots use instagram_chatbot flows and live on the Instagram DM Bot page.
  type Channel = { key: string; code: string; title: string; data: any };
  const [channels, setChannels] = useState<Channel[]>([{ key: 'META', code: 'META', title: 'Meta', data: {} }]);
  const [channelsLoading, setChannelsLoading] = useState(false);

  const loadChannels = async () => {
    try {
      setChannelsLoading(true);
      const res = await client.get('/api/chat_flow/get_origians');
      const list: Channel[] = (res.data?.data || [])
        .filter((o: any) => ['META', 'QR', 'TELEGRAM'].includes(o.code))
        .map((o: any) => {
          if (o.code === 'QR') return { key: `QR:${o.data?.uniqueId}`, code: 'QR', title: o.title || o.data?.number || 'QR device', data: { uniqueId: o.data?.uniqueId } };
          if (o.code === 'TELEGRAM') return { key: `TELEGRAM:${o.data?.id}`, code: 'TELEGRAM', title: o.title || 'Telegram', data: { id: o.data?.id } };
          return { key: 'META', code: 'META', title: 'Meta', data: {} };
        });
      // Website chat widgets: the bot replies inside the website chat window.
      try {
        const wr = await client.get('/api/user/get_my_widget');
        for (const w of wr.data?.data || []) {
          if (!w?.unique_id) continue;
          list.push({ key: `WEBSITE:${w.unique_id}`, code: 'WEBSITE', title: w.title || 'Website', data: { unique_id: w.unique_id } });
        }
      } catch {
        /* no widgets */
      }
      if (list.length) setChannels(list);
    } catch {
      /* keep Meta only */
    } finally {
      setChannelsLoading(false);
    }
  };

  const channelLabel = (c: { code?: string; title?: string } | null) => {
    if (!c?.code) return '';
    if (c.code === 'META') return 'WhatsApp Cloud API (Meta)';
    if (c.code === 'QR') return `WhatsApp QR · ${c.title || ''}`;
    if (c.code === 'TELEGRAM') return `Telegram · ${c.title || ''}`;
    if (c.code === 'WEBSITE') return `Website chat · ${c.title || ''}`;
    return `${c.code}${c.title ? ` · ${c.title}` : ''}`;
  };

  // `origin` is stored as a JSON string in beta_chatbot.
  const originOf = (c: any): { code?: string; title?: string } | null => {
    if (!c?.origin) return null;
    if (typeof c.origin === 'object') return c.origin;
    try {
      return JSON.parse(c.origin);
    } catch {
      return null;
    }
  };

  const loadChatbots = async () => {
    try {
      setLoading(true);
      const response = await chatbotAPI.getChatbots('wa_chatbot');
      console.log('📋 Chatbots response:', response.data);
      if (response.data.success) {
        setChatbots(response.data.data || []);
      } else {
        console.error('❌ Failed to load chatbots:', response.data);
        setChatbots([]);
      }
    } catch (error) {
      console.error('❌ Failed to load chatbots:', error);
      toast.error('Failed to load chatbots');
      setChatbots([]);
    } finally {
      setLoading(false);
    }
  };

  const loadFlows = async () => {
    try {
      const response = await autoAPI.getBetaFlows('wa_chatbot');
      if (response.data.success) {
        setFlows(response.data.data || []);
      }
    } catch (error) {
      console.error('Failed to load flows:', error);
    }
  };

  const filterChatbots = () => {
    let filtered = chatbots;

    if (searchQuery) {
      filtered = filtered.filter(
        (chatbot) =>
          chatbot.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          chatbot.flow_id.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredChatbots(filtered);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, chatbot: Chatbot) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setSelectedChatbot(chatbot);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
  };

  // Pass the chatbot directly: the card button used to read a stale selection.
  const handleEdit = (chatbot?: typeof selectedChatbot) => {
    const target = chatbot || selectedChatbot;
    if (target) {
      setSelectedChatbot(target);
      setIsEditing(true);
      setNewChatbotTitle(target.title);
      // Shown read-only while editing (the channel can't be changed).
      setSelectedOrigin(channelLabel(originOf(target)) || 'WhatsApp Cloud API (Meta)');
      setSelectedFlowId(target.flow_id);
      setAddDialogOpen(true);
    }
    handleMenuClose();
  };

  const handleDelete = async () => {
    if (!selectedChatbot) return;

    try {
      const response = await chatbotAPI.deleteChatbot(selectedChatbot.id);
      if (response.data.success) {
        toast.success('Chatbot deleted successfully');
        loadChatbots();
      } else {
        toast.error(response.data.msg || 'Failed to delete chatbot');
      }
    } catch (error) {
      toast.error('Failed to delete chatbot');
    }
    setDeleteDialogOpen(false);
    handleMenuClose();
  };

  const handleToggleStatus = async (chatbot?: typeof selectedChatbot) => {
    const targetChatbot = chatbot || selectedChatbot;
    if (!targetChatbot) return;

    try {
      const response = await chatbotAPI.updateChatbotStatus(targetChatbot.id, !targetChatbot.active);
      if (response.data.success) {
        toast.success(targetChatbot.active ? 'Chatbot paused' : 'Chatbot activated');
        loadChatbots();
      } else {
        toast.error(response.data.msg || 'Failed to update chatbot status');
      }
    } catch (error) {
      toast.error('Failed to update chatbot status');
    }
    handleMenuClose();
  };

  const handleViewSessions = () => {
    if (selectedChatbot) {
      navigate(`/user/automation-flows/${selectedChatbot.flow_id}/sessions`);
    }
    handleMenuClose();
  };

  const handleSaveChatbot = async () => {
    if (!newChatbotTitle.trim()) {
      toast.error('Please enter a title');
      return;
    }
    if (!selectedFlowId) {
      toast.error('Please select an automation flow');
      return;
    }

    try {
      if (isEditing && selectedChatbot) {
        const response = await chatbotAPI.updateChatbot({
          id: selectedChatbot.id,
          title: newChatbotTitle,
          flow: { flow_id: selectedFlowId },
        });
        if (response.data.success) {
          toast.success('Chatbot updated successfully');
        } else {
          toast.error(response.data.msg || 'Failed to update chatbot');
          return; // Don't close dialog if failed
        }
      } else {
        // The server re-checks the channel against the user's own records.
        const picked = channels.find((c) => c.key === selectedOrigin);
        if (!picked) {
          toast.error('Please choose a channel');
          return;
        }
        const originObject: any = { code: picked.code, title: picked.title, data: picked.data };

        const response = await chatbotAPI.createChatbot({
          title: newChatbotTitle,
          origin: originObject,
          flow: {
            id: selectedFlowId,
            flow_id: selectedFlowId,
          },
        });
        
        if (response.data.success) {
          if (response.data.active === false) toast(response.data.msg, { icon: '⏸️', duration: 6000 });
          else toast.success(response.data.msg || 'Chatbot created successfully');
        } else {
          toast.error(response.data.msg || 'Failed to create chatbot');
          return; // Don't close dialog if failed
        }
      }
      setAddDialogOpen(false);
      resetForm();
      loadChatbots();
    } catch (error: any) {
      console.error('Chatbot save error:', error);
      const errorMsg = error?.response?.data?.msg || error?.message || 'Failed to save chatbot';
      toast.error(errorMsg);
    }
  };

  const resetForm = () => {
    setNewChatbotTitle('');
    setSelectedOrigin('META');
    setSelectedFlowId('');
    setIsEditing(false);
  };

  const handleCreateFlow = () => {
    navigate('/user/automation-flows');
    setAddDialogOpen(false);
  };

  const handleCloseDialog = () => {
    setAddDialogOpen(false);
    resetForm();
  };

  const getOriginIcon = (origin: any) => {
    const code = origin?.code;
    switch (code) {
      case 'META':
        return '📘';
      case 'QR':
        return '📱';
      case 'TELEGRAM':
        return '✈️';
      case 'INSTAGRAM':
        return '📷';
      case 'WEBSITE':
        return '🌐';
      default:
        return '💬';
    }
  };

  return (
    <Box sx={{ p: { xs: 1.5, sm: 3 }, bgcolor: 'background.default', minHeight: '100vh' }}>
      {/* Header */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: '12px',
              bgcolor: '#e7f7ee',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <RobotIcon sx={{ fontSize: 26, color: '#008069' }} />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
              WA Chatbot
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '13px' }}>
              Setup auto replies for the instances
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', width: { xs: '100%', sm: 'auto' } }}>
          <TextField
            size="small"
            placeholder="Search chatbots..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{
              width: { xs: '100%', sm: 240 },
              '& .MuiOutlinedInput-root': {
                borderRadius: '10px',
                bgcolor: 'background.paper',
                fontSize: '13.5px',
                '&.Mui-focused fieldset': { borderColor: '#008069' },
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              },
            }}
          />
          <Tooltip title="Refresh" arrow>
            <IconButton
              onClick={() => { loadChatbots(); loadFlows(); loadChannels(); }}
              sx={{
                width: 40,
                height: 40,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '10px',
                color: '#008069',
                '&:hover': { bgcolor: '#e7f7ee' },
              }}
            >
              <RefreshIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setAddDialogOpen(true)}
            sx={{
              textTransform: 'none',
              bgcolor: '#008069',
              fontWeight: 600,
              fontSize: '14px',
              px: 3,
              py: 1,
              borderRadius: '10px',
              boxShadow: 'none',
              '&:hover': { bgcolor: '#006e5a', boxShadow: 'none' },
            }}
          >
            Add Chatbot
          </Button>
        </Box>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
          <CircularProgress />
        </Box>
      ) : filteredChatbots.length === 0 ? (
        <Paper
          sx={{
            p: 8,
            textAlign: 'center',
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: '12px',
          }}
        >
          <Box
            sx={{
              width: 100,
              height: 100,
              borderRadius: '50%',
              bgcolor: searchQuery ? 'action.hover' : '#e7f7ee',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto',
              mb: 3,
            }}
          >
            {searchQuery ? (
              <SearchIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
            ) : (
              <RobotIcon sx={{ fontSize: 48, color: '#008069' }} />
            )}
          </Box>
          {searchQuery ? (
            <>
              <Typography variant="h6" sx={{ mb: 1, color: 'text.primary', fontWeight: 600 }}>
                No chatbots match "{searchQuery}"
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3, fontSize: '14px' }}>
                Try a different search, or clear it to see all chatbots.
              </Typography>
              <Button
                variant="outlined"
                onClick={() => setSearchQuery('')}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '14px',
                  px: 3,
                  py: 1,
                  borderRadius: '10px',
                  color: '#008069',
                  borderColor: '#008069',
                  '&:hover': { borderColor: '#006e5a', bgcolor: '#e7f7ee' },
                }}
              >
                Clear search
              </Button>
            </>
          ) : (
            <>
              <Typography variant="h6" sx={{ mb: 1, color: 'text.primary', fontWeight: 600 }}>
                No Chatbots Yet
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3, fontSize: '14px' }}>
                Click 'Add Chatbot' to create your first one.
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setAddDialogOpen(true)}
                sx={{
                  textTransform: 'none',
                  bgcolor: '#008069',
                  fontWeight: 600,
                  fontSize: '14px',
                  px: 3,
                  py: 1,
                  borderRadius: '10px',
                  boxShadow: 'none',
                  '&:hover': { bgcolor: '#006e5a', boxShadow: 'none' },
                }}
              >
                Add Chatbot
              </Button>
            </>
          )}
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {filteredChatbots.map((chatbot) => (
            <Grid item xs={12} sm={6} md={4} key={chatbot.id}>
              <Card
                onClick={() => navigate(`/user/automation-flows/${chatbot.flow_id}/builder`)}
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: '8px',
                  transition: 'all 0.2s',
                  cursor: 'pointer',
                  '&:hover': {
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    transform: 'translateY(-2px)',
                    borderColor: '#25d366',
                  },
                }}
              >
                <CardContent sx={{ flexGrow: 1, pb: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                    <Typography
                      variant="h6"
                      sx={{
                        fontSize: '15px',
                        fontWeight: 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        flex: 1,
                        mr: 1,
                      }}
                    >
                      {chatbot.title}
                    </Typography>
                    <IconButton
                      size="small"
                      onClick={(e) => handleMenuOpen(e, chatbot)}
                      sx={{ width: 28, height: 28, flexShrink: 0 }}
                    >
                      <MoreIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                    <Chip
                      label={getOriginIcon(originOf(chatbot)) + ' ' + (channelLabel(originOf(chatbot)) || chatbot.source)}
                      size="small"
                      sx={{ fontSize: '11px', height: 22, bgcolor: 'action.hover' }}
                    />
                    <Chip
                      label={chatbot.active ? 'Active' : 'Inactive'}
                      size="small"
                      sx={{
                        fontSize: '11px',
                        height: 22,
                        bgcolor: chatbot.active ? '#e8f5e9' : 'action.hover',
                        color: chatbot.active ? '#2e7d32' : 'text.secondary',
                      }}
                    />
                  </Box>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ fontSize: '12px', mb: 1 }}
                  >
                    Flow: {chatbot.flow_id?.substring(0, 12)}...
                  </Typography>

                  <Typography
                    variant="caption"
                    color="text.disabled"
                    sx={{ fontSize: '11px' }}
                  >
                    Created: {new Date(chatbot.createdAt).toLocaleDateString()}
                  </Typography>
                </CardContent>

                <CardActions sx={{ p: 1.5, pt: 0, borderTop: '1px solid', borderColor: 'divider', gap: 0.5 }}>
                  <Button
                    size="small"
                    startIcon={<EditIcon sx={{ fontSize: 14 }} />}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEdit(chatbot);
                    }}
                    sx={{
                      textTransform: 'none',
                      fontSize: '11px',
                      color: 'text.secondary',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    startIcon={chatbot.active ? <PauseIcon sx={{ fontSize: 14 }} /> : <PlayIcon sx={{ fontSize: 14 }} />}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleStatus(chatbot);
                    }}
                    sx={{
                      textTransform: 'none',
                      fontSize: '11px',
                      color: chatbot.active ? '#ed6c02' : '#2e7d32',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    {chatbot.active ? 'Pause' : 'Activate'}
                  </Button>
                  <Button
                    size="small"
                    startIcon={<DeleteIcon sx={{ fontSize: 14 }} />}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedChatbot(chatbot);
                      setDeleteDialogOpen(true);
                    }}
                    sx={{
                      textTransform: 'none',
                      fontSize: '11px',
                      color: '#d32f2f',
                      '&:hover': { bgcolor: '#ffebee' },
                    }}
                  >
                    Delete
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Add/Edit Chatbot Dialog */}
      <Dialog
        open={addDialogOpen}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '12px',
          },
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 3,
            py: 2,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: '8px',
                bgcolor: '#008069',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <RobotIcon sx={{ fontSize: 20, color: 'white' }} />
            </Box>
            <Typography variant="h6" sx={{ fontSize: '16px', fontWeight: 600 }}>
              {isEditing ? 'Edit Chatbot' : 'Add Chatbot'}
            </Typography>
          </Box>
          <IconButton size="small" onClick={handleCloseDialog}>
            <CloseIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ px: 3, py: 3 }}>
          <Box sx={{ mb: 3 }}>
            <Typography
              variant="body2"
              sx={{ mb: 1, fontWeight: 500, fontSize: '13px', color: 'text.primary' }}
            >
              Title
            </Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="Enter chatbot title..."
              value={newChatbotTitle}
              onChange={(e) => setNewChatbotTitle(e.target.value)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  fontSize: '14px',
                  bgcolor: 'action.hover',
                  borderRadius: '6px',
                },
              }}
            />
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography
              variant="body2"
              sx={{ mb: 1, fontWeight: 500, fontSize: '13px', color: 'text.primary' }}
            >
              Channel
            </Typography>
            {isEditing ? (
              <TextField
                fullWidth
                size="small"
                value={selectedOrigin}
                disabled
                helperText="The channel can't be changed. Create a new chatbot to use another channel."
              />
            ) : (
              <FormControl fullWidth size="small">
                <Select
                  value={channels.some((c) => c.key === selectedOrigin) ? selectedOrigin : ''}
                  onChange={(e) => setSelectedOrigin(e.target.value)}
                  displayEmpty
                  sx={{
                    fontSize: '14px',
                    bgcolor: 'action.hover',
                    borderRadius: '6px',
                  }}
                >
                  <MenuItem value="" disabled sx={{ fontSize: '14px' }}>
                    {channelsLoading ? 'Loading channels…' : 'Choose a channel'}
                  </MenuItem>
                  {channels.map((c) => (
                    <MenuItem key={c.key} value={c.key} sx={{ fontSize: '14px' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {c.code === 'META' ? <MetaIcon sx={{ fontSize: 16 }} /> : <span>{getOriginIcon(c)}</span>}
                        {channelLabel(c)}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
                <Typography sx={{ fontSize: '11.5px', color: 'text.secondary', mt: 0.75 }}>
                  {channels.some((c) => c.code === 'QR')
                    ? 'QR numbers: buttons and lists are sent as a numbered text menu.'
                    : 'Connect a number on the WhatsApp QR page to use it here.'}{' '}
                  Instagram bots are set up on the Instagram DM Bot page.{' '}
                  {channels.some((c) => c.code === 'WEBSITE')
                    ? 'Website chat: replies appear in the chat window on your website, and the chat shows in the Inbox.'
                    : 'Create a widget on the Chat Widget page to add a Website chat bot.'}
                </Typography>
              </FormControl>
            )}
          </Box>

          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
              <WebhookIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              <Typography
                variant="body2"
                sx={{ fontWeight: 500, fontSize: '13px', color: 'text.primary' }}
              >
                Select Automation Flow
              </Typography>
            </Box>
            <FormControl fullWidth size="small">
              <Select
                value={selectedFlowId}
                onChange={(e) => setSelectedFlowId(e.target.value)}
                displayEmpty
                sx={{
                  fontSize: '14px',
                  bgcolor: 'action.hover',
                  borderRadius: '6px',
                }}
              >
                <MenuItem value="" disabled sx={{ fontSize: '14px' }}>
                  Search flows...
                </MenuItem>
                {flows.map((flow) => (
                  <MenuItem key={flow.id} value={flow.flow_id} sx={{ fontSize: '14px' }}>
                    {flow.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
            <Chip
              icon={<WebhookIcon sx={{ fontSize: 14 }} />}
              label={`${flows.length} flows`}
              size="small"
              sx={{
                bgcolor: 'action.hover',
                fontSize: '12px',
                fontWeight: 500,
                height: 28,
              }}
            />
            <Chip
              icon={<MessageIcon sx={{ fontSize: 14 }} />}
              label={`${chatbots.length} chatbots`}
              size="small"
              sx={{
                bgcolor: 'action.hover',
                fontSize: '12px',
                fontWeight: 500,
                height: 28,
              }}
            />
          </Box>

          {flows.length === 0 && (
            <Box sx={{ mt: 2 }}>
              <Button
                size="small"
                onClick={handleCreateFlow}
                sx={{
                  textTransform: 'none',
                  fontSize: '13px',
                  color: '#008069',
                  fontWeight: 600,
                  '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' },
                }}
              >
                + Create your first automation flow
              </Button>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Button
            onClick={handleCloseDialog}
            sx={{
              textTransform: 'none',
              color: 'text.secondary',
              fontWeight: 500,
              fontSize: '14px',
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveChatbot}
            disabled={!newChatbotTitle.trim() || !selectedFlowId}
            sx={{
              textTransform: 'none',
              bgcolor: 'action.hover',
              color: 'text.disabled',
              fontWeight: 600,
              fontSize: '14px',
              borderRadius: '10px',
              px: 2.5,
              boxShadow: 'none',
              '&:hover': {
                bgcolor: 'action.selected',
                boxShadow: 'none',
              },
              '&:not(:disabled)': {
                bgcolor: '#008069',
                color: 'white',
                '&:hover': {
                  bgcolor: '#006e5a',
                },
              },
            }}
          >
            {isEditing ? 'Update' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle sx={{ fontSize: '16px', fontWeight: 600 }}>
          Delete Chatbot?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to delete this chatbot? This action cannot be undone.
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
            onClick={handleDelete}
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

      {/* Context Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
        slotProps={{
          paper: {
            sx: {
              minWidth: 200,
              boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: '8px',
            }
          }
        }}
      >
        <MenuItem onClick={() => handleEdit()} sx={{ fontSize: '13px', py: 1.5, px: 2 }}>
          <EditIcon sx={{ fontSize: 18, mr: 1.5, color: 'text.secondary' }} />
          Edit Chatbot
        </MenuItem>
        <MenuItem onClick={() => handleToggleStatus()} sx={{ fontSize: '13px', py: 1.5, px: 2 }}>
          {selectedChatbot?.active ? (
            <>
              <PauseIcon sx={{ fontSize: 18, mr: 1.5, color: '#ed6c02' }} />
              Pause Chatbot
            </>
          ) : (
            <>
              <PlayIcon sx={{ fontSize: 18, mr: 1.5, color: '#2e7d32' }} />
              Activate Chatbot
            </>
          )}
        </MenuItem>
        <MenuItem onClick={handleViewSessions} sx={{ fontSize: '13px', py: 1.5, px: 2 }}>
          <VisibilityIcon sx={{ fontSize: 18, mr: 1.5, color: 'text.secondary' }} />
          View Sessions
        </MenuItem>
        <Divider sx={{ my: 1 }} />
        <MenuItem onClick={() => { setDeleteDialogOpen(true); handleMenuClose(); }} sx={{ fontSize: '13px', py: 1.5, px: 2, color: '#d32f2f' }}>
          <DeleteIcon sx={{ fontSize: 18, mr: 1.5 }} />
          Delete Chatbot
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default WAChatbotList;
