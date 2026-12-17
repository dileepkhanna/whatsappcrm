import React from 'react';
import toast, { Toaster, ToastOptions } from 'react-hot-toast';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';
import WarningIcon from '@mui/icons-material/Warning';
import { Box, Typography } from '@mui/material';

/**
 * Toast notification wrapper for react-hot-toast
 * Provides styled toast notifications with Material-UI design
 */

interface ToastMessage {
  title?: string;
  message: string;
}

const ToastContent: React.FC<{ icon: React.ReactNode; title?: string; message: string }> = ({
  icon,
  title,
  message,
}) => (
  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
    {icon}
    <Box>
      {title && (
        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.25 }}>
          {title}
        </Typography>
      )}
      <Typography variant="body2">{message}</Typography>
    </Box>
  </Box>
);

// Toast notification functions
export const showToast = {
  success: (content: string | ToastMessage, options?: ToastOptions) => {
    const { title, message } = typeof content === 'string' ? { message: content } : content;
    return toast.success(
      <ToastContent
        icon={<CheckCircleIcon sx={{ color: 'success.main', fontSize: 24 }} />}
        title={title}
        message={message}
      />,
      {
        duration: 4000,
        ...options,
      }
    );
  },

  error: (content: string | ToastMessage, options?: ToastOptions) => {
    const { title, message } = typeof content === 'string' ? { message: content } : content;
    return toast.error(
      <ToastContent
        icon={<ErrorIcon sx={{ color: 'error.main', fontSize: 24 }} />}
        title={title}
        message={message}
      />,
      {
        duration: 5000,
        ...options,
      }
    );
  },

  info: (content: string | ToastMessage, options?: ToastOptions) => {
    const { title, message } = typeof content === 'string' ? { message: content } : content;
    return toast(
      <ToastContent
        icon={<InfoIcon sx={{ color: 'info.main', fontSize: 24 }} />}
        title={title}
        message={message}
      />,
      {
        duration: 4000,
        ...options,
      }
    );
  },

  warning: (content: string | ToastMessage, options?: ToastOptions) => {
    const { title, message } = typeof content === 'string' ? { message: content } : content;
    return toast(
      <ToastContent
        icon={<WarningIcon sx={{ color: 'warning.main', fontSize: 24 }} />}
        title={title}
        message={message}
      />,
      {
        duration: 4000,
        ...options,
      }
    );
  },

  promise: <T,>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: any) => string);
    },
    options?: ToastOptions
  ) => {
    return toast.promise(promise, messages, options);
  },
};

// Toaster component for global toast configuration
export const ToastProvider: React.FC = () => {
  return (
    <Toaster
      position="top-right"
      reverseOrder={false}
      gutter={8}
      toastOptions={{
        duration: 4000,
        style: {
          background: '#fff',
          color: '#333',
          boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)',
          borderRadius: '8px',
          padding: '12px 16px',
        },
      }}
    />
  );
};
