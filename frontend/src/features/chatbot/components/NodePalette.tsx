/**
 * NodePalette Component
 * 
 * Left sidebar displaying draggable node types that can be added to the canvas
 * 
 * Features:
 * - Visual representation of each node type
 * - Drag and drop to canvas functionality
 * - Descriptive labels and icons
 * - Organized by category
 */

import { DragEvent } from 'react';
import {
  Box,
  Paper,
  Typography,
  Tooltip,
  Divider,
} from '@mui/material';
import {
  Message as MessageIcon,
  QuestionAnswer as QuestionIcon,
  CallSplit as ConditionalIcon,
  HourglassEmpty as DelayIcon,
  Image as MediaIcon,
  Api as ApiIcon,
  TransferWithinAStation as TransferIcon,
} from '@mui/icons-material';
import { NodeType } from '../types/node.types';

interface PaletteNode {
  type: NodeType;
  label: string;
  description: string;
  icon: JSX.Element;
  color: string;
}

// Define available node types for the palette
const paletteNodes: PaletteNode[] = [
  {
    type: 'text',
    label: 'Text Message',
    description: 'Send a text message to the user',
    icon: <MessageIcon />,
    color: '#4CAF50',
  },
  {
    type: 'question',
    label: 'Question',
    description: 'Ask a question and collect user input',
    icon: <QuestionIcon />,
    color: '#2196F3',
  },
  {
    type: 'conditional',
    label: 'Conditional',
    description: 'Branch flow based on conditions',
    icon: <ConditionalIcon />,
    color: '#FF9800',
  },
  {
    type: 'delay',
    label: 'Delay',
    description: 'Wait for a specified duration',
    icon: <DelayIcon />,
    color: '#9C27B0',
  },
  {
    type: 'media',
    label: 'Media',
    description: 'Send images, videos, or documents',
    icon: <MediaIcon />,
    color: '#F44336',
  },
  {
    type: 'api',
    label: 'API Call',
    description: 'Make external API requests',
    icon: <ApiIcon />,
    color: '#00BCD4',
  },
  {
    type: 'transfer',
    label: 'Transfer',
    description: 'Transfer conversation to an agent',
    icon: <TransferIcon />,
    color: '#795548',
  },
];

const NodePalette = () => {
  // Handle drag start - store node type in dataTransfer
  const onDragStart = (event: DragEvent<HTMLDivElement>, nodeType: NodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <Paper
      elevation={2}
      sx={{
        width: 280,
        height: '100%',
        overflow: 'auto',
        backgroundColor: 'background.paper',
        borderRight: '1px solid',
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <Box sx={{ p: 2, pb: 1.5 }}>
        <Typography variant="h6" fontWeight="bold" gutterBottom>
          Node Palette
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Drag nodes onto the canvas to build your flow
        </Typography>
      </Box>

      <Divider />

      {/* Node list */}
      <Box sx={{ p: 2, flexGrow: 1 }}>
        {paletteNodes.map((node) => (
          <Tooltip
            key={node.type}
            title={node.description}
            placement="right"
            arrow
          >
            <Paper
              draggable
              onDragStart={(e) => onDragStart(e, node.type)}
              elevation={1}
              sx={{
                p: 1.5,
                mb: 1.5,
                cursor: 'grab',
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                border: `2px solid ${node.color}`,
                borderRadius: 1.5,
                transition: 'all 0.2s ease-in-out',
                '&:hover': {
                  transform: 'translateX(4px)',
                  boxShadow: 2,
                  backgroundColor: `${node.color}08`,
                },
                '&:active': {
                  cursor: 'grabbing',
                  transform: 'scale(0.98)',
                },
              }}
            >
              {/* Node icon */}
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 1,
                  backgroundColor: `${node.color}15`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: node.color,
                  flexShrink: 0,
                }}
              >
                {node.icon}
              </Box>

              {/* Node label */}
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography
                  variant="body2"
                  fontWeight="medium"
                  noWrap
                  sx={{ color: 'text.primary' }}
                >
                  {node.label}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    lineHeight: 1.3,
                  }}
                >
                  {node.description}
                </Typography>
              </Box>
            </Paper>
          </Tooltip>
        ))}
      </Box>

      {/* Help text at bottom */}
      <Divider />
      <Box sx={{ p: 2, backgroundColor: 'action.hover' }}>
        <Typography variant="caption" color="text.secondary" display="block">
          <strong>Tip:</strong> Click and drag any node type to the canvas to add it to your flow.
        </Typography>
      </Box>
    </Paper>
  );
};

export default NodePalette;
