import { Typography, Paper, Box } from '@mui/material';

const AdminPanel = () => {
  return (
    <Box>
      <Typography variant="h4" gutterBottom fontWeight="bold">
        Admin Panel
      </Typography>
      <Paper sx={{ p: 3 }}>
        <Typography>Admin panel coming soon...</Typography>
      </Paper>
    </Box>
  );
};

export default AdminPanel;
