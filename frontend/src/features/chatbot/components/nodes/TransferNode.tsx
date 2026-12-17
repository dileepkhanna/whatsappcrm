import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Box, Typography, Paper } from '@mui/material';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';

interface TransferNodeData {
  agentName?: string;
  department?: string;
  message?: string;
}

/**
 * Transfer Node - Transfers conversation to a human agent
 * Ends automated flow and routes to live support
 */
const TransferNode = ({ data, selected }: NodeProps<TransferNodeData>) => {
  const agentName = data.agentName || 'Any available agent';
  const department = data.department || 'General Support';
  const message = data.message || 'Transferring to agent...';

  return (
    <Paper
      elevation={selected ? 8 : 2}
      sx={{
        minWidth: 200,
        maxWidth: 300,
        border: selected ? '2px solid' : '1px solid',
        borderColor: selected ? 'error.main' : 'divider',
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
          background: '#d32f2f',
          border: '2px solid white',
        }}
      />

      {/* Node Header */}
      <Box
        sx={{
          bgcolor: 'error.main',
          color: 'white',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <SupportAgentIcon sx={{ fontSize: 20 }} />
        <Typography variant="subtitle2" fontWeight={600}>
          Transfer to Agent
        </Typography>
      </Box>

      {/* Node Content */}
      <Box sx={{ p: 2 }}>
        <Box sx={{ mb: 1.5 }}>
          <Typography
            variant="caption"
            color="text.disabled"
            sx={{ display: 'block', mb: 0.5 }}
          >
            Department:
          </Typography>
          <Typography variant="body2" color="text.primary" fontWeight={500}>
            {department}
          </Typography>
        </Box>

        <Box sx={{ mb: 1.5 }}>
          <Typography
            variant="caption"
            color="text.disabled"
            sx={{ display: 'block', mb: 0.5 }}
          >
            Agent:
          </Typography>
          <Typography variant="body2" color="text.primary">
            {agentName}
          </Typography>
        </Box>

        {message && (
          <Box>
            <Typography
              variant="caption"
              color="text.disabled"
              sx={{ display: 'block', mb: 0.5 }}
            >
              Transfer message:
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontSize: '0.75rem',
                fontStyle: 'italic',
              }}
            >
              "{message}"
            </Typography>
          </Box>
        )}
      </Box>

      {/* No output handle - this is a terminal node */}
    </Paper>
  );
};

export default memo(TransferNode);
