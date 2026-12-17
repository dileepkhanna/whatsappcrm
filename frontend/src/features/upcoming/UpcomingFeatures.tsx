import { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Tab,
  Tabs,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Schedule as ScheduleIcon,
  CheckCircle as CheckCircleIcon,
  RadioButtonUnchecked as UncheckedIcon,
  TrendingUp as TrendingUpIcon,
  AutoAwesome as NewIcon,
  Speed as SpeedIcon,
  Security as SecurityIcon,
  Palette as ThemeIcon,
} from '@mui/icons-material';

interface Feature {
  title: string;
  description: string;
  status: 'planned' | 'in-progress' | 'completed';
  progress: number;
  category: 'core' | 'enhancement' | 'integration' | 'ui';
  estimatedRelease?: string;
}

const UpcomingFeatures = () => {
  const [tabValue, setTabValue] = useState(0);

  const features: Feature[] = [
    // Core Features
    {
      title: 'Advanced Chatbot Flow Builder',
      description: 'Drag-and-drop visual flow builder with conditions, delays, and API integrations',
      status: 'in-progress',
      progress: 50,
      category: 'core',
      estimatedRelease: 'Q2 2024',
    },
    {
      title: 'Campaign Analytics Dashboard',
      description: 'Comprehensive analytics with charts, reports, and insights for your campaigns',
      status: 'planned',
      progress: 0,
      category: 'core',
      estimatedRelease: 'Q2 2024',
    },
    {
      title: 'WhatsApp Forms Builder',
      description: 'Create custom forms with drag-drop fields, validations, and conditional logic',
      status: 'planned',
      progress: 0,
      category: 'core',
      estimatedRelease: 'Q3 2024',
    },
    {
      title: 'Multi-Channel Support',
      description: 'Manage Instagram, Telegram, and other messaging platforms from one dashboard',
      status: 'planned',
      progress: 0,
      category: 'core',
      estimatedRelease: 'Q3 2024',
    },

    // Enhancements
    {
      title: 'AI-Powered Auto Responses',
      description: 'Smart reply suggestions using AI to respond to customer queries automatically',
      status: 'planned',
      progress: 0,
      category: 'enhancement',
      estimatedRelease: 'Q3 2024',
    },
    {
      title: 'Voice Message Transcription',
      description: 'Automatic speech-to-text conversion for voice messages',
      status: 'planned',
      progress: 0,
      category: 'enhancement',
      estimatedRelease: 'Q4 2024',
    },
    {
      title: 'Advanced Message Scheduling',
      description: 'Schedule messages for optimal engagement times with timezone support',
      status: 'planned',
      progress: 0,
      category: 'enhancement',
      estimatedRelease: 'Q2 2024',
    },
    {
      title: 'Customer Segmentation',
      description: 'Smart segmentation based on behavior, location, and engagement patterns',
      status: 'planned',
      progress: 0,
      category: 'enhancement',
      estimatedRelease: 'Q3 2024',
    },

    // Integrations
    {
      title: 'CRM Integration',
      description: 'Connect with popular CRMs like Salesforce, HubSpot, and Zoho',
      status: 'planned',
      progress: 0,
      category: 'integration',
      estimatedRelease: 'Q3 2024',
    },
    {
      title: 'Zapier Integration',
      description: 'Connect with 1000+ apps through Zapier automation',
      status: 'planned',
      progress: 0,
      category: 'integration',
      estimatedRelease: 'Q3 2024',
    },
    {
      title: 'Payment Gateway Integration',
      description: 'Accept payments directly through WhatsApp with Stripe and PayPal',
      status: 'planned',
      progress: 0,
      category: 'integration',
      estimatedRelease: 'Q4 2024',
    },
    {
      title: 'E-commerce Platform Integration',
      description: 'Connect with Shopify, WooCommerce for order updates and tracking',
      status: 'planned',
      progress: 0,
      category: 'integration',
      estimatedRelease: 'Q4 2024',
    },

    // UI/UX
    {
      title: 'Dark Mode Theme',
      description: 'Eye-friendly dark theme with customizable color schemes',
      status: 'planned',
      progress: 0,
      category: 'ui',
      estimatedRelease: 'Q2 2024',
    },
    {
      title: 'Custom Branding',
      description: 'White-label options with custom logo, colors, and domain',
      status: 'planned',
      progress: 0,
      category: 'ui',
      estimatedRelease: 'Q3 2024',
    },
    {
      title: 'Mobile App',
      description: 'Native iOS and Android apps for on-the-go management',
      status: 'planned',
      progress: 0,
      category: 'ui',
      estimatedRelease: 'Q4 2024',
    },
  ];

  const getStatusColor = (status: Feature['status']) => {
    switch (status) {
      case 'completed':
        return { bg: '#4caf50', text: 'white' };
      case 'in-progress':
        return { bg: '#2196f3', text: 'white' };
      case 'planned':
        return { bg: '#ff9800', text: 'white' };
      default:
        return { bg: '#9e9e9e', text: 'white' };
    }
  };

  const getStatusLabel = (status: Feature['status']) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'in-progress':
        return 'In Progress';
      case 'planned':
        return 'Planned';
      default:
        return 'Unknown';
    }
  };

  const getCategoryIcon = (category: Feature['category']) => {
    switch (category) {
      case 'core':
        return <NewIcon sx={{ color: '#2196f3' }} />;
      case 'enhancement':
        return <TrendingUpIcon sx={{ color: '#4caf50' }} />;
      case 'integration':
        return <SpeedIcon sx={{ color: '#ff9800' }} />;
      case 'ui':
        return <ThemeIcon sx={{ color: '#9c27b0' }} />;
    }
  };

  const filteredFeatures = features.filter((feature) => {
    if (tabValue === 0) return true; // All
    if (tabValue === 1) return feature.category === 'core';
    if (tabValue === 2) return feature.category === 'enhancement';
    if (tabValue === 3) return feature.category === 'integration';
    if (tabValue === 4) return feature.category === 'ui';
    return true;
  });

  const stats = {
    total: features.length,
    completed: features.filter((f) => f.status === 'completed').length,
    inProgress: features.filter((f) => f.status === 'in-progress').length,
    planned: features.filter((f) => f.status === 'planned').length,
  };

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', p: 3 }}>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          mb: 3,
          bgcolor: 'background.paper',
          p: 3,
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box
          sx={{
            width: 48,
            height: 48,
            bgcolor: '#e3f2fd',
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ScheduleIcon sx={{ fontSize: 28, color: '#2196f3' }} />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
            Upcoming Features
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Discover what's coming next to WhatsCRM
          </Typography>
        </Box>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: '#e3f2fd', border: '1px solid #bbdefb' }}>
            <CardContent>
              <Typography variant="h4" sx={{ color: '#1976d2', fontWeight: 700, mb: 1 }}>
                {stats.total}
              </Typography>
              <Typography variant="body2" sx={{ color: '#1976d2', fontWeight: 500 }}>
                Total Features
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: '#e8f5e9', border: '1px solid #c8e6c9' }}>
            <CardContent>
              <Typography variant="h4" sx={{ color: '#2e7d32', fontWeight: 700, mb: 1 }}>
                {stats.completed}
              </Typography>
              <Typography variant="body2" sx={{ color: '#2e7d32', fontWeight: 500 }}>
                Completed
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: '#e1f5fe', border: '1px solid #b3e5fc' }}>
            <CardContent>
              <Typography variant="h4" sx={{ color: '#0277bd', fontWeight: 700, mb: 1 }}>
                {stats.inProgress}
              </Typography>
              <Typography variant="body2" sx={{ color: '#0277bd', fontWeight: 500 }}>
                In Progress
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: '#fff3e0', border: '1px solid #ffe0b2' }}>
            <CardContent>
              <Typography variant="h4" sx={{ color: '#e65100', fontWeight: 700, mb: 1 }}>
                {stats.planned}
              </Typography>
              <Typography variant="body2" sx={{ color: '#e65100', fontWeight: 500 }}>
                Planned
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper elevation={0} sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <Tabs
          value={tabValue}
          onChange={(_, newValue) => setTabValue(newValue)}
          sx={{
            borderBottom: 1,
            borderColor: 'divider',
            px: 2,
            bgcolor: 'background.paper',
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 500,
              fontSize: '14px',
            },
          }}
        >
          <Tab label={`All (${features.length})`} />
          <Tab label={`Core Features (${features.filter((f) => f.category === 'core').length})`} />
          <Tab label={`Enhancements (${features.filter((f) => f.category === 'enhancement').length})`} />
          <Tab label={`Integrations (${features.filter((f) => f.category === 'integration').length})`} />
          <Tab label={`UI/UX (${features.filter((f) => f.category === 'ui').length})`} />
        </Tabs>

        {/* Features List */}
        <Box sx={{ p: 3, bgcolor: 'action.hover' }}>
          <Grid container spacing={2}>
            {filteredFeatures.map((feature, index) => (
              <Grid item xs={12} md={6} key={index}>
                <Card
                  sx={{
                    height: '100%',
                    '&:hover': {
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      transform: 'translateY(-2px)',
                      transition: 'all 0.3s ease',
                    },
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
                      <Box sx={{ flexShrink: 0 }}>{getCategoryIcon(feature.category)}</Box>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5, fontSize: '16px' }}>
                          {feature.title}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                          {feature.description}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                      <Chip
                        label={getStatusLabel(feature.status)}
                        size="small"
                        sx={{
                          bgcolor: getStatusColor(feature.status).bg,
                          color: getStatusColor(feature.status).text,
                          fontWeight: 600,
                          fontSize: '11px',
                        }}
                      />
                      {feature.estimatedRelease && (
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          Est. Release: {feature.estimatedRelease}
                        </Typography>
                      )}
                    </Box>

                    {feature.progress > 0 && (
                      <Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                            Progress
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            {feature.progress}%
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={feature.progress}
                          sx={{
                            height: 6,
                            borderRadius: 3,
                            bgcolor: 'action.hover',
                            '& .MuiLinearProgress-bar': {
                              bgcolor: getStatusColor(feature.status).bg,
                              borderRadius: 3,
                            },
                          }}
                        />
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      </Paper>

      {/* Info Box */}
      <Paper
        sx={{
          mt: 3,
          p: 3,
          bgcolor: '#fff9e6',
          border: '1px solid #ffe0b2',
          borderRadius: 2,
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: '#e65100' }}>
          📢 Have a Feature Request?
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
          We love hearing from our users! If you have ideas for new features or improvements, please let us know.
          Your feedback helps us prioritize what to build next.
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Contact us: <strong>support@whatscrm.com</strong> or use the feedback form in your profile settings.
        </Typography>
      </Paper>
    </Box>
  );
};

export default UpcomingFeatures;
