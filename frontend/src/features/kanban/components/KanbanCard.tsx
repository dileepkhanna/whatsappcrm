import { Card, CardContent, Box, Avatar, Typography, Badge, Chip } from '@mui/material';
import { Chat as ChatIcon } from '@mui/icons-material';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import type { KanbanChat } from '../../../api/kanban.service';

interface KanbanCardProps {
  chat: KanbanChat;
}

const AVATAR_COLORS = ['#00a884', '#25d366', '#128c7e', '#0084ff', '#e91e63', '#9c27b0', '#ff9800'];
const avatarColor = (name?: string) => AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];

const getInitials = (name?: string) => (name ? name.charAt(0).toUpperCase() : '?');

const formatTime = (dateString: string) => {
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  } catch {
    return '';
  }
};

// last_message may arrive as an object (backend parsed it) or a JSON string.
const parseLastMessage = (raw: any): string => {
  try {
    if (!raw) return 'No messages yet';
    const p = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const ctx = p?.msgContext || p;
    if (ctx?.text?.body) return ctx.text.body;
    if (typeof ctx?.text === 'string') return ctx.text;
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
    return typeof raw === 'string' ? raw.substring(0, 60) : 'No messages yet';
  }
};

const KanbanCard = ({ chat }: KanbanCardProps) => {
  const navigate = useNavigate();

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: String(chat.id),
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const openChat = () => navigate(`/user/inbox?chat=${encodeURIComponent(chat.chat_id)}`);

  return (
    <Card
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      elevation={0}
      sx={{
        cursor: isDragging ? 'grabbing' : 'grab',
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        '&:hover': { boxShadow: 3 },
        transition: 'box-shadow 0.2s',
        touchAction: 'none',
      }}
    >
      <CardContent sx={{ p: 1.75, '&:last-child': { pb: 1.75 } }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25, mb: 1 }}>
          <Badge
            badgeContent={chat.unread_count}
            color="error"
            sx={{ '& .MuiBadge-badge': { fontSize: '10px', height: 18, minWidth: 18, fontWeight: 700 } }}
          >
            <Avatar sx={{ width: 38, height: 38, bgcolor: avatarColor(chat.sender_name), fontWeight: 600, fontSize: '15px' }}>
              {getInitials(chat.sender_name)}
            </Avatar>
          </Badge>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" fontWeight={chat.unread_count > 0 ? 700 : 600} noWrap sx={{ fontSize: '14px' }}>
              {chat.sender_name || chat.sender_mobile}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '11px' }}>
              {chat.sender_mobile}
            </Typography>
          </Box>
          {chat.origin && (
            <Chip
              label={String(chat.origin).toUpperCase()}
              size="small"
              sx={{ height: 18, fontSize: '9px', fontWeight: 700 }}
            />
          )}
        </Box>

        {/* Last message */}
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            fontSize: '12.5px',
            mb: 1.25,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            lineHeight: 1.4,
          }}
        >
          {parseLastMessage(chat.last_message)}
        </Typography>

        {/* Footer */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="caption" color="text.disabled" sx={{ fontSize: '11px' }}>
            {formatTime(chat.updatedAt)}
          </Typography>
          <Chip
            icon={<ChatIcon sx={{ fontSize: 14 }} />}
            label="Open"
            size="small"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              openChat();
            }}
            sx={{ height: 22, fontSize: '11px', fontWeight: 600, cursor: 'pointer', '& .MuiChip-icon': { fontSize: 14, ml: 0.5 } }}
          />
        </Box>
      </CardContent>
    </Card>
  );
};

export default KanbanCard;
