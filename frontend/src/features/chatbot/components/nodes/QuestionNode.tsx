import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Box, Typography, Paper, Chip } from '@mui/material';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';

interface QuestionNodeData {
  question?: string;
  responseType?: 'text' | 'number' | 'choice';
  options?: string[];
  saveAs?: string;
}

/**
 * Question Node - Collects user input
 * Asks questions and stores responses in variables
 */
const QuestionNode = ({ data, selected }: NodeProps<QuestionNodeData>) => {
  const question = data.question || 'No question configured';
  const responseType = data.responseType || 'text';
  const truncatedQuestion = question.length > 50 ? `${question.substring(0, 50)}...` : question;

  const getResponseTypeLabel = () => {
    switch (responseType) {
      case 'text':
        return 'Text';
      case 'number':
        return 'Number';
      case 'choice':
        return `Choice (${data.options?.length || 0} options)`;
      default:
        return 'Text';
    }
  };

  return (
    <Paper
      elevation={selected ? 8 : 2}
      sx={{
        minWidth: 200,
        maxWidth: 300,
        border: selected ? '2px solid' : '1px solid',
        borderColor: selected ? 'success.main' : 'divider',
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
          background: '#2e7d32',
          border: '2px solid white',
        }}
      />

      {/* Node Header */}
      <Box
        sx={{
          bgcolor: 'success.main',
          color: 'white',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <HelpOutlineIcon sx={{ fontSize: 20 }} />
        <Typography variant="subtitle2" fontWeight={600}>
          Question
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
            mb: 1,
          }}
        >
          {truncatedQuestion}
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Chip
            label={getResponseTypeLabel()}
            size="small"
            color="success"
            variant="outlined"
            sx={{ width: 'fit-content' }}
          />

          {data.saveAs && (
            <Typography variant="caption" color="text.disabled">
              Save as: {data.saveAs}
            </Typography>
          )}
        </Box>
      </Box>

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          width: 12,
          height: 12,
          background: '#2e7d32',
          border: '2px solid white',
        }}
      />
    </Paper>
  );
};

export default memo(QuestionNode);
