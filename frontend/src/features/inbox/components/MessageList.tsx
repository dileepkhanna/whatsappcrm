import { Box, Typography, Paper, Avatar, IconButton, Tooltip, useTheme } from '@mui/material';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import DoneIcon from '@mui/icons-material/Done';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import DownloadIcon from '@mui/icons-material/Download';
import { format } from 'date-fns';

interface Message {
  id: string;
  text: string;
  timestamp: string;
  fromMe: boolean;
  status?: 'pending' | 'sent' | 'delivered' | 'read';
  mediaUrl?: string;
  mediaType?: 'image' | 'video' | 'document' | 'audio';
  fileName?: string;
}

interface MessageListProps {
  messages: Message[];
}

const MessageList = ({ messages }: MessageListProps) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const handleDownload = (url: string, filename?: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || 'download';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderMessageStatus = (status?: string) => {
    switch (status) {
      case 'pending':
        return <AccessTimeIcon sx={{ fontSize: 14, color: 'grey.400' }} />;
      case 'sent':
        return <DoneIcon sx={{ fontSize: 14, color: 'grey.400' }} />;
      case 'delivered':
        return <DoneAllIcon sx={{ fontSize: 14, color: 'grey.400' }} />;
      case 'read':
        return <DoneAllIcon sx={{ fontSize: 14, color: 'primary.main' }} />;
      default:
        return null;
    }
  };

  const renderMedia = (message: Message) => {
    if (!message.mediaUrl) return null;

    switch (message.mediaType) {
      case 'image':
        return (
          <Box sx={{ position: 'relative', mb: 1 }}>
            <Box
              component="img"
              src={message.mediaUrl}
              alt="Image"
              sx={{
                maxWidth: '100%',
                maxHeight: 300,
                borderRadius: 1,
                cursor: 'pointer',
                display: 'block',
              }}
            />
            <IconButton
              size="small"
              onClick={() => handleDownload(message.mediaUrl!, message.fileName || 'image.jpg')}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                bgcolor: 'rgba(0,0,0,0.6)',
                color: 'white',
                '&:hover': {
                  bgcolor: 'rgba(0,0,0,0.8)',
                },
              }}
            >
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Box>
        );
      case 'video':
        return (
          <Box sx={{ position: 'relative', mb: 1 }}>
            <Box
              component="video"
              src={message.mediaUrl}
              controls
              sx={{
                maxWidth: '100%',
                maxHeight: 300,
                borderRadius: 1,
                display: 'block',
              }}
            />
            <IconButton
              size="small"
              onClick={() => handleDownload(message.mediaUrl!, message.fileName || 'video.mp4')}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                bgcolor: 'rgba(0,0,0,0.6)',
                color: 'white',
                '&:hover': {
                  bgcolor: 'rgba(0,0,0,0.8)',
                },
              }}
            >
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Box>
        );
      case 'document':
        return (
          <Paper
            sx={{
              p: 1.5,
              mb: 1,
              bgcolor: 'rgba(0,0,0,0.05)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 0 }}>
              <Typography variant="body2" fontWeight={500} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                📄 {message.fileName || 'Document'}
              </Typography>
            </Box>
            <IconButton
              size="small"
              onClick={() => handleDownload(message.mediaUrl!, message.fileName || 'document')}
              sx={{
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': {
                  bgcolor: 'primary.dark',
                },
                flexShrink: 0,
              }}
            >
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Paper>
        );
      case 'audio':
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Box
              component="audio"
              src={message.mediaUrl}
              controls
              sx={{ flex: 1 }}
            />
            <IconButton
              size="small"
              onClick={() => handleDownload(message.mediaUrl!, message.fileName || 'audio.mp3')}
              sx={{
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': {
                  bgcolor: 'primary.dark',
                },
              }}
            >
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Box>
        );
      default:
        return null;
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {messages.map((message) => (
        <Box
          key={message.id}
          sx={{
            display: 'flex',
            justifyContent: message.fromMe ? 'flex-end' : 'flex-start',
            mb: 1,
          }}
        >
          {!message.fromMe && (
            <Avatar
              sx={{ width: 32, height: 32, mr: 1, alignSelf: 'flex-end' }}
            >
              U
            </Avatar>
          )}

          <Paper
            elevation={1}
            sx={{
              p: 1.5,
              maxWidth: '65%',
              bgcolor: message.fromMe ? (isDark ? '#005c4b' : '#dcf8c6') : (isDark ? '#1f2c33' : 'white'),
              borderRadius: message.fromMe
                ? '8px 8px 0 8px'
                : '8px 8px 8px 0',
              position: 'relative',
            }}
          >
            {renderMedia(message)}

            {message.text && (
              <Typography
                variant="body2"
                sx={{
                  wordBreak: 'break-word',
                  whiteSpace: 'pre-wrap',
                  mb: 0.5,
                }}
              >
                {message.text}
              </Typography>
            )}

            <Box
              sx={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 0.5,
                mt: 0.5,
              }}
            >
              <Typography variant="caption" color="text.secondary">
                {format(new Date(message.timestamp), 'HH:mm')}
              </Typography>
              {message.fromMe && renderMessageStatus(message.status)}
            </Box>
          </Paper>
        </Box>
      ))}
    </Box>
  );
};

export default MessageList;
