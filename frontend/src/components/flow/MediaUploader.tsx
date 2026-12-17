import { useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  Typography,
  LinearProgress,
  Tooltip,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  Delete as DeleteIcon,
  Image as ImageIcon,
  VideoLibrary as VideoIcon,
  AudioFile as AudioIcon,
  Description as DocumentIcon,
} from '@mui/icons-material';

interface MediaUploaderProps {
  value?: MediaFile | null;
  onChange: (file: MediaFile | null) => void;
  accept?: string;
  maxSize?: number; // in MB
  label?: string;
}

export interface MediaFile {
  name: string;
  type: string;
  size: number;
  url: string;
  preview?: string;
}

const MEDIA_TYPES = {
  image: {
    icon: <ImageIcon />,
    color: '#4caf50',
    accept: 'image/*',
    label: 'Image'
  },
  video: {
    icon: <VideoIcon />,
    color: '#2196f3',
    accept: 'video/*',
    label: 'Video'
  },
  audio: {
    icon: <AudioIcon />,
    color: '#ff9800',
    accept: 'audio/*',
    label: 'Audio'
  },
  document: {
    icon: <DocumentIcon />,
    color: '#9c27b0',
    accept: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt',
    label: 'Document'
  },
};

export const MediaUploader = ({
  value,
  onChange,
  accept = 'image/*,video/*,audio/*,.pdf,.doc,.docx',
  maxSize = 10, // 10MB default
  label = 'Upload Media'
}: MediaUploaderProps) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const getMediaType = (mimeType: string): keyof typeof MEDIA_TYPES => {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    return 'document';
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Reset error
    setError(null);

    // Check file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxSize) {
      setError(`File size exceeds ${maxSize}MB limit`);
      return;
    }

    // Simulate upload (replace with actual upload to your server)
    setUploading(true);
    setProgress(0);

    try {
      // Create preview for images
      let preview: string | undefined;
      if (file.type.startsWith('image/')) {
        preview = URL.createObjectURL(file);
      }

      // Simulate upload progress
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return prev + 10;
        });
      }, 200);

      // Wait for "upload" to complete
      await new Promise(resolve => setTimeout(resolve, 2000));

      // In real implementation, you would upload to server and get back a URL
      // const formData = new FormData();
      // formData.append('file', file);
      // const response = await axios.post('/api/upload', formData);
      // const url = response.data.url;

      // For now, use object URL
      const url = URL.createObjectURL(file);

      const mediaFile: MediaFile = {
        name: file.name,
        type: file.type,
        size: file.size,
        url,
        preview,
      };

      onChange(mediaFile);
    } catch (err) {
      setError('Upload failed. Please try again.');
      console.error('Upload error:', err);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleRemove = () => {
    onChange(null);
    setError(null);
  };

  const mediaType = value ? getMediaType(value.type) : null;
  const mediaConfig = mediaType ? MEDIA_TYPES[mediaType] : null;

  return (
    <Box>
      <Typography variant="caption" sx={{ fontSize: '11px', color: '#757575', display: 'block', mb: 0.75, fontWeight: 500 }}>
        {label}
      </Typography>

      {!value ? (
        <Box>
          <Button
            component="label"
            variant="outlined"
            startIcon={<UploadIcon />}
            disabled={uploading}
            sx={{
              textTransform: 'none',
              fontSize: '11px',
              fontWeight: 500,
              color: 'text.secondary',
              borderColor: 'divider',
              borderStyle: 'dashed',
              borderWidth: 2,
              borderRadius: '6px',
              py: 1.5,
              width: '100%',
              '&:hover': {
                bgcolor: 'action.hover',
                borderColor: '#1976d2',
                color: '#1976d2',
              }
            }}
          >
            {uploading ? 'Uploading...' : 'Click to upload or drag and drop'}
            <input
              type="file"
              hidden
              accept={accept}
              onChange={handleFileSelect}
              disabled={uploading}
            />
          </Button>

          {uploading && (
            <Box sx={{ mt: 1 }}>
              <LinearProgress variant="determinate" value={progress} />
              <Typography variant="caption" sx={{ fontSize: '10px', color: 'text.secondary', mt: 0.5, display: 'block', textAlign: 'center' }}>
                Uploading... {progress}%
              </Typography>
            </Box>
          )}

          <Typography variant="caption" sx={{ fontSize: '10px', color: 'text.secondary', display: 'block', mt: 0.75, textAlign: 'center' }}>
            Max file size: {maxSize}MB • Supported: Images, Videos, Audio, Documents
          </Typography>
        </Box>
      ) : (
        <Box
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: '6px',
            p: 1.5,
            bgcolor: 'action.hover',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
          }}
        >
          {/* Preview or Icon */}
          {value.preview && mediaType === 'image' ? (
            <Box
              component="img"
              src={value.preview}
              alt={value.name}
              sx={{
                width: 60,
                height: 60,
                objectFit: 'cover',
                borderRadius: '4px',
                border: '1px solid',
                borderColor: 'divider',
                flexShrink: 0,
              }}
            />
          ) : (
            <Box
              sx={{
                width: 60,
                height: 60,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '4px',
                bgcolor: mediaConfig?.color || 'action.selected',
                color: 'white',
                flexShrink: 0,
              }}
            >
              {mediaConfig?.icon || <DocumentIcon />}
            </Box>
          )}

          {/* File Info */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Tooltip title={value.name}>
              <Typography
                sx={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#000',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  mb: 0.25,
                }}
              >
                {value.name}
              </Typography>
            </Tooltip>
            <Typography variant="caption" sx={{ fontSize: '10px', color: '#757575', display: 'block' }}>
              {mediaConfig?.label || 'File'} • {formatFileSize(value.size)}
            </Typography>
          </Box>

          {/* Remove Button */}
          <Tooltip title="Remove media">
            <IconButton
              size="small"
              onClick={handleRemove}
              sx={{
                color: '#d32f2f',
                flexShrink: 0,
                '&:hover': {
                  bgcolor: '#ffebee',
                },
              }}
            >
              <DeleteIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      {error && (
        <Typography
          variant="caption"
          sx={{
            fontSize: '10px',
            color: '#d32f2f',
            display: 'block',
            mt: 0.5,
            bgcolor: '#ffebee',
            p: 0.75,
            borderRadius: '4px',
          }}
        >
          ⚠️ {error}
        </Typography>
      )}
    </Box>
  );
};

export default MediaUploader;
