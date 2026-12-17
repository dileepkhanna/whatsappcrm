import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Box, Typography, Paper } from '@mui/material';
import MessageIcon from '@mui/icons-material/Message';

interface TextMessageNodeData {
  message?: string;
  variables?: Record<string, string>;
}

/**
 * Text Message Node - Sends text messages to users
 * Displays message content and supports variable placeholders
 */
const TextMessageNode = ({ data, selected }: NodeProps<TextMessageNodeData>) => {
  const message = data.message || 'No message configured';
  const truncatedMessage = message.length > 50 ? `${message.substring(0, 50)}...` : message;

  return (
    <Paper
      elevation={selected ? 8 : 2}
      sx={{
        minWidth: 200,
        maxWidth: 300,
        border: selected ? '2px solid' : '1px solid',
        borderColor: selected ? 'primary.main' : 'divider',
        borderRadius: 2,
        overflow: 'hidden',
        transition: 'all 0.2s',
        '&:hover': {
          boxShadow: 4,
        },
      }}
    >
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Top}
        style={{
          width: 12,
          height: 12,
          background: '#1976d2',
          border: '2px solid white',
        }}
      />

      {/* Node Header */}
      <Box
        sx={{
          bgcolor: 'primary.main',
          color: 'white',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <MessageIcon sx={{ fontSize: 20 }} />
        <Typography variant="subtitle2" fontWeight={600}>
          Text Message
        </Typography>
      </Box>

      {/* Node Content */}
      <Box sx={{ p: 2 }}>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {truncatedMessage}
        </Typography>

        {data.variables && Object.keys(data.variables).length > 0 && (
          <Box sx={{ mt: 1 }}>
            <Typography variant="caption" color="text.disabled">
              Variables: {Object.keys(data.variables).length}
            </Typography>
          </Box>
        )}
      </Box>

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          width: 12,
          height: 12,
          background: '#1976d2',
          border: '2px solid white',
        }}
      />
    </Paper>
  );
};

export default memo(TextMessageNode);
