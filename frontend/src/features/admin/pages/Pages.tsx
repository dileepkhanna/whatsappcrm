import { useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Typography,
  Alert,
  Paper,
  Card,
  CardContent,
  Chip,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  CloudUpload as CloudUploadIcon,
  Refresh as RefreshIcon,
  Description as PageIcon,
  Gavel as LegalIcon,
  Shield as PrivacyIcon,
  Article as TermsIcon,
  InsertDriveFile as NoPageIcon,
  CheckCircle as CheckIcon,
  OpenInNew as ViewIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../../api/admin.service';
import { client } from '../../../api/client';
import PageLoader from '../../../components/common/PageLoader';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { ensureOk, errMsg, publicPageUrl } from './pageUtils';

interface Page {
  id: number;
  title: string;
  slug: string;
  image?: string;
  content?: string;
}

const AdminPages = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pageToDelete, setPageToDelete] = useState<Page | null>(null);
  const [privacyDialogOpen, setPrivacyDialogOpen] = useState(false);
  const [termsDialogOpen, setTermsDialogOpen] = useState(false);
  const [privacyContent, setPrivacyContent] = useState('');
  const [termsContent, setTermsContent] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    content: '',
    image: null as File | null,
  });
  // Auto-fill the slug from the title until the admin edits the slug by hand.
  const [slugTouched, setSlugTouched] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-pages'],
    queryFn: async () => {
      const res = await adminAPI.getPages();
      // Filter out permanent pages (privacy-policy and terms-and-conditions)
      const permanentSlugs = ['privacy-policy', 'terms-and-conditions'];
      const allPages = res.data.data || [];

      // Find privacy and terms pages
      const privacyPage = allPages.find((p: Page) => p.slug === 'privacy-policy');
      const termsPage = allPages.find((p: Page) => p.slug === 'terms-and-conditions');

      const customPages = allPages.filter((page: Page) => !permanentSlugs.includes(page.slug));
      return { data: customPages, privacyPage, termsPage };
    },
  });

  const openPrivacyDialog = () => {
    setPrivacyContent(data?.privacyPage?.content || '');
    setPrivacyDialogOpen(true);
  };

  const openTermsDialog = () => {
    setTermsContent(data?.termsPage?.content || '');
    setTermsDialogOpen(true);
  };

  const addMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('title', formData.title);
      fd.append('slug', formData.slug);
      fd.append('content', formData.content);
      if (formData.image) fd.append('file', formData.image);
      return ensureOk(await adminAPI.addPage(fd));
    },
    onSuccess: () => {
      toast.success('Page added successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-pages'] });
      resetForm();
    },
    onError: (err: any) => {
      toast.error(errMsg(err, 'Failed to add page'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => ensureOk(await adminAPI.deletePage(id)),
    onSuccess: () => {
      toast.success('Page deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-pages'] });
      setDeleteDialogOpen(false);
      setPageToDelete(null);
    },
    onError: (err: any) => {
      toast.error(errMsg(err, 'Failed to delete page'));
    },
  });

  const savePrivacyMutation = useMutation({
    mutationFn: async () => {
      const privacyPage = data?.privacyPage;
      if (privacyPage?.id) {
        // Update existing page
        return ensureOk(await client.post('/api/admin/update_page_content', {
          id: privacyPage.id,
          content: privacyContent,
        }));
      } else {
        // Create new page if it doesn't exist
        const formData = new FormData();
        formData.append('title', 'Privacy Policy');
        formData.append('slug', 'privacy-policy');
        formData.append('content', privacyContent);
        return ensureOk(await client.post('/api/admin/add_page', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        }));
      }
    },
    onSuccess: () => {
      toast.success('Privacy Policy saved successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-pages'] });
      setPrivacyDialogOpen(false);
    },
    onError: (err: any) => {
      console.error('Privacy Policy save error:', err);
      toast.error(errMsg(err, 'Failed to save Privacy Policy'));
    },
  });

  const saveTermsMutation = useMutation({
    mutationFn: async () => {
      const termsPage = data?.termsPage;
      if (termsPage?.id) {
        // Update existing page
        return ensureOk(await client.post('/api/admin/update_page_content', {
          id: termsPage.id,
          content: termsContent,
        }));
      } else {
        // Create new page if it doesn't exist
        const formData = new FormData();
        formData.append('title', 'Terms and Conditions');
        formData.append('slug', 'terms-and-conditions');
        formData.append('content', termsContent);
        return ensureOk(await client.post('/api/admin/add_page', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        }));
      }
    },
    onSuccess: () => {
      toast.success('Terms & Conditions saved successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-pages'] });
      setTermsDialogOpen(false);
    },
    onError: (err: any) => {
      console.error('Terms save error:', err);
      toast.error(errMsg(err, 'Failed to save Terms & Conditions'));
    },
  });

  const resetForm = () => {
    setFormData({ title: '', slug: '', content: '', image: null });
    setSlugTouched(false);
    setImagePreview(null);
  };

  const toSlug = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  const handleAddPage = () => {
    if (!formData.title.trim()) {
      toast.error('Page title is required');
      return;
    }
    if (!formData.slug.trim()) {
      toast.error('Page slug is required');
      return;
    }
    // Strip leading/trailing dashes left over from typing
    const cleanSlug = formData.slug.replace(/^-+|-+$/g, '');
    if (!cleanSlug) {
      toast.error('Slug must contain letters or numbers');
      return;
    }
    if (cleanSlug !== formData.slug) {
      formData.slug = cleanSlug;
      setFormData({ ...formData, slug: cleanSlug });
    }
    addMutation.mutate();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFormData({ ...formData, image: file });
    if (file) {
      setImagePreview(URL.createObjectURL(file));
    } else {
      setImagePreview(null);
    }
  };

  const handleDeleteClick = (page: Page) => {
    setPageToDelete(page);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (pageToDelete) {
      deleteMutation.mutate(pageToDelete.id);
    }
  };

  const pages: Page[] = data?.data || [];

  const getPageUrl = (image: string) => {
    if (!image) return '';
    if (image.startsWith('http')) return image;
    return `/media/${image}`;
  };

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
        Failed to load pages
      </Alert>
    );
  }

  return (
    <Box width="100%">
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          mb: 3,
          width: '100%',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: 'action.hover',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PageIcon sx={{ fontSize: 24, color: 'text.secondary' }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5 }}>
              Manage Pages
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px' }}>
              Add or delete custom pages for your website
            </Typography>
          </Box>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => refetch()}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            borderColor: 'divider',
            color: 'text.secondary',
            '&:hover': {
              borderColor: 'text.secondary',
              bgcolor: 'action.hover',
            },
          }}
        >
          Refresh
        </Button>
      </Box>

      {/* Legal Documents Section */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <LegalIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
          <Typography variant="subtitle2" fontWeight={600} color="text.secondary">
            Legal Documents
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="outlined"
            startIcon={<PrivacyIcon />}
            onClick={openPrivacyDialog}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              borderColor: '#dbeafe',
              bgcolor: '#eff6ff',
              color: '#1e40af',
              '&:hover': {
                borderColor: '#bfdbfe',
                bgcolor: '#dbeafe',
              },
            }}
          >
            Privacy Policy
          </Button>
          <Button
            variant="outlined"
            startIcon={<TermsIcon />}
            onClick={openTermsDialog}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              borderColor: '#fed7aa',
              bgcolor: '#ffedd5',
              color: '#c2410c',
              '&:hover': {
                borderColor: '#fdba74',
                bgcolor: '#fed7aa',
              },
            }}
          >
            Terms & Conditions
          </Button>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block', fontSize: '12px' }}>
          Public links:{' '}
          <a href="/privacy-policy" target="_blank" rel="noopener noreferrer">
            {window.location.origin}/privacy-policy
          </a>
          {' · '}
          <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer">
            {window.location.origin}/terms-and-conditions
          </a>
        </Typography>
      </Box>

      {/* Main Content - Two Column Layout */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '450px 1fr' }, gap: 3 }}>
        {/* Left Column - Add New Page */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            height: 'fit-content',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <AddIcon sx={{ fontSize: 18 }} />
            <Typography variant="subtitle1" fontWeight={600} sx={{ fontSize: '15px' }}>
              Add New Page
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {/* Page Title */}
            <Box>
              <Typography variant="caption" fontWeight={600} sx={{ mb: 0.5, display: 'block', fontSize: '12px' }}>
                Page Title <span style={{ color: '#d32f2f' }}>*</span>
              </Typography>
              <TextField
                fullWidth
                size="small"
                placeholder="Enter page title"
                value={formData.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setFormData({
                    ...formData,
                    title,
                    // Keep the slug in sync with the title until it is edited by hand
                    slug: slugTouched ? formData.slug : toSlug(title),
                  });
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    fontSize: '14px',
                    '& fieldset': { borderColor: 'divider' },
                    '&:hover fieldset': { borderColor: 'text.disabled' },
                    '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 12px',
                  },
                }}
              />
            </Box>

            {/* Content */}
            <Box>
              <Typography variant="caption" fontWeight={600} sx={{ mb: 0.5, display: 'block', fontSize: '12px' }}>
                Content (HTML)
              </Typography>
              <TextField
                fullWidth
                multiline
                rows={3}
                size="small"
                placeholder="<p>Hello World!</p>"
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    fontSize: '13px',
                    fontFamily: 'monospace',
                    '& fieldset': { borderColor: 'divider' },
                    '&:hover fieldset': { borderColor: 'text.disabled' },
                    '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 12px',
                  },
                }}
              />
            </Box>

            {/* Slug */}
            <Box>
              <Typography variant="caption" fontWeight={600} sx={{ mb: 0.5, display: 'block', fontSize: '12px' }}>
                Slug (URL) <span style={{ color: '#d32f2f' }}>*</span>
              </Typography>
              <TextField
                fullWidth
                size="small"
                placeholder="about-us"
                value={formData.slug}
                onChange={(e) => {
                  setSlugTouched(e.target.value !== '');
                  setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-{2,}/g, '-') });
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    fontSize: '14px',
                    '& fieldset': { borderColor: 'divider' },
                    '&:hover fieldset': { borderColor: 'text.disabled' },
                    '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 12px',
                  },
                }}
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block', fontSize: '11px' }}>
                URL-friendly identifier (e.g., about-us)
              </Typography>
            </Box>

            {/* Image Upload */}
            <Box>
              <Button
                component="label"
                variant="outlined"
                fullWidth
                startIcon={<CloudUploadIcon />}
                sx={{
                  textTransform: 'none',
                  height: 38,
                  fontSize: '13px',
                  borderStyle: 'dashed',
                  borderWidth: 2,
                  borderColor: 'divider',
                  color: 'text.secondary',
                  '&:hover': {
                    borderWidth: 2,
                    borderStyle: 'dashed',
                    borderColor: 'text.secondary',
                    bgcolor: 'action.hover',
                  },
                }}
              >
                Select Page Image
                <input
                  type="file"
                  hidden
                  accept="image/*"
                  onChange={handleFileSelect}
                />
              </Button>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block', fontSize: '11px' }}>
                PNG, JPEG, JPG
              </Typography>
            </Box>

            {imagePreview && (
              <Paper
                elevation={0}
                sx={{
                  p: 1.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 1.5,
                  bgcolor: 'action.hover',
                  textAlign: 'center',
                }}
              >
                <img
                  src={imagePreview}
                  alt="Preview"
                  style={{
                    maxWidth: '100%',
                    maxHeight: 80,
                    objectFit: 'contain',
                    borderRadius: 6,
                  }}
                />
              </Paper>
            )}

            {/* Add Button */}
            <Button
              variant="contained"
              fullWidth
              startIcon={<AddIcon />}
              onClick={handleAddPage}
              disabled={addMutation.isPending || !formData.title.trim() || !formData.slug.trim()}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                height: 38,
                fontSize: '14px',
                mt: 0.5,
                bgcolor: '#1a1a1a',
                '&:hover': { bgcolor: '#000' },
                borderRadius: 1.5,
              }}
            >
              {addMutation.isPending ? <CircularProgress size={18} sx={{ color: 'white' }} /> : 'Add'}
            </Button>
          </Box>
        </Paper>

        {/* Right Column - Existing Pages */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            minHeight: 400,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
            <Typography variant="subtitle1" fontWeight={600} sx={{ fontSize: '15px' }}>
              Existing Pages
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '12px' }}>
              {pages.length} {pages.length === 1 ? 'page' : 'pages'}
            </Typography>
          </Box>

          {isLoading ? (
            <PageLoader inline subtitle="Loading pages…" />
          ) : pages.length === 0 ? (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 280,
                textAlign: 'center',
              }}
            >
              <NoPageIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1.5 }} />
              <Typography variant="subtitle1" color="text.secondary" gutterBottom sx={{ fontSize: '15px', fontWeight: 600 }}>
                No pages yet
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '12px' }}>
                Add your first page using the form on the left
              </Typography>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {pages.map((page) => (
                <Card
                  key={page.id}
                  elevation={0}
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1.5,
                    transition: 'all 0.2s',
                    '&:hover': {
                      borderColor: 'text.secondary',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                    },
                  }}
                >
                  <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                      {/* Page Image or Icon */}
                      <Box
                        sx={{
                          width: 48,
                          height: 48,
                          borderRadius: 1,
                          bgcolor: 'action.hover',
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                        }}
                      >
                        {page.image ? (
                          <img
                            src={getPageUrl(page.image)}
                            alt={page.title}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                            }}
                            onError={(e: any) => {
                              e.target.style.display = 'none';
                            }}
                          />
                        ) : (
                          <PageIcon sx={{ fontSize: 24, color: 'text.secondary' }} />
                        )}
                      </Box>

                      {/* Page Info */}
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          variant="subtitle2"
                          fontWeight={600}
                          sx={{
                            fontSize: '14px',
                            mb: 0.5,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {page.title}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            fontSize: '12px',
                            fontFamily: 'monospace',
                            display: 'block',
                          }}
                        >
                          /{page.slug}
                        </Typography>
                      </Box>

                      {/* View Button */}
                      <IconButton
                        size="small"
                        component="a"
                        href={publicPageUrl(page.slug)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View page"
                        sx={{ width: 28, height: 28, color: 'text.secondary' }}
                      >
                        <ViewIcon sx={{ fontSize: 16 }} />
                      </IconButton>

                      {/* Delete Button */}
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteClick(page)}
                        disabled={deleteMutation.isPending}
                        sx={{
                          width: 28,
                          height: 28,
                          color: 'text.secondary',
                          '&:hover': {
                            color: '#d32f2f',
                            bgcolor: '#fee',
                          },
                        }}
                      >
                        <DeleteIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </Paper>
      </Box>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Page</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete the page <strong>"{pageToDelete?.title}"</strong>? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteConfirm}
            disabled={deleteMutation.isPending}
            sx={{ textTransform: 'none' }}
          >
            {deleteMutation.isPending ? <CircularProgress size={20} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Privacy Policy Dialog */}
      <Dialog 
        open={privacyDialogOpen} 
        onClose={() => setPrivacyDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
          <PrivacyIcon sx={{ color: '#1e40af' }} />
          Privacy Policy
          <IconButton
            onClick={() => setPrivacyDialogOpen(false)}
            sx={{ ml: 'auto', color: 'text.secondary' }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Box>
            <Typography variant="caption" fontWeight={600} sx={{ mb: 1, display: 'block', fontSize: '12px' }}>
              Content (HTML)
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={12}
              value={privacyContent}
              onChange={(e) => setPrivacyContent(e.target.value)}
              placeholder="<p>Hello world</p>"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 1.5,
                  fontSize: '13px',
                  fontFamily: 'monospace',
                  '& fieldset': { borderColor: 'divider' },
                  '&:hover fieldset': { borderColor: 'text.disabled' },
                  '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                },
                '& .MuiInputBase-input': {
                  padding: '12px',
                },
              }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, gap: 1 }}>
          <Button 
            onClick={() => setPrivacyDialogOpen(false)} 
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            startIcon={<CheckIcon />}
            onClick={() => savePrivacyMutation.mutate()}
            disabled={savePrivacyMutation.isPending}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              bgcolor: '#1a1a1a',
              '&:hover': { bgcolor: '#000' },
            }}
          >
            {savePrivacyMutation.isPending ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Terms & Conditions Dialog */}
      <Dialog 
        open={termsDialogOpen} 
        onClose={() => setTermsDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
          <TermsIcon sx={{ color: '#c2410c' }} />
          Terms & Conditions
          <IconButton
            onClick={() => setTermsDialogOpen(false)}
            sx={{ ml: 'auto', color: 'text.secondary' }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Box>
            <Typography variant="caption" fontWeight={600} sx={{ mb: 1, display: 'block', fontSize: '12px' }}>
              Content (HTML)
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={12}
              value={termsContent}
              onChange={(e) => setTermsContent(e.target.value)}
              placeholder="<p>Hello world</p>"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 1.5,
                  fontSize: '13px',
                  fontFamily: 'monospace',
                  '& fieldset': { borderColor: 'divider' },
                  '&:hover fieldset': { borderColor: 'text.disabled' },
                  '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                },
                '& .MuiInputBase-input': {
                  padding: '12px',
                },
              }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, gap: 1 }}>
          <Button 
            onClick={() => setTermsDialogOpen(false)} 
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            startIcon={<CheckIcon />}
            onClick={() => saveTermsMutation.mutate()}
            disabled={saveTermsMutation.isPending}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              bgcolor: '#1a1a1a',
              '&:hover': { bgcolor: '#000' },
            }}
          >
            {saveTermsMutation.isPending ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminPages;
