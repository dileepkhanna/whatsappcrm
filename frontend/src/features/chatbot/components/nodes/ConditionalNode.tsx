import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Box, Typography, Paper, Chip } from '@mui/material';
import AccountTreeIcon from '@mui/icons-material/AccountTree';

interface ConditionalNodeData {
  condition?: {
    variable: string;
    operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than';
    value: any;
  };
}

/**
 * Conditional Node - Implements if/else branching logic
 * Routes conversation flow based on conditions
 */
const ConditionalNode = ({ data, selected }: NodeProps<ConditionalNodeData>) => {
  const condition = data.condition;

  const getOperatorLabel = (operator?: string) => {
    switch (operator) {
      case 'equals':
        return '=';
      case 'not_equals':
        return '≠';
      case 'contains':
        return '⊃';
      case 'greater_than':
        return '>';
      case 'less_than':
        return '<';
      default:
        return '?';
    }
  };

  const conditionText = condition
    ? `${condition.variable} ${getOperatorLabel(condition.operator)} ${condition.value}`
    : 'No condition set';

  return (
    <Paper
      elevation={selected ? 8 : 2}
      sx={{
        minWidth: 200,
        maxWidth: 300,
        border: selected ? '2px solid' : '1px solid',
        borderColor: selected ? 'warning.main' : 'divider',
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
          background: '#ed6c02',
          border: '2px solid white',
        }}
      />

      {/* Node Header */}
      <Box
        sx={{
          bgcolor: 'warning.main',
          color: 'white',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <AccountTreeIcon sx={{ fontSize: 20 }} />
        <Typography variant="subtitle2" fontWeight={600}>
          Conditional Branch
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
            mb: 1.5,
            fontFamily: 'monospace',
            fontSize: '0.75rem',
          }}
        >
          {conditionText}
        </Typography>

        <Box sx={{ display: 'flex', gap: 1 }}>
          <Chip
            label="TRUE"
            size="small"
            color="success"
            variant="outlined"
            sx={{ fontSize: '0.7rem' }}
          />
          <Chip
            label="FALSE"
            size="small"
            color="error"
            variant="outlined"
            sx={{ fontSize: '0.7rem' }}
          />
        </Box>
      </Box>

      {/* Output Handles - Left for True, Right for False */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="true"
        style={{
          width: 12,
          height: 12,
          background: '#2e7d32',
          border: '2px solid white',
          left: '30%',
        }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="false"
        style={{
          width: 12,
          height: 12,
          background: '#d32f2f',
          border: '2px solid white',
          left: '70%',
        }}
      />
    </Paper>
  );
};

export default memo(ConditionalNode);
