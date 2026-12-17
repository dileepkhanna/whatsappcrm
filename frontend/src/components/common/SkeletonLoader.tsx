import React from 'react';
import { Skeleton, Stack, StackProps, Box } from '@mui/material';

interface SkeletonLoaderProps {
  variant?: 'text' | 'card' | 'table' | 'list' | 'circular';
  count?: number;
  height?: number | string;
  width?: number | string;
}

/**
 * Skeleton loader component for content placeholders during loading
 * Provides different variants for various content types
 */
export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  variant = 'text',
  count = 3,
  height,
  width,
}) => {
  const renderSkeleton = () => {
    switch (variant) {
      case 'card':
        return (
          <Stack spacing={2}>
            {Array.from({ length: count }).map((_, index) => (
              <Box key={index} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                <Skeleton variant="rectangular" height={200} sx={{ mb: 1 }} />
                <Skeleton variant="text" width="60%" sx={{ mb: 0.5 }} />
                <Skeleton variant="text" width="40%" />
              </Box>
            ))}
          </Stack>
        );

      case 'table':
        return (
          <Stack spacing={1}>
            <Skeleton variant="rectangular" height={56} sx={{ mb: 2 }} />
            {Array.from({ length: count }).map((_, index) => (
              <Skeleton key={index} variant="rectangular" height={52} />
            ))}
          </Stack>
        );

      case 'list':
        return (
          <Stack spacing={2}>
            {Array.from({ length: count }).map((_, index) => (
              <Box key={index} sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Skeleton variant="circular" width={40} height={40} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton variant="text" width="60%" sx={{ mb: 0.5 }} />
                  <Skeleton variant="text" width="40%" />
                </Box>
              </Box>
            ))}
          </Stack>
        );

      case 'circular':
        return (
          <Stack direction="row" spacing={2} sx={{ justifyContent: 'center' }}>
            {Array.from({ length: count }).map((_, index) => (
              <Skeleton key={index} variant="circular" width={width || 40} height={height || 40} />
            ))}
          </Stack>
        );

      case 'text':
      default:
        return (
          <Stack spacing={1}>
            {Array.from({ length: count }).map((_, index) => (
              <Skeleton key={index} variant="text" height={height} width={width} />
            ))}
          </Stack>
        );
    }
  };

  return <>{renderSkeleton()}</>;
};
