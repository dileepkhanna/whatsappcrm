import { Typography, Paper, Box, Button, Grid, Card, CardContent } from '@mui/material';
import { Add as AddIcon, CampaignOutlined as CampaignIcon, PlayArrow as SendIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

const Broadcast = () => {
  const navigate = useNavigate();

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
      <Box sx={{ maxWidth: 1400, margin: '0 auto', p: 3 }}>
        {/* Header */}
        <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography 
              variant="h4" 
              sx={{ 
                fontWeight: 600, 
                fontSize: '28px',
                mb: 0.5,
                color: 'text.primary'
              }}
            >
              Broadcast Campaigns
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '14px' }}>
              Create and manage your WhatsApp broadcast campaigns
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="outlined"
              startIcon={<CampaignIcon sx={{ fontSize: 18 }} />}
              onClick={() => navigate('/user/broadcast/dashboard')}
              sx={{
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '14px',
                px: 2.5,
                py: 1,
                borderColor: 'divider',
                color: 'text.primary',
                bgcolor: 'background.paper',
                '&:hover': { 
                  borderColor: 'text.primary',
                  bgcolor: 'background.paper',
                },
              }}
            >
              Campaign Dashboard
            </Button>
            <Button
              variant="outlined"
              startIcon={<SendIcon sx={{ fontSize: 18 }} />}
              onClick={() => navigate('/user/broadcast/send-campaign')}
              sx={{
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '14px',
                px: 2.5,
                py: 1,
                borderColor: 'divider',
                color: 'text.primary',
                bgcolor: 'background.paper',
                '&:hover': { 
                  borderColor: 'text.primary',
                  bgcolor: 'background.paper',
                },
              }}
            >
              Send Campaign
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon sx={{ fontSize: 18 }} />}
              onClick={() => navigate('/user/broadcast/create-meta-template')}
              sx={{
                textTransform: 'none',
                bgcolor: '#000',
                fontWeight: 500,
                fontSize: '14px',
                px: 2.5,
                py: 1,
                boxShadow: 'none',
                '&:hover': { 
                  bgcolor: '#333', 
                  boxShadow: 'none' 
                },
              }}
            >
              Create Meta Template
            </Button>
          </Box>
        </Box>

        {/* Quick Action Cards */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              sx={{
                cursor: 'pointer',
                bgcolor: 'background.paper',
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: 'none',
                transition: 'all 0.2s',
                '&:hover': {
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  transform: 'translateY(-2px)',
                },
              }}
              onClick={() => navigate('/user/broadcast/dashboard')}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '8px',
                      bgcolor: '#e3f2fd',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CampaignIcon sx={{ fontSize: 20, color: '#1976d2' }} />
                  </Box>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontSize: '14px', fontWeight: 600, mb: 0.25 }}>
                      Campaign Dashboard
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: '12px', color: 'text.secondary' }}>
                      View campaign analytics
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              sx={{
                cursor: 'pointer',
                bgcolor: 'background.paper',
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: 'none',
                transition: 'all 0.2s',
                '&:hover': {
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  transform: 'translateY(-2px)',
                },
              }}
              onClick={() => navigate('/user/broadcast/create-meta-template')}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '8px',
                      bgcolor: 'action.hover',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AddIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                  </Box>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontSize: '14px', fontWeight: 600, mb: 0.25 }}>
                      Meta Templates
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: '12px', color: 'text.secondary' }}>
                      Create WhatsApp templates
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              sx={{
                cursor: 'pointer',
                bgcolor: 'background.paper',
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: 'none',
                transition: 'all 0.2s',
                '&:hover': {
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  transform: 'translateY(-2px)',
                },
              }}
              onClick={() => navigate('/user/broadcast/send-campaign')}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '8px',
                      bgcolor: '#e8f5e9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <SendIcon sx={{ fontSize: 20, color: '#4caf50' }} />
                  </Box>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontSize: '14px', fontWeight: 600, mb: 0.25 }}>
                      Send Campaign
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: '12px', color: 'text.secondary' }}>
                      Send bulk messages
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Main Content Area */}
        <Paper 
          sx={{ 
            p: 6, 
            textAlign: 'center',
            bgcolor: 'background.paper',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: 'none'
          }}
        >
          <CampaignIcon sx={{ fontSize: 72, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h6" sx={{ mb: 1, color: 'text.primary', fontSize: '18px', fontWeight: 500 }}>
            No Broadcast Campaigns Yet
          </Typography>
          <Typography variant="body2" sx={{ mb: 4, color: 'text.secondary', fontSize: '14px' }}>
            Create templates and send broadcast campaigns to your customers
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button
              variant="outlined"
              startIcon={<CampaignIcon />}
              onClick={() => navigate('/user/broadcast/dashboard')}
              sx={{
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '14px',
                px: 3,
                py: 1,
                borderColor: 'divider',
                color: 'text.primary',
                '&:hover': { 
                  borderColor: 'text.primary',
                  bgcolor: 'action.hover',
                },
              }}
            >
              Campaign Dashboard
            </Button>
            <Button
              variant="outlined"
              startIcon={<SendIcon />}
              onClick={() => navigate('/user/broadcast/send-campaign')}
              sx={{
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '14px',
                px: 3,
                py: 1,
                borderColor: 'divider',
                color: 'text.primary',
                '&:hover': { 
                  borderColor: 'text.primary',
                  bgcolor: 'action.hover',
                },
              }}
            >
              Send Campaign
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/user/broadcast/create-meta-template')}
              sx={{
                textTransform: 'none',
                bgcolor: '#000',
                fontWeight: 500,
                fontSize: '14px',
                px: 3,
                py: 1,
                boxShadow: 'none',
                '&:hover': { 
                  bgcolor: '#333', 
                  boxShadow: 'none' 
                },
              }}
            >
              Create Meta Template
            </Button>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default Broadcast;
