import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Box, Typography, Paper, Chip } from '@mui/material';
import ImageIcon from '@mui/icons-material/Image';
import VideocamIcon from '@mui/icons-material/Videocam';
import DescriptionIcon from '@mui/icons-material/Description';

interface MediaNodeData {
  mediaType?: 'image' | 'video' | 'document';
  mediaUrl?: string;
  caption?: string;
  fileName?: string;
}

/**
 * Media Node - Sends media files (images, videos, documents)
 * Displays media type and optional caption
 */
const MediaNode = ({ data, selected }: NodeProps<MediaNodeData>) => {
  const mediaType = data.mediaType || 'image';
  const caption = data.caption || '';
  const fileName = data.fileName || 'No file selected';
  const truncatedCaption = caption.length > 40 ? `${caption.substring(0, 40)}...` : caption;

  const getMediaIcon = () => {
    switch (mediaType) {
      case 'image':
        return <ImageIcon sx={{ fontSize: 20 }} />;
      case 'video':
        return <VideocamIcon sx={{ fontSize: 20 }} />;
      case 'document':
        return <DescriptionIcon sx={{ fontSize: 20 }} />;
      default:
        return <ImageIcon sx={{ fontSize: 20 }} />;
    }
  };

  const getMediaColor = () => {
    switch (mediaType) {
      case 'image':
        return '#9c27b0'; // purple
      case 'video':
        return '#f50057'; // pink
      case 'document':
        return '#673ab7'; // deep purple
      default:
        return '#9c27b0';
    }
  };

  return (
    <Paper
      elevation={selected ? 8 : 2}
      sx={{
        minWidth: 200,
        maxWidth: 300,
        border: selected ? '2px solid' : '1px solid',
        borderColor: selected ? getMediaColor() : 'divider',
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
          background: getMediaColor(),
          border: '2px solid white',
        }}
      />

      {/* Node Header */}
      <Box
        sx={{
          bgcolor: getMediaColor(),
          color: 'white',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        {getMediaIcon()}
        <Typography variant="subtitle2" fontWeight={600}>
          Media Message
        </Typography>
      </Box>

      {/* Node Content */}
      <Box sx={{ p: 2 }}>
        <Chip
          label={mediaType.toUpperCase()}
          size="small"
          sx={{
            bgcolor: `${getMediaColor()}20`,
            color: getMediaColor(),
            fontWeight: 600,
            mb: 1,
          }}
        />

        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            display: 'block',
            mb: 1,
            wordBreak: 'break-word',
          }}
        >
          {fileName}
        </Typography>

        {caption && (
          <>
            <Typography
              variant="caption"
              color="text.disabled"
              sx={{ display: 'block', mb: 0.5 }}
            >
              Caption:
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontSize: '0.75rem',
              }}
            >
              {truncatedCaption}
            </Typography>
          </>
        )}
      </Box>

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          width: 12,
          height: 12,
          background: getMediaColor(),
          border: '2px solid white',
        }}
      />
    </Paper>
  );
};

export default memo(MediaNode);
