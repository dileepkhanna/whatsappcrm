import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Box, Typography, Paper, Chip } from '@mui/material';
import CloudSyncIcon from '@mui/icons-material/CloudSync';

interface ApiCallNodeData {
  url?: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: any;
  saveResponseAs?: string;
}

/**
 * API Call Node - Integrates with external APIs
 * Makes HTTP requests and stores responses
 */
const ApiCallNode = ({ data, selected }: NodeProps<ApiCallNodeData>) => {
  const url = data.url || 'No URL configured';
  const method = data.method || 'GET';
  const truncatedUrl = url.length > 50 ? `${url.substring(0, 50)}...` : url;

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET':
        return 'info';
      case 'POST':
        return 'success';
      case 'PUT':
        return 'warning';
      case 'DELETE':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <Paper
      elevation={selected ? 8 : 2}
      sx={{
        minWidth: 200,
        maxWidth: 300,
        border: selected ? '2px solid' : '1px solid',
        borderColor: selected ? 'secondary.main' : 'divider',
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
          background: '#9c27b0',
          border: '2px solid white',
        }}
      />

      {/* Node Header */}
      <Box
        sx={{
          bgcolor: 'secondary.main',
          color: 'white',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <CloudSyncIcon sx={{ fontSize: 20 }} />
        <Typography variant="subtitle2" fontWeight={600}>
          API Call
        </Typography>
      </Box>

      {/* Node Content */}
      <Box sx={{ p: 2 }}>
        <Box sx={{ mb: 1.5 }}>
          <Chip
            label={method}
            size="small"
            color={getMethodColor(method) as any}
            sx={{ fontWeight: 600, fontSize: '0.7rem' }}
          />
        </Box>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            fontFamily: 'monospace',
            fontSize: '0.7rem',
            mb: 1,
          }}
        >
          {truncatedUrl}
        </Typography>

        {data.saveResponseAs && (
          <Box>
            <Typography variant="caption" color="text.disabled">
              Save response as: {data.saveResponseAs}
            </Typography>
          </Box>
        )}

        {data.headers && Object.keys(data.headers).length > 0 && (
          <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.5 }}>
            Headers: {Object.keys(data.headers).length}
          </Typography>
        )}
      </Box>

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          width: 12,
          height: 12,
          background: '#9c27b0',
          border: '2px solid white',
        }}
      />
    </Paper>
  );
};

export default memo(ApiCallNode);
