import { useState, useEffect, useRef } from 'react';
import {
  Box, Typography, Avatar, TextField, IconButton, CircularProgress,
  Paper, Tooltip, Menu, MenuItem, Divider, Chip, useTheme,
} from '@mui/material';
import {
  Send as SendIcon, AttachFile as AttachIcon, MoreVert as MoreIcon,
  Info as InfoIcon, DoneAll as DoneAllIcon, Chat as ChatIcon,
  Image as ImageIcon, VideoFile as VideoIcon, AudioFile as AudioIcon,
  Description as DocIcon, Download as DownloadIcon, EmojiEmotions as EmojiIcon,
  Mic as MicIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inboxAPI } from '../../../api/inbox.service';
import { formatDistanceToNow } from 'date-fns';
import { socketService } from '../../../services/socket.service';
import toast from 'react-hot-toast';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const normTs = (ts: number) => (ts < 10_000_000_000 ? ts * 1000 : ts);

const fmtTime = (ts: number) =>
  new Date(normTs(ts)).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

const fmtDate = (ts: number) =>
  new Date(normTs(ts)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

const AVATAR_COLORS = ['#00a884','#25d366','#128c7e','#0084ff','#e91e63','#9c27b0','#ff9800'];
const avatarBg = (name?: string) => AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];

interface Media { url?: string; type?: 'image'|'video'|'audio'|'document'; name?: string; }

const parseMedia = (msg: any): Media => {
  try {
    const ctx = msg.msgContext;
    if (!ctx) return {};
    if (ctx.image) return { url: ctx.image.link || ctx.image.url, type: 'image', name: ctx.image.caption || 'image.jpg' };
    if (ctx.video) return { url: ctx.video.link || ctx.video.url, type: 'video', name: ctx.video.caption || 'video.mp4' };
    if (ctx.audio) return { url: ctx.audio.link || ctx.audio.url, type: 'audio', name: 'audio.mp3' };
    if (ctx.document) return { url: ctx.document.link || ctx.document.url, type: 'document', name: ctx.document.filename || ctx.document.caption || 'file' };
    if (ctx.url) {
      const t = msg.type?.toLowerCase();
      if (t?.includes('image')) return { url: ctx.url, type: 'image' };
      if (t?.includes('video')) return { url: ctx.url, type: 'video' };
      if (t?.includes('audio')) return { url: ctx.url, type: 'audio' };
      if (t?.includes('document')) return { url: ctx.url, type: 'document' };
    }
  } catch { /* ignore */ }
  return {};
};

const msgText = (msg: any): string => {
  try {
    const ctx = msg.msgContext;
    if (!ctx) return 'Message';
    if (ctx.interactive?.type === 'flow' || ctx.interactive?.action?.name === 'flow') return '📋 WhatsApp Form';
    if (ctx.interactive?.type === 'button') return `🔘 ${ctx.interactive.body?.text || 'Button'}`;
    if (ctx.interactive?.type === 'list') return `📜 ${ctx.interactive.body?.text || 'List'}`;
    if (ctx.interactive) return '📱 Interactive';
    if (ctx.template?.name) return `📨 Template: ${ctx.template.name}`;
    if (ctx.text?.body) return ctx.text.body;
    if (typeof ctx.text === 'string') return ctx.text;
    if (ctx.image) return ctx.image.caption || '📷 Photo';
    if (ctx.video) return ctx.video.caption || '🎥 Video';
    if (ctx.audio) return '🎵 Voice message';
    if (ctx.document) return ctx.document.caption || ctx.document.filename || '📄 Document';
    if (ctx.location) return '📍 Location';
    if (ctx.contact) return '👤 Contact';
    if (ctx.sticker) return '🎨 Sticker';
    if (ctx.reaction) return `${ctx.reaction.emoji || '❤️'} Reaction`;
    return 'Message';
  } catch { return 'Message'; }
};

const download = (url: string, name?: string) => {
  const a = document.createElement('a');
  a.href = url; a.download = name || 'file'; a.target = '_blank';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
};

