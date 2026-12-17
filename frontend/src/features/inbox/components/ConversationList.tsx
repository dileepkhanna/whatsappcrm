import { useState } from 'react';
import {
  Box, Typography, Avatar, TextField, InputAdornment, List, ListItemButton,
  ListItemAvatar, ListItemText, IconButton, Badge, CircularProgress,
  Tabs, Tab, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Select, FormControl, InputLabel, MenuItem, useTheme, Chip,
} from '@mui/material';
import {
  Search as SearchIcon, Add as AddIcon, Chat as ChatIcon,
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { inboxAPI } from '../../../api/inbox.service';
import { qrAPI } from '../../../api/qr.service';
import toast from 'react-hot-toast';

interface Chat {
  id: string;
  chat_id: string;
  contact_name: string;
  contact_phone: string;
  last_message: string;
  last_message_time: string;
  unread_count: number;
  profile_pic?: string;
  origin?: string;
}

interface ConversationListProps {
  chats: Chat[];
  selectedChatId: string | null;
  onSelectChat: (chatId: string) => void;
  isLoading: boolean;
}

const extractPreview = (raw: string): string => {
  try {
    if (!raw) return 'No messages yet';
    const p = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const ctx = p.msgContext || p;
    if (ctx?.text?.body) return ctx.text.body;
    if (ctx?.text && typeof ctx.text === 'string') return ctx.text;
    if (ctx?.image?.caption) return `📷 ${ctx.image.caption}`;
    if (ctx?.image) return '📷 Photo';
    if (ctx?.video?.caption) return `🎥 ${ctx.video.caption}`;
    if (ctx?.video) return '🎥 Video';
    if (ctx?.audio) return '🎵 Voice message';
    if (ctx?.document?.caption) return `📄 ${ctx.document.caption}`;
    if (ctx?.document) return '📄 Document';
    if (ctx?.location) return '📍 Location';
    if (ctx?.template?.name) return `📨 ${ctx.template.name}`;
    return 'No messages yet';
  } catch {
    return typeof raw === 'string' ? raw : 'No messages yet';
  }
};

const fmtTime = (d: string) => {
  try { return formatDistanceToNow(new Date(d), { addSuffix: false }); }
  catch { return ''; }
};

// Group each chat's origin into the channel shown to the user.
type ChannelKey = 'whatsapp' | 'website' | 'instagram' | 'telegram' | 'other';
const CHANNELS: Record<ChannelKey, { label: string; icon: string; color: string }> = {
  whatsapp: { label: 'WhatsApp', icon: '🟢', color: '#25d366' },
  website: { label: 'Website', icon: '🌐', color: '#0084ff' },
  instagram: { label: 'Instagram', icon: '📷', color: '#e1306c' },
  telegram: { label: 'Telegram', icon: '✈️', color: '#229ed9' },
  other: { label: 'Other', icon: '💬', color: '#888' },
};
const channelOf = (origin?: string): ChannelKey => {
  const o = String(origin || 'meta').toLowerCase();
  if (o === 'meta' || o === 'qr' || o === 'whatsapp') return 'whatsapp';
  if (o === 'webchat') return 'website';
  if (o.startsWith('instagram')) return 'instagram';
  if (o === 'telegram') return 'telegram';
  return 'other';
};

const initials = (name?: string) => name?.charAt(0)?.toUpperCase() || '?';

const AVATAR_COLORS = ['#00a884','#25d366','#128c7e','#0084ff','#e91e63','#9c27b0','#ff9800'];
const avatarColor = (name?: string) => AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];

