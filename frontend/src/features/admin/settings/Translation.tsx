import { Box, Typography, Paper } from '@mui/material';
import { Construction as ConstructionIcon } from '@mui/icons-material';

const AdminTranslation = () => {
  return (
    <Box sx={{ p: 4, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <Paper sx={{ p: 6, textAlign: 'center', maxWidth: 500 }}>
        <ConstructionIcon sx={{ fontSize: 80, color: '#ff9800', mb: 3 }} />
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Web Translation
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Multi-language support and translation management for your platform coming soon.
        </Typography>
        <Typography variant="body2" color="text.secondary">
          This feature is currently under development.
        </Typography>
      </Paper>
    </Box>
  );
};

export default AdminTranslation;