// ─── Media bubble ─────────────────────────────────────────────────────────────
const MediaBubble = ({ media }: { media: Media }) => {
  if (!media.url) return null;
  return (
    <Box sx={{ mb: 0.5 }}>
      {media.type === 'image' && (
        <Box sx={{ position: 'relative', display: 'inline-block' }}>
          <Box component="img" src={media.url} alt="img"
            sx={{ maxWidth: 260, maxHeight: 220, borderRadius: 1.5, display: 'block', cursor: 'pointer' }}
            onClick={() => window.open(media.url, '_blank')} />
          <IconButton size="small" onClick={() => download(media.url!, media.name)}
            sx={{ position: 'absolute', top: 6, right: 6, bgcolor: 'rgba(0,0,0,0.55)', color: '#fff', '&:hover': { bgcolor: 'rgba(0,0,0,0.75)' } }}>
            <DownloadIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
      )}
      {media.type === 'video' && (
        <Box sx={{ position: 'relative' }}>
          <Box component="video" src={media.url} controls sx={{ maxWidth: 260, borderRadius: 1.5, display: 'block' }} />
        </Box>
      )}
      {media.type === 'audio' && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'rgba(0,0,0,0.06)', borderRadius: 2, px: 1.5, py: 1 }}>
          <AudioIcon sx={{ color: '#00a884', fontSize: 20 }} />
          <Box component="audio" src={media.url} controls sx={{ height: 32, flex: 1 }} />
          <IconButton size="small" onClick={() => download(media.url!, media.name)} sx={{ color: '#00a884' }}>
            <DownloadIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
      )}
      {media.type === 'document' && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, bgcolor: 'rgba(0,0,0,0.06)', borderRadius: 2, px: 1.5, py: 1 }}>
          <DocIcon sx={{ color: '#00a884', fontSize: 22 }} />
          <Typography variant="body2" noWrap sx={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{media.name || 'Document'}</Typography>
          <IconButton size="small" onClick={() => download(media.url!, media.name)} sx={{ bgcolor: '#00a884', color: '#fff', '&:hover': { bgcolor: '#008069' } }}>
            <DownloadIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
      )}
    </Box>
  );
};