const ConversationList = ({ chats, selectedChatId, onSelectChat, isLoading }: ConversationListProps) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState(0);
  const [channelFilter, setChannelFilter] = useState<'all' | ChannelKey>(
    () => (localStorage.getItem('inbox_channel') as any) || 'all',
  );
  const pickChannel = (c: 'all' | ChannelKey) => {
    setChannelFilter(c);
    localStorage.setItem('inbox_channel', c);
  };
  const [dialogOpen, setDialogOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [selectedTpl, setSelectedTpl] = useState('');
  // Channel to start the new chat on: '' = auto (Meta if configured else QR)
  const [channel, setChannel] = useState('');
  const qc = useQueryClient();

  const { data: tplData } = useQuery({
    queryKey: ['templates'], queryFn: inboxAPI.getTemplates, staleTime: 5 * 60_000,
  });
  const templates: any[] = tplData?.data?.data || [];

  // Connected QR devices available to send from.
  const { data: qrData } = useQuery({
    queryKey: ['qr-instances'],
    queryFn: qrAPI.getAllInstances,
    staleTime: 60_000,
    enabled: dialogOpen,
  });
  const qrDevices: any[] = (qrData?.data?.data || []).filter(
    (d: any) => d.status === 'connected' && d.number,
  );

  const withTplMutation = useMutation({
    mutationFn: (d: { phone: string; name?: string; templateName: string; templateLanguage: string; templateVariables: any[] }) =>
      inboxAPI.startConversationWithTemplate(d.phone, d.name, d.templateName, d.templateLanguage, d.templateVariables),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Conversation started!');
        qc.invalidateQueries({ queryKey: ['chats'] });
        if (res.data.chatId) onSelectChat(res.data.chatId);
        closeDialog();
      } else toast.error(res.data?.msg || 'Failed to start conversation');
    },
    onError: (e: any) => toast.error(e?.response?.data?.msg || 'Failed'),
  });

  const plainMutation = useMutation({
    mutationFn: (d: { phone: string; name?: string; origin?: 'qr' | 'meta'; instanceId?: string }) =>
      inboxAPI.startNewConversation(d.phone, d.name, d.origin, d.instanceId),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Chat created!');
        qc.invalidateQueries({ queryKey: ['chats'] });
        if (res.data.chatId) onSelectChat(res.data.chatId);
        closeDialog();
      } else toast.error(res.data?.msg || 'Failed');
    },
    onError: (e: any) => toast.error(e?.response?.data?.msg || 'Failed'),
  });

  const closeDialog = () => { setDialogOpen(false); setPhone(''); setName(''); setSelectedTpl(''); setChannel(''); };

  // A QR device is selected when the channel value matches one of its uniqueIds.
  const isQrChannel = channel !== '' && channel !== 'meta';

  const handleStart = () => {
    if (!phone.trim()) { toast.error('Enter a phone number'); return; }
    // Template sends are Meta-only; only take that path when NOT using a QR device.
    if (selectedTpl && !isQrChannel) {
      const tpl = templates.find((t: any) => t.name === selectedTpl);
      if (!tpl) { toast.error('Template not found'); return; }
      withTplMutation.mutate({ phone: phone.trim(), name: name.trim() || undefined, templateName: tpl.name, templateLanguage: tpl.language || 'en', templateVariables: [] });
    } else {
      const origin: 'qr' | 'meta' | undefined =
        channel === '' ? undefined : isQrChannel ? 'qr' : 'meta';
      plainMutation.mutate({
        phone: phone.trim(),
        name: name.trim() || undefined,
        origin,
        instanceId: isQrChannel ? channel : undefined,
      });
    }
  };

  const allChats = Array.isArray(chats) ? chats : [];

  // Channel counts (only channels that have chats get a chip).
  const channelCounts = allChats.reduce<Partial<Record<ChannelKey, number>>>((acc, c) => {
    const k = channelOf(c.origin);
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});
  const presentChannels = (Object.keys(CHANNELS) as ChannelKey[]).filter((k) => channelCounts[k]);
  const activeChannel = channelFilter !== 'all' && !channelCounts[channelFilter] ? 'all' : channelFilter;

  const chatArr = activeChannel === 'all' ? allChats : allChats.filter((c) => channelOf(c.origin) === activeChannel);
  const unreadCount = chatArr.filter(c => c.unread_count > 0).length;

  const filtered = chatArr.filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.contact_name?.toLowerCase().includes(q) || c.contact_phone?.includes(q);
    const matchTab = tab === 0 ? true : tab === 1 ? c.unread_count > 0 : c.unread_count === 0;
    return matchSearch && matchTab;
  });

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.paper' }}>
      {/* Header */}
      <Box sx={{ px: 2, pt: 1.75, pb: 1, borderBottom: '1px solid', borderBottomColor: 'divider', bgcolor: isDark ? '#202c33' : '#f0f2f5' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.25 }}>
          <Typography fontWeight={700} sx={{ fontSize: '1.1rem', color: 'text.primary' }}>Chats</Typography>
          <Tooltip title="New conversation">
            <IconButton size="small" onClick={() => setDialogOpen(true)}
              sx={{ bgcolor: '#00a884', color: '#fff', '&:hover': { bgcolor: '#008069' }, width: 34, height: 34 }}>
              <AddIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
        <TextField
          fullWidth size="small" placeholder="Search or start new chat"
          value={search} onChange={e => setSearch(e.target.value)}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: 'text.secondary', fontSize: 20 }} /></InputAdornment> } }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '8px', bgcolor: 'background.paper', fontSize: '14.5px',
              '& fieldset': { border: 'none' },
            },
          }}
        />
      </Box>

      {/* Tabs */}
      <Tabs value={tab} onChange={(_, v) => setTab(v)}
        sx={{
          minHeight: 44, bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider',
          '& .MuiTab-root': { minHeight: 44, textTransform: 'none', fontWeight: 600, fontSize: '13.5px', color: 'text.secondary', py: 0 },
          '& .MuiTab-root.Mui-selected': { color: '#00a884' },
          '& .MuiTabs-indicator': { bgcolor: '#00a884', height: 3 },
        }}>
        <Tab label={`All ${chatArr.length > 0 ? `(${chatArr.length})` : ''}`} />
        <Tab label={`Unread ${unreadCount > 0 ? `(${unreadCount})` : ''}`} />
        <Tab label="Read" />
      </Tabs>

      {/* Channel filter: only shown when chats come from more than one channel */}
      {presentChannels.length > 1 && (
        <Box sx={{ display: 'flex', gap: 0.75, px: 1.5, py: 1, overflowX: 'auto', borderBottom: '1px solid', borderColor: 'divider', '&::-webkit-scrollbar': { height: 0 } }}>
          {(['all', ...presentChannels] as const).map((k) => {
            const selected = activeChannel === k;
            const meta = k === 'all' ? null : CHANNELS[k];
            const count = k === 'all' ? allChats.length : channelCounts[k] || 0;
            return (
              <Chip
                key={k}
                size="small"
                clickable
                onClick={() => pickChannel(k)}
                label={`${meta ? meta.icon + ' ' + meta.label : 'All channels'} (${count})`}
                sx={{
                  flexShrink: 0, fontWeight: 600, fontSize: 12,
                  bgcolor: selected ? (meta?.color || '#00a884') : 'action.hover',
                  color: selected ? '#fff' : 'text.primary',
                  '&:hover': { bgcolor: selected ? (meta?.color || '#00a884') : 'action.selected' },
                }}
              />
            );
          })}
        </Box>
      )}

      {/* List */}
      <Box sx={{ flex: 1, overflowY: 'auto', '&::-webkit-scrollbar': { width: 5 }, '&::-webkit-scrollbar-thumb': { bgcolor: '#ccc', borderRadius: 3 } }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 180 }}>
            <CircularProgress size={32} sx={{ color: '#00a884' }} />
          </Box>
        ) : filtered.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8, px: 3 }}>
            <ChatIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1.5 }} />
            <Typography fontWeight={600} color="text.secondary">
              {search ? 'No chats found' : 'No conversations yet'}
            </Typography>
            <Typography variant="body2" color="text.disabled" sx={{ mt: 0.5 }}>
              {search ? 'Try a different search' : 'Tap + to start a conversation'}
            </Typography>
          </Box>
        ) : (
          <List disablePadding>
            {filtered.map(chat => (
              <ListItemButton
                key={chat.id}
                selected={selectedChatId === chat.chat_id}
                onClick={() => onSelectChat(chat.chat_id)}
                sx={{
                  px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'divider',
                  '&.Mui-selected': { bgcolor: 'action.selected' },
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <ListItemAvatar sx={{ minWidth: 56 }}>
                  <Badge
                    badgeContent={chat.unread_count || null}
                    sx={{ '& .MuiBadge-badge': { bgcolor: '#00a884', color: '#fff', fontSize: 11, fontWeight: 700, minWidth: 20, height: 20 } }}
                  >
                    <Avatar src={chat.profile_pic} sx={{ width: 48, height: 48, bgcolor: avatarColor(chat.contact_name), fontWeight: 700 }}>
                      {initials(chat.contact_name || chat.contact_phone)}
                    </Avatar>
                  </Badge>
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1 }}>
                      <Typography fontWeight={chat.unread_count > 0 ? 700 : 500} noWrap sx={{ fontSize: '15px', color: 'text.primary', flex: 1 }}>
                        {chat.contact_name || chat.contact_phone || 'Unknown'}
                      </Typography>
                      <Typography variant="caption" sx={{ fontSize: '11.5px', color: chat.unread_count > 0 ? '#00a884' : 'text.secondary', flexShrink: 0 }}>
                        {fmtTime(chat.last_message_time)}
                      </Typography>
                    </Box>
                  }
                  secondary={
                    <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
                      <Box
                        component="span"
                        title={CHANNELS[channelOf(chat.origin)].label}
                        sx={{
                          flexShrink: 0, fontSize: 10.5, fontWeight: 700, px: 0.75, py: 0.1, borderRadius: 1,
                          color: CHANNELS[channelOf(chat.origin)].color,
                          border: '1px solid', borderColor: CHANNELS[channelOf(chat.origin)].color,
                          lineHeight: 1.5,
                        }}
                      >
                        {CHANNELS[channelOf(chat.origin)].label}
                      </Box>
                      <Typography component="span" variant="body2" noWrap sx={{ fontSize: '13px', color: chat.unread_count > 0 ? 'text.primary' : 'text.secondary', fontWeight: chat.unread_count > 0 ? 500 : 400 }}>
                        {extractPreview(chat.last_message)}
                      </Typography>
                    </Box>
                  }
                />
              </ListItemButton>
            ))}
          </List>
        )}
      </Box>

      {/* New Conversation Dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700} sx={{ pb: 1 }}>New Conversation</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
          {/* Channel selector — pick a connected QR device or Meta */}
          <FormControl fullWidth size="small">
            <InputLabel>Send from</InputLabel>
            <Select value={channel} label="Send from" onChange={e => setChannel(e.target.value)}>
              <MenuItem value="">Auto (default)</MenuItem>
              <MenuItem value="meta">Meta WhatsApp (Cloud API)</MenuItem>
              {qrDevices.map((d: any) => (
                <MenuItem key={d.uniqueId} value={d.uniqueId}>
                  {`QR: ${d.title || d.number} (${d.number})`}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField label="Phone Number" value={phone} onChange={e => setPhone(e.target.value)} fullWidth size="small" placeholder="+91 98765 43210" />
          <TextField label="Contact Name (optional)" value={name} onChange={e => setName(e.target.value)} fullWidth size="small" />
          {/* Templates only apply to Meta chats — hidden when a QR device is chosen */}
          {templates.length > 0 && !isQrChannel && (
            <FormControl fullWidth size="small">
              <InputLabel>Template (optional)</InputLabel>
              <Select value={selectedTpl} label="Template (optional)" onChange={e => setSelectedTpl(e.target.value)}>
                <MenuItem value="">— No template —</MenuItem>
                {templates.map((t: any) => <MenuItem key={t.name} value={t.name}>{t.name}</MenuItem>)}
              </Select>
            </FormControl>
          )}
          {isQrChannel && (
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              This chat will be started through your connected WhatsApp QR device. After creating it, type your message and send.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={closeDialog} variant="outlined" sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button
            onClick={handleStart}
            variant="contained"
            disabled={withTplMutation.isPending || plainMutation.isPending || !phone.trim()}
            sx={{ bgcolor: '#00a884', '&:hover': { bgcolor: '#008069' }, textTransform: 'none', fontWeight: 700 }}
          >
            {withTplMutation.isPending || plainMutation.isPending ? <CircularProgress size={18} color="inherit" /> : 'Start Chat'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ConversationList;
