import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Paper,
  Typography,
  Tab,
  Tabs,
  IconButton,
  Menu,
  MenuItem,
  CircularProgress,
} from '@mui/material';
import {
  Add as AddIcon,
  Sync as SyncIcon,
  Description as FormIcon,
  MoreVert as MoreVertIcon,
  Send as SendIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { useTheme, alpha } from '@mui/material';
import { waFormsAPI, WhatsAppForm } from '../../api/waforms.service';
import PageLoader from '../../components/common/PageLoader';
import FormBuilderEnhanced from './components/FormBuilderEnhanced';
import FormSubmissions from './components/FormSubmissions';
import SendFormDialog from './components/SendFormDialog';
import toast from 'react-hot-toast';

const WhatsAppForms = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [tabValue, setTabValue] = useState(0);
  const [forms, setForms] = useState<WhatsAppForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncLoading, setSyncLoading] = useState(false);
  const [openFormBuilder, setOpenFormBuilder] = useState(false);
  const [selectedForm, setSelectedForm] = useState<WhatsAppForm | null>(null);
  const [openSendDialog, setOpenSendDialog] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [menuForm, setMenuForm] = useState<WhatsAppForm | null>(null);
  const [submissionsCount, setSubmissionsCount] = useState(0);

  // Load forms
  const loadForms = async () => {
    try {
      setLoading(true);
      const response = await waFormsAPI.getForms();
      if (response.data.success) {
        setForms(response.data.data);
      } else {
        toast(response.data.msg || 'Failed to load forms', { icon: '❌' });
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.msg || 'Failed to load forms';
      toast(errorMsg, { icon: '❌' });
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Load submissions count
  const loadSubmissionsCount = async () => {
    try {
      const response = await waFormsAPI.getSubmissions();
      if (response.data.success) {
        setSubmissionsCount(response.data.data.length);
      }
    } catch (error: any) {
      console.error('Failed to load submissions count:', error);
    }
  };

  useEffect(() => {
    loadForms();
    loadSubmissionsCount();
  }, []);

  // Sync from Meta
  const handleSyncFromMeta = async () => {
    try {
      setSyncLoading(true);
      const response = await waFormsAPI.syncForms();
      if (response.data.success) {
        toast.success(response.data.msg);
        loadForms();
        loadSubmissionsCount();
      } else {
        toast(response.data.msg || 'Sync failed', { icon: '❌' });
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.msg || 'Failed to sync forms. Make sure Meta API is configured.';
      toast(errorMsg, { icon: '❌' });
      console.error(error);
    } finally {
      setSyncLoading(false);
    }
  };

  // Delete form
  const handleDeleteForm = async (id: number) => {
    if (!confirm('Are you sure you want to delete this form?')) return;
    
    try {
      const response = await waFormsAPI.deleteForm(id);
      if (response.data.success) {
        toast.success('Form deleted successfully');
        loadForms();
      } else {
        toast(response.data.msg, { icon: '❌' });
      }
    } catch (error: any) {
      toast('Failed to delete form', { icon: '❌' });
      console.error(error);
    }
  };

  // Menu handlers
  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, form: WhatsAppForm) => {
    setAnchorEl(event.currentTarget);
    setMenuForm(form);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuForm(null);
  };

  // Statistics
  const totalForms = forms.length;
  const publishedForms = forms.filter(f => f.flow_status === 'PUBLISHED').length;
  const draftForms = forms.filter(f => f.flow_status === 'DRAFT').length;
  const submissions = submissionsCount;

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', p: 3 }}>
      {/* Header Section - Three Column Layout */}
      <Box 
        sx={{ 
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
          bgcolor: 'background.paper',
          p: 2.5,
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider'
        }}
      >
        {/* Left: Icon */}
        <Box
          sx={{
            width: 40,
            height: 40,
            bgcolor: 'action.hover',
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <FormIcon sx={{ fontSize: 24, color: 'text.primary' }} />
        </Box>

        {/* Center: Title and Description */}
        <Box sx={{ flex: 1, px: 3 }}>
          <Typography 
            variant="h6" 
            sx={{ color: 'text.primary', mb: 0.3, lineHeight: 1.2, fontSize: '18px', fontWeight: 700 }}
          >
            WhatsApp Forms
          </Typography>
          <Typography 
            variant="body2" 
            sx={{ color: 'text.secondary', fontSize: '13px', lineHeight: 1.3 }}
          >
            Collect leads instantly through WhatsApp with smart, automated forms.
          </Typography>
        </Box>

        {/* Right: Buttons */}
        <Box sx={{ display: 'flex', gap: 2, flexShrink: 0 }}>
          <Button
            variant="outlined"
            startIcon={syncLoading ? <CircularProgress size={16} /> : <SyncIcon sx={{ fontSize: 18 }} />}
            onClick={handleSyncFromMeta}
            disabled={syncLoading}
            sx={{
              textTransform: 'none',
              borderColor: 'divider',
              color: 'text.primary',
              fontWeight: 500,
              fontSize: '14px',
              px: 2.5,
              py: 1,
              '&:hover': {
                borderColor: 'text.primary',
                bgcolor: 'action.hover',
              },
            }}
          >
            Sync from Meta
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon sx={{ fontSize: 18 }} />}
            onClick={() => {
              setSelectedForm(null);
              setOpenFormBuilder(true);
            }}
            sx={{
              textTransform: 'none',
              bgcolor: '#1a1a1a',
              fontWeight: 600,
              fontSize: '14px',
              px: 2.5,
              py: 1,
              boxShadow: 'none',
              '&:hover': {
                bgcolor: '#000',
                boxShadow: 'none',
              },
            }}
          >
            New Form
          </Button>
        </Box>
      </Box>

      {/* Stats Row - Side by Side */}
      <Box 
        sx={{ 
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
          gap: 2,
          mb: 3,
        }}
      >
        <Box 
          sx={{ 
            p: 2,
            bgcolor: 'background.paper',
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'divider',
            textAlign: 'left',
          }}
        >
          <Typography 
            variant="h4" 
            sx={{ color: 'text.primary', mb: 0.5, fontSize: '28px', fontWeight: 600 }}
          >
            {totalForms}
          </Typography>
          <Typography 
            variant="body2" 
            sx={{ color: 'text.secondary', fontSize: '12px', fontWeight: 400 }}
          >
            Total Forms
          </Typography>
        </Box>

        <Box 
          sx={{ 
            p: 2,
            bgcolor: isDark ? alpha('#4caf50', 0.15) : '#e8f5e9',
            borderRadius: 3,
            border: '1px solid',
            borderColor: isDark ? alpha('#4caf50', 0.4) : '#c8e6c9',
            textAlign: 'left',
          }}
        >
          <Typography 
            variant="h4" 
            sx={{ color: isDark ? '#81c784' : '#2e7d32', mb: 0.5, fontSize: '28px', fontWeight: 600 }}
          >
            {publishedForms}
          </Typography>
          <Typography 
            variant="body2" 
            sx={{ color: isDark ? '#81c784' : '#2e7d32', fontSize: '12px', fontWeight: 400 }}
          >
            Published
          </Typography>
        </Box>

        <Box 
          sx={{ 
            p: 2,
            bgcolor: isDark ? alpha('#ff9800', 0.15) : '#fff8e1',
            borderRadius: 3,
            border: '1px solid',
            borderColor: isDark ? alpha('#ff9800', 0.4) : '#ffecb3',
            textAlign: 'left',
          }}
        >
          <Typography 
            variant="h4" 
            sx={{ color: isDark ? '#ffb74d' : '#f57c00', mb: 0.5, fontSize: '28px', fontWeight: 600 }}
          >
            {draftForms}
          </Typography>
          <Typography 
            variant="body2" 
            sx={{ color: isDark ? '#ffb74d' : '#f57c00', fontSize: '12px', fontWeight: 400 }}
          >
            Drafts
          </Typography>
        </Box>

        <Box 
          sx={{ 
            p: 2,
            bgcolor: isDark ? alpha('#2196f3', 0.15) : '#e3f2fd',
            borderRadius: 3,
            border: '1px solid',
            borderColor: isDark ? alpha('#2196f3', 0.4) : '#bbdefb',
            textAlign: 'left',
          }}
        >
          <Typography 
            variant="h4" 
            sx={{ color: isDark ? '#64b5f6' : '#1976d2', mb: 0.5, fontSize: '28px', fontWeight: 600 }}
          >
            {submissions}
          </Typography>
          <Typography 
            variant="body2" 
            sx={{ color: isDark ? '#64b5f6' : '#1976d2', fontSize: '12px', fontWeight: 400 }}
          >
            Submissions
          </Typography>
        </Box>
      </Box>

      {/* Content Section */}
      <Paper 
        elevation={0} 
        sx={{ 
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
          overflow: 'hidden'
        }}
      >
        {/* Tabs */}
        <Tabs
          value={tabValue}
          onChange={(_, newValue) => setTabValue(newValue)}
          sx={{
            borderBottom: 1,
            borderColor: 'divider',
            px: 2,
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 500,
              fontSize: '14px',
              minHeight: 48,
            },
          }}
        >
          <Tab label={`My Forms (${forms.length})`} />
          <Tab label={`Submissions (${submissions})`} />
        </Tabs>

        {/* Tab Content */}
        <Box sx={{ p: 3, minHeight: 400, bgcolor: 'background.paper' }}>
          {/* My Forms Tab */}
          {tabValue === 0 && (
            <>
              {loading ? (
                <PageLoader inline subtitle="Loading forms…" />
              ) : forms.length === 0 ? (
                <Box 
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    py: 12,
                    textAlign: 'center'
                  }}
                >
                  <Box
                    sx={{
                      width: 80,
                      height: 80,
                      bgcolor: 'action.hover',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mb: 3,
                    }}
                  >
                    <FormIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
                  </Box>
                  <Typography 
                    variant="h6" 
                    sx={{ color: 'text.primary', mb: 1, fontWeight: 600 }}
                  >
                    No forms yet
                  </Typography>
                  <Typography 
                    variant="body2" 
                    sx={{ color: 'text.secondary', mb: 3, maxWidth: 400 }}
                  >
                    Create your first WhatsApp form to start collecting leads.
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => {
                      setSelectedForm(null);
                      setOpenFormBuilder(true);
                    }}
                    sx={{
                      textTransform: 'none',
                      bgcolor: '#1a1a1a',
                      fontWeight: 600,
                      px: 3,
                      boxShadow: 'none',
                      '&:hover': {
                        bgcolor: '#000',
                        boxShadow: 'none',
                      },
                    }}
                  >
                    Create Form
                  </Button>
                </Box>
              ) : (
                <Box>
                  <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                    {forms.length} form{forms.length !== 1 ? 's' : ''} found
                  </Typography>
                  {/* Forms grid of cards */}
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: {
                        xs: '1fr',
                        sm: 'repeat(2, 1fr)',
                        lg: 'repeat(3, 1fr)',
                      },
                      gap: 2.5,
                    }}
                  >
                    {forms.map((form) => {
                      const published = form.flow_status === 'PUBLISHED';
                      const fieldCount = form.fields?.length ?? 0;
                      return (
                        <Paper
                          key={form.id}
                          elevation={0}
                          sx={{
                            borderRadius: 3,
                            border: '1px solid',
                            borderColor: 'divider',
                            bgcolor: 'background.paper',
                            p: 2.5,
                            display: 'flex',
                            flexDirection: 'column',
                            height: '100%',
                            transition: 'all 0.2s',
                            cursor: 'pointer',
                            '&:hover': {
                              borderColor: '#00bfa5',
                              boxShadow: '0 6px 20px rgba(0,191,165,0.12)',
                              transform: 'translateY(-2px)',
                            },
                          }}
                          onClick={() => {
                            setSelectedForm(form);
                            setOpenFormBuilder(true);
                          }}
                        >
                          {/* Top row: icon + status + menu */}
                          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1.5 }}>
                            <Box
                              sx={{
                                width: 44,
                                height: 44,
                                borderRadius: 2,
                                bgcolor: isDark ? alpha('#00bfa5', 0.18) : '#e6f7f5',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <FormIcon sx={{ color: '#00bfa5', fontSize: 24 }} />
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <Typography
                                variant="caption"
                                sx={{
                                  px: 1.25,
                                  py: 0.4,
                                  bgcolor: published
                                    ? (isDark ? alpha('#4caf50', 0.2) : '#e8f5e9')
                                    : (isDark ? alpha('#ff9800', 0.2) : '#fff8e1'),
                                  color: published
                                    ? (isDark ? '#81c784' : '#2e7d32')
                                    : (isDark ? '#ffb74d' : '#f57c00'),
                                  borderRadius: 1,
                                  fontWeight: 700,
                                  fontSize: '10.5px',
                                  letterSpacing: 0.3,
                                }}
                              >
                                {form.flow_status || 'DRAFT'}
                              </Typography>
                              <IconButton
                                size="small"
                                onClick={(e) => { e.stopPropagation(); handleMenuOpen(e, form); }}
                              >
                                <MoreVertIcon fontSize="small" />
                              </IconButton>
                            </Box>
                          </Box>

                          {/* Name + description */}
                          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5, lineHeight: 1.3 }}>
                            {form.name}
                          </Typography>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                              fontSize: '13px',
                              flex: 1,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              mb: 2,
                            }}
                          >
                            {form.description || 'No description'}
                          </Typography>

                          {/* Footer: field count + actions */}
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
                            <Typography variant="caption" color="text.disabled" sx={{ fontWeight: 500 }}>
                              {fieldCount > 0 ? `${fieldCount} field${fieldCount !== 1 ? 's' : ''}` : 'Meta form'}
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 0.5 }}>
                              <IconButton
                                size="small"
                                onClick={(e) => { e.stopPropagation(); setSelectedForm(form); setOpenFormBuilder(true); }}
                                sx={{ color: '#00bfa5', bgcolor: isDark ? alpha('#00bfa5', 0.18) : '#e6f7f5', '&:hover': { bgcolor: isDark ? alpha('#00bfa5', 0.3) : '#c8f0e9' } }}
                              >
                                <EditIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                              <IconButton
                                size="small"
                                onClick={(e) => { e.stopPropagation(); setSelectedForm(form); setOpenSendDialog(true); }}
                                sx={{ color: '#0084ff', bgcolor: isDark ? alpha('#0084ff', 0.18) : '#e3f2fd', '&:hover': { bgcolor: isDark ? alpha('#0084ff', 0.3) : '#cce7fc' } }}
                              >
                                <SendIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                              <IconButton
                                size="small"
                                onClick={(e) => { e.stopPropagation(); if (form.id) handleDeleteForm(form.id); }}
                                sx={{ color: '#ef5350', bgcolor: isDark ? alpha('#ef5350', 0.18) : '#ffebee', '&:hover': { bgcolor: isDark ? alpha('#ef5350', 0.3) : '#ffcdd2' } }}
                              >
                                <DeleteIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Box>
                          </Box>
                        </Paper>
                      );
                    })}
                  </Box>
                </Box>
              )}
            </>
          )}

          {/* Submissions Tab */}
          {tabValue === 1 && <FormSubmissions />}
        </Box>
      </Paper>

      {/* Form Builder Dialog */}
      <FormBuilderEnhanced
        open={openFormBuilder}
        onClose={() => {
          setOpenFormBuilder(false);
          setSelectedForm(null);
        }}
        form={selectedForm}
        onSuccess={() => {
          loadForms();
          loadSubmissionsCount();
          setOpenFormBuilder(false);
          setSelectedForm(null);
        }}
      />

      {/* Send Form Dialog */}
      <SendFormDialog
        open={openSendDialog}
        onClose={() => {
          setOpenSendDialog(false);
          setSelectedForm(null);
        }}
        form={selectedForm}
      />

      {/* Context Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem
          onClick={() => {
            if (menuForm) {
              setSelectedForm(menuForm);
              setOpenFormBuilder(true);
            }
            handleMenuClose();
          }}
        >
          <EditIcon fontSize="small" sx={{ mr: 1 }} />
          Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (menuForm) {
              setSelectedForm(menuForm);
              setOpenSendDialog(true);
            }
            handleMenuClose();
          }}
        >
          <SendIcon fontSize="small" sx={{ mr: 1 }} />
          Send
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (menuForm?.id) {
              handleDeleteForm(menuForm.id);
            }
            handleMenuClose();
          }}
          sx={{ color: 'error.main' }}
        >
          <DeleteIcon fontSize="small" sx={{ mr: 1 }} />
          Delete
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default WhatsAppForms;
