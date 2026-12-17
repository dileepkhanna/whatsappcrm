import { useState, KeyboardEvent } from 'react';
import {
  Box,
  Paper,
  TextField,
  IconButton,
  CircularProgress,
  Menu,
  MenuItem,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import EmojiEmotionsIcon from '@mui/icons-material/EmojiEmotions';
import ImageIcon from '@mui/icons-material/Image';
import VideocamIcon from '@mui/icons-material/Videocam';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import { useMutation } from '@tanstack/react-query';
import { inboxAPI } from '../../../api/inbox.service';
import toast from 'react-hot-toast';

interface MessageInputProps {
  chatId: string;
  onMessageSent: () => void;
}

const MessageInput = ({ chatId, onMessageSent }: MessageInputProps) => {
  const [message, setMessage] = useState('');
  const [attachMenuAnchor, setAttachMenuAnchor] = useState<null | HTMLElement>(null);

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: (data: { chatId: string; message: string }) =>
      inboxAPI.sendMessage(data),
    onSuccess: () => {
      setMessage('');
      onMessageSent();
      toast.success('Message sent!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to send message');
    },
  });

  // Send media mutation
  const sendMediaMutation = useMutation({
    mutationFn: (data: FormData) => inboxAPI.sendMedia(data),
    onSuccess: () => {
      onMessageSent();
      toast.success('Media sent!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to send media');
    },
  });

  const handleSendMessage = () => {
    if (!message.trim()) return;

    sendMessageMutation.mutate({
      chatId,
      message: message.trim(),
    });
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileSelect = (type: 'image' | 'video' | 'document') => {
    const input = document.createElement('input');
    input.type = 'file';

    switch (type) {
      case 'image':
        input.accept = 'image/*';
        break;
      case 'video':
        input.accept = 'video/*';
        break;
      case 'document':
        input.accept = '*';
        break;
    }

    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('chatId', chatId);
        formData.append('mediaType', type);

        sendMediaMutation.mutate(formData);
      }
    };

    input.click();
    setAttachMenuAnchor(null);
  };

  const isLoading = sendMessageMutation.isPending || sendMediaMutation.isPending;

  return (
    <Paper
      elevation={3}
      sx={{
        p: 1.5,
        display: 'flex',
        alignItems: 'flex-end',
        gap: 1,
        borderRadius: 0,
      }}
    >
      {/* Emoji Button */}
      <IconButton size="small" color="default">
        <EmojiEmotionsIcon />
      </IconButton>

      {/* Attach Button */}
      <IconButton
        size="small"
        color="default"
        onClick={(e) => setAttachMenuAnchor(e.currentTarget)}
      >
        <AttachFileIcon />
      </IconButton>

      {/* Attach Menu */}
      <Menu
        anchorEl={attachMenuAnchor}
        open={Boolean(attachMenuAnchor)}
        onClose={() => setAttachMenuAnchor(null)}
      >
        <MenuItem onClick={() => handleFileSelect('image')}>
          <ImageIcon sx={{ mr: 1 }} /> Image
        </MenuItem>
        <MenuItem onClick={() => handleFileSelect('video')}>
          <VideocamIcon sx={{ mr: 1 }} /> Video
        </MenuItem>
        <MenuItem onClick={() => handleFileSelect('document')}>
          <InsertDriveFileIcon sx={{ mr: 1 }} /> Document
        </MenuItem>
      </Menu>

      {/* Message Input */}
      <TextField
        fullWidth
        multiline
        maxRows={4}
        placeholder="Type a message..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyPress={handleKeyPress}
        disabled={isLoading}
        sx={{
          '& .MuiOutlinedInput-root': {
            borderRadius: 3,
            bgcolor: 'background.paper',
          },
        }}
      />

      {/* Send Button */}
      <IconButton
        color="primary"
        onClick={handleSendMessage}
        disabled={!message.trim() || isLoading}
        sx={{
          bgcolor: 'primary.main',
          color: 'white',
          '&:hover': {
            bgcolor: 'primary.dark',
          },
          '&.Mui-disabled': {
            bgcolor: 'grey.300',
          },
        }}
      >
        {isLoading ? (
          <CircularProgress size={24} color="inherit" />
        ) : (
          <SendIcon />
        )}
      </IconButton>
    </Paper>
  );
};

export default MessageInput;