// ─── Props ────────────────────────────────────────────────────────────────────
interface ChatWindowProps {
  chatId: string | null;
  onToggleContactInfo: () => void;
  showContactInfo: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────
const ChatWindow = ({ chatId, onToggleContactInfo, showContactInfo }: ChatWindowProps) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [text, setText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const qc = useQueryClient();

  const { data: chatsData } = useQuery({ queryKey: ['chats'], queryFn: inboxAPI.getChats });
  const { data: msgData, isLoading } = useQuery({
    queryKey: ['messages', chatId],
    queryFn: () => inboxAPI.getMessages(chatId!),
    enabled: !!chatId,
    refetchInterval: 4000,
  });

  const chatList: any[] = chatsData?.data?.data || [];
  const chat = chatList.find(c => c.chat_id === chatId) || msgData?.data?.data?.chat || msgData?.data?.chat;

  // Socket real-time
  useEffect(() => {
    if (!chatId) return;
    const handler = async () => {
      await qc.refetchQueries({ queryKey: ['messages', chatId] });
      await qc.refetchQueries({ queryKey: ['chats'] });
    };
    socketService.onNewMessage(chatId, handler);
    return () => socketService.offNewMessage(chatId, handler);
  }, [chatId, qc]);

  // Scroll to bottom
  useEffect(() => {
    const t = setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    return () => clearTimeout(t);
  }, [msgData?.data?.data?.messages, chatId]);

  // Mark as read
  const markRead = useMutation({
    mutationFn: (id: string) => inboxAPI.markAsRead(id),
    onSuccess: async () => {
      await new Promise(r => setTimeout(r, 100));
      await qc.refetchQueries({ queryKey: ['chats'] });
    },
  });
  useEffect(() => { if (chatId) markRead.mutate(chatId); }, [chatId]);

  // Send
  const sendMutation = useMutation({
    mutationFn: ({ chatId, text, toNumber, toName }: { chatId: string; text: string; toNumber: string; toName: string }) =>
      inboxAPI.sendMessage(chatId, text, toNumber, toName),
    onSuccess: async () => {
      setText('');
      await qc.refetchQueries({ queryKey: ['messages', chatId] });
      await qc.refetchQueries({ queryKey: ['chats'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.msg || 'Failed to send message'),
  });

  // Upload + send media (two-step: upload file → get URL → send via meta)
  const [attachMenu, setAttachMenu] = useState<null | HTMLElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleAttach = (type: 'image' | 'video' | 'document') => {
    setAttachMenu(null);
    const input = document.createElement('input');
    input.type = 'file';
    if (type === 'image')    input.accept = 'image/*';
    else if (type === 'video') input.accept = 'video/*';
    else                     input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar,application/*';
    input.onchange = async (e: any) => {
      const file: File = e.target.files?.[0];
      if (!file || !chatId || !chat) return;
      const toNum = chat.contact_phone || chat.sender_mobile ||
        (chatId.startsWith('meta_') ? chatId.split('_')[1] : chatId.split('@')[0]);
      const toNm = chat.contact_name || chat.sender_name || toNum;
      setUploading(true);
      try {
        const up = await inboxAPI.uploadMedia(file);
        if (!up.data?.success || !up.data?.url) {
          toast.error(up.data?.msg || 'Upload failed'); return;
        }
        const url = up.data.url;
        let resp: any;
        if (type === 'image')       resp = await inboxAPI.sendImage(chatId, url, toNum, toNm, file.name);
        else if (type === 'video')  resp = await inboxAPI.sendVideo(chatId, url, toNum, toNm, file.name);
        else                        resp = await inboxAPI.sendDocument(chatId, url, toNum, toNm, file.name);
        if (resp?.data?.success === false) {
          toast.error(resp.data?.msg || 'Failed to send');
        } else {
          toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} sent!`);
          await qc.refetchQueries({ queryKey: ['messages', chatId] });
          await qc.refetchQueries({ queryKey: ['chats'] });
        }
      } catch (err: any) {
        toast.error(err?.response?.data?.msg || 'Something went wrong');
      } finally {
        setUploading(false);
      }
    };
    input.click();
  };

  const handleSend = () => {
    if (!text.trim() || !chatId || !chat) return;
    if (chatId) socketService.sendTyping(chatId, false);
    let toNumber = chat.contact_phone || chat.sender_mobile;
    if (!toNumber && chatId) {
      if (chatId.startsWith('meta_')) {
        const parts = chatId.split('_'); if (parts.length >= 2) toNumber = parts[1];
      } else if (chatId.includes('_')) {
        // QR chatId format: <instanceNumber>_<senderPhone>_<uid>
        const parts = chatId.split('_'); if (parts.length >= 2) toNumber = parts[1];
      } else {
        toNumber = chatId.split('@')[0];
      }
    }
    if (!toNumber) { toast.error('Cannot determine phone number for this chat'); return; }
    sendMutation.mutate({ chatId, text: text.trim(), toNumber, toName: chat.contact_name || chat.sender_name || toNumber });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    if (chatId && e.target.value.trim()) {
      socketService.sendTyping(chatId, true);
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => socketService.sendTyping(chatId, false), 3000);
    }
  };

  // ── Empty state ──────────────────────────────────────────────────────────────
  if (!chatId) {
    return (
      <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: isDark ? '#111b21' : '#f0f2f5' }}>
        <Box sx={{ width: 130, height: 130, borderRadius: '50%', bgcolor: 'background.paper', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}>
          <ChatIcon sx={{ fontSize: 68, color: '#00a884' }} />
        </Box>
        <Typography variant="h6" sx={{ color: 'text.primary', fontWeight: 400, mb: 0.75 }}>WhatsCRM Inbox</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', maxWidth: 380 }}>
          Select a conversation to start messaging
        </Typography>
      </Box>
    );
  }

  const allMsgs: any[] = msgData?.data?.data?.messages || msgData?.data?.messages || [];
  const messages = allMsgs.filter(m => m.msgContext || !(m.status === 'delivered' || m.status === 'read'));

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* ── Header ── */}
      <Box sx={{ px: 2, py: 1.25, bgcolor: isDark ? '#202c33' : '#f0f2f5', borderBottom: '1px solid', borderBottomColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Avatar src={chat?.profile_pic || chat?.profile} sx={{ width: 42, height: 42, bgcolor: avatarBg(chat?.contact_name || chat?.sender_name), fontWeight: 700 }}>
          {(chat?.contact_name || chat?.sender_name || chat?.contact_phone || chat?.sender_mobile || '?').charAt(0).toUpperCase()}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography fontWeight={600} noWrap sx={{ fontSize: '15.5px', color: 'text.primary' }}>
            {chat?.contact_name || chat?.sender_name || chat?.contact_phone || chat?.sender_mobile || 'Unknown'}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '12.5px' }}>
            {chat?.contact_phone || chat?.sender_mobile}
          </Typography>
        </Box>
        <Tooltip title={showContactInfo ? 'Hide info' : 'Contact info'}>
          <IconButton onClick={onToggleContactInfo} sx={{ color: showContactInfo ? '#00a884' : 'text.secondary' }}>
            <InfoIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title="More"><IconButton sx={{ color: 'text.secondary' }}><MoreIcon /></IconButton></Tooltip>
      </Box>

      {/* ── Messages ── */}
      <Box sx={{
        flex: 1, p: 2, overflowY: 'auto',
        bgcolor: isDark ? '#0b141a' : '#efeae2',
        // WhatsApp-Web style subtle doodle wallpaper
        backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='90' height='90' viewBox='0 0 90 90'><g fill='none' stroke='${isDark ? '%23ffffff' : '%23000000'}' stroke-opacity='0.03' stroke-width='1.2'><circle cx='20' cy='20' r='7'/><path d='M55 12 h16 M63 4 v16'/><path d='M12 60 q10 -12 20 0'/><rect x='55' y='52' width='16' height='16' rx='3'/><path d='M40 78 l6 -10 6 10'/></g></svg>")`,
        backgroundRepeat: 'repeat',
        '&::-webkit-scrollbar': { width: 5 },
        '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(0,0,0,0.18)', borderRadius: 3 },
      }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 1.5 }}>
            <CircularProgress sx={{ color: '#00a884' }} />
            <Typography variant="body2" color="text.secondary">Loading messages…</Typography>
          </Box>
        ) : messages.length === 0 ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', pt: 6 }}>
            <Typography sx={{ bgcolor: isDark ? '#1f2c33' : '#fff', px: 3, py: 1.25, borderRadius: 2, color: 'text.secondary', fontSize: 13, boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }}>
              No messages yet — say hello! 👋
            </Typography>
          </Box>
        ) : (
          <>
            {messages.map((msg: any, i: number) => {
              // WhatsApp alignment: outgoing (us) on the right, incoming (customer)
              // on the left. Prefer the reliable `route` field, then fall back to
              // sentBy. Only a customer/incoming message goes left; everything the
              // business/agent/bot sent goes right.
              const route = String(msg.route || '').toUpperCase();
              const sentBy = String(msg.sentBy || '').toLowerCase();
              const outgoing =
                route === 'OUTGOING' ||
                (route !== 'INCOMING' &&
                  ['user', 'human', 'bot', 'agent', 'admin', 'api'].includes(sentBy) &&
                  sentBy !== 'customer');
              const media = parseMedia(msg);
              const hasText = !!(media.url ? msgText(msg) !== (media.type === 'image' ? '📷 Photo' : media.type === 'video' ? '🎥 Video' : media.type === 'audio' ? '🎵 Voice message' : '📄 Document') : true);
              const prevMsg = messages[i - 1];
              const showDate = i === 0 || new Date(normTs(prevMsg.timestamp)).toDateString() !== new Date(normTs(msg.timestamp)).toDateString();

              return (
                <Box key={msg.id || i}>
                  {showDate && (
                    <Box sx={{ textAlign: 'center', my: 2 }}>
                      <Typography variant="caption" sx={{ bgcolor: isDark ? '#1f2c33' : '#fff', px: 2.5, py: 0.6, borderRadius: 99, color: 'text.secondary', fontSize: '12px', fontWeight: 500, boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }}>
                        {fmtDate(msg.timestamp)}
                      </Typography>
                    </Box>
                  )}
                  <Box sx={{ display: 'flex', justifyContent: outgoing ? 'flex-end' : 'flex-start', mb: 0.5 }}>
                    <Paper elevation={0} sx={{
                      maxWidth: { xs: '85%', sm: '75%', md: '65%' },
                      width: 'fit-content',
                      minWidth: 80,
                      px: 1.25, pt: 0.75, pb: 2.25,
                      bgcolor: outgoing ? (isDark ? '#005c4b' : '#d9fdd3') : (isDark ? '#1f2c33' : '#ffffff'),
                      borderRadius: outgoing ? '8px 8px 8px 8px' : '8px 8px 8px 8px',
                      position: 'relative',
                      boxShadow: '0 1px 0.5px rgba(0,0,0,0.13)',
                      // WhatsApp-style bubble tail
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        top: 0,
                        width: 10,
                        height: 12,
                        [outgoing ? 'right' : 'left']: -7,
                        bgcolor: 'inherit',
                        clipPath: outgoing
                          ? 'polygon(0 0, 100% 0, 0 100%)'
                          : 'polygon(0 0, 100% 0, 100% 100%)',
                      },
                    }}>
                      <MediaBubble media={media} />
                      <Typography variant="body2" sx={{ fontSize: '14.2px', color: 'text.primary', wordBreak: 'break-word', whiteSpace: 'pre-wrap', lineHeight: 1.4, pr: 5.5 }}>
                        {msgText(msg)}
                      </Typography>
                      <Box sx={{ position: 'absolute', bottom: 5, right: 8, display: 'flex', alignItems: 'center', gap: 0.25 }}>
                        <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary' }}>{fmtTime(msg.timestamp)}</Typography>
                        {outgoing && <DoneAllIcon sx={{ fontSize: 15, color: msg.status === 'read' ? '#53bdeb' : '#8696a0' }} />}
                      </Box>
                    </Paper>
                  </Box>
                </Box>
              );
            })}
            <div ref={bottomRef} />
          </>
        )}
      </Box>

      {/* ── Input ── */}
      <Box sx={{ px: 1.5, py: 1.25, bgcolor: isDark ? '#202c33' : '#f0f2f5', display: 'flex', alignItems: 'flex-end', gap: 1 }}>
        <Tooltip title="Emoji"><IconButton sx={{ color: 'text.secondary', mb: 0.25 }}><EmojiIcon /></IconButton></Tooltip>
        <Tooltip title="Attach">
          <IconButton
            onClick={(e) => setAttachMenu(e.currentTarget)}
            disabled={uploading}
            sx={{ color: 'text.secondary', mb: 0.25 }}
          >
            {uploading ? <CircularProgress size={20} sx={{ color: 'text.secondary' }} /> : <AttachIcon />}
          </IconButton>
        </Tooltip>

        {/* Attach menu */}
        <Menu anchorEl={attachMenu} open={Boolean(attachMenu)} onClose={() => setAttachMenu(null)}
          slotProps={{ paper: { sx: { borderRadius: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.12)' } } }}>
          <MenuItem onClick={() => handleAttach('image')} sx={{ gap: 1.5, fontSize: 14 }}>
            <ImageIcon sx={{ fontSize: 20, color: '#00a884' }} /> Image
          </MenuItem>
          <MenuItem onClick={() => handleAttach('video')} sx={{ gap: 1.5, fontSize: 14 }}>
            <VideoIcon sx={{ fontSize: 20, color: '#0084ff' }} /> Video
          </MenuItem>
          <MenuItem onClick={() => handleAttach('document')} sx={{ gap: 1.5, fontSize: 14 }}>
            <DocIcon sx={{ fontSize: 20, color: '#f57c00' }} /> Document
          </MenuItem>
        </Menu>
        <TextField
          fullWidth multiline maxRows={6} size="small"
          placeholder="Type a message"
          value={text} onChange={handleChange} onKeyDown={handleKeyDown}
          disabled={sendMutation.isPending}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '10px', bgcolor: 'background.paper', fontSize: '15px',
              '& fieldset': { border: 'none' },
            },
          }}
        />
        {text.trim() ? (
          <Tooltip title="Send">
            <span>
              <IconButton onClick={handleSend} disabled={sendMutation.isPending}
                sx={{ bgcolor: '#00a884', color: '#fff', mb: 0.25, '&:hover': { bgcolor: '#008069' }, '&:disabled': { bgcolor: '#d0d0d0' } }}>
                {sendMutation.isPending ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : <SendIcon />}
              </IconButton>
            </span>
          </Tooltip>
        ) : (
          <Tooltip title="Voice"><IconButton sx={{ color: 'text.secondary', mb: 0.25 }}><MicIcon /></IconButton></Tooltip>
        )}
      </Box>
    </Box>
  );
};

export default ChatWindow;
