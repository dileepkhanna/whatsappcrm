import React from 'react';
import {
  Dialog,
  DialogProps,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  useMediaQuery,
  useTheme,
  Box,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

interface ResponsiveDialogProps extends Omit<DialogProps, 'fullScreen'> {
  title?: string;
  actions?: React.ReactNode;
  showCloseButton?: boolean;
  onClose?: () => void;
  children: React.ReactNode;
}

/**
 * Responsive dialog component
 * Displays full-screen on mobile devices and as a modal on desktop
 */
export const ResponsiveDialog: React.FC<ResponsiveDialogProps> = ({
  title,
  actions,
  showCloseButton = true,
  onClose,
  children,
  maxWidth = 'md',
  ...dialogProps
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Dialog
      {...dialogProps}
      fullScreen={isMobile}
      maxWidth={maxWidth}
      fullWidth
      onClose={onClose}
      PaperProps={{
        elevation: 0,
        sx: {
          border: isMobile ? 'none' : '1px solid',
          borderColor: 'divider',
          ...dialogProps.PaperProps?.sx,
        },
      }}
    >
      {title && (
        <DialogTitle sx={{ m: 0, p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box component="span">{title}</Box>
          {showCloseButton && onClose && (
            <IconButton
              aria-label="close"
              onClick={onClose}
              sx={{
                color: 'text.secondary',
              }}
            >
              <CloseIcon />
            </IconButton>
          )}
        </DialogTitle>
      )}

      <DialogContent
        dividers
        sx={{
          p: isMobile ? 2 : 3,
        }}
      >
        {children}
      </DialogContent>

      {actions && (
        <DialogActions sx={{ p: 2 }}>
          {actions}
        </DialogActions>
      )}
    </Dialog>
  );
};
