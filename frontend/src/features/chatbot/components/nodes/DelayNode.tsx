import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Box, Typography, Paper } from '@mui/material';
import ScheduleIcon from '@mui/icons-material/Schedule';

interface DelayNodeData {
  duration?: number;
  unit?: 'seconds' | 'minutes' | 'hours' | 'days';
}

/**
 * Delay Node - Implements time-based pauses in the flow
 * Waits for a specified duration before continuing
 */
const DelayNode = ({ data, selected }: NodeProps<DelayNodeData>) => {
  const duration = data.duration || 0;
  const unit = data.unit || 'seconds';

  const getDelayText = () => {
    if (duration === 0) return 'No delay set';
    return `Wait ${duration} ${unit}`;
  };

  return (
    <Paper
      elevation={selected ? 8 : 2}
      sx={{
        minWidth: 180,
        maxWidth: 250,
        border: selected ? '2px solid' : '1px solid',
        borderColor: selected ? 'info.main' : 'divider',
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
          background: '#0288d1',
          border: '2px solid white',
        }}
      />

      {/* Node Header */}
      <Box
        sx={{
          bgcolor: 'info.main',
          color: 'white',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <ScheduleIcon sx={{ fontSize: 20 }} />
        <Typography variant="subtitle2" fontWeight={600}>
          Delay
        </Typography>
      </Box>

      {/* Node Content */}
      <Box
        sx={{
          p: 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <Typography
          variant="h6"
          color="info.main"
          fontWeight={700}
          sx={{ fontSize: '1.5rem' }}
        >
          {duration > 0 ? duration : '—'}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          textTransform="uppercase"
          sx={{ fontSize: '0.7rem', fontWeight: 600 }}
        >
          {unit}
        </Typography>
        <Typography
          variant="caption"
          color="text.disabled"
          sx={{ mt: 0.5 }}
        >
          {getDelayText()}
        </Typography>
      </Box>

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          width: 12,
          height: 12,
          background: '#0288d1',
          border: '2px solid white',
        }}
      />
    </Paper>
  );
};

export default memo(DelayNode);
