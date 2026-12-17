import { Box, Paper, Typography, Button, Chip } from '@mui/material';
import {
  Construction as ConstructionIcon,
  Schedule as ScheduleIcon,
  ArrowBack as ArrowBackIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

interface ComingSoonProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  estimatedRelease?: string;
  features?: string[];
}

const ComingSoon = ({
  title,
  description,
  icon,
  estimatedRelease,
  features,
}: ComingSoonProps) => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 'calc(100vh - 200px)',
        bgcolor: 'background.default',
        p: 3,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          maxWidth: 600,
          width: '100%',
          p: 4,
          textAlign: 'center',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3,
        }}
      >
        {/* Icon */}
        <Box
          sx={{
            width: 80,
            height: 80,
            bgcolor: '#fff3e0',
            borderRadius: 3,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px',
          }}
        >
          {icon || <ConstructionIcon sx={{ fontSize: 48, color: '#ff9800' }} />}
        </Box>

        {/* Coming Soon Badge */}
        <Chip
          label="COMING SOON"
          sx={{
            bgcolor: '#ff9800',
            color: 'white',
            fontWeight: 700,
            fontSize: '11px',
            mb: 2,
            letterSpacing: '0.5px',
          }}
        />

        {/* Title */}
        <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary', mb: 2 }}>
          {title}
        </Typography>

        {/* Description */}
        <Typography
          variant="body1"
          sx={{ color: 'text.secondary', mb: 3, lineHeight: 1.7, fontSize: '15px' }}
        >
          {description ||
            'This feature is currently under development. Configure QR code generation and WhatsApp QR session storage options coming soon.'}
        </Typography>

        {/* Estimated Release */}
        {estimatedRelease && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              mb: 3,
              p: 2,
              bgcolor: '#e3f2fd',
              borderRadius: 2,
            }}
          >
            <ScheduleIcon sx={{ fontSize: 20, color: '#1976d2' }} />
            <Typography variant="body2" sx={{ color: '#1976d2', fontWeight: 600 }}>
              Estimated Release: {estimatedRelease}
            </Typography>
          </Box>
        )}

        {/* Features List */}
        {features && features.length > 0 && (
          <Box sx={{ textAlign: 'left', mb: 3 }}>
            <Typography
              variant="subtitle2"
              sx={{ fontWeight: 600, color: 'text.primary', mb: 1.5 }}
            >
              Planned Features:
            </Typography>
            <Box component="ul" sx={{ pl: 3, m: 0, color: 'text.secondary' }}>
              {features.map((feature, index) => (
                <Box
                  component="li"
                  key={index}
                  sx={{ mb: 0.8, fontSize: '14px', lineHeight: 1.6 }}
                >
                  {feature}
                </Box>
              ))}
            </Box>
          </Box>
        )}

        {/* Divider */}
        <Box sx={{ height: 1, bgcolor: 'divider', my: 3 }} />

        {/* Info Message */}
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3, fontSize: '13px' }}>
          This feature is currently under development. We're working hard to bring this to you
          soon. Check the Upcoming Features page for more details.
        </Typography>

        {/* Actions */}
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate(-1)}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600,
              px: 3,
            }}
          >
            Go Back
          </Button>
          <Button
            variant="contained"
            onClick={() => navigate('/user/upcoming-features')}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600,
              px: 3,
              bgcolor: '#ff9800',
              '&:hover': {
                bgcolor: '#f57c00',
              },
            }}
          >
            View All Upcoming Features
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default ComingSoon;
