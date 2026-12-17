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
  Avatar,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  CloudUpload as CloudUploadIcon,
  Refresh as RefreshIcon,
  FormatQuote as QuoteIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../../api/admin.service';
import PageLoader from '../../../components/common/PageLoader';
import toast from 'react-hot-toast';

interface Testimonial {
  id: number;
  title: string;
  description: string;
  reviewer_name: string;
  position: string;
  image?: string;
}

const AdminTestimonials = () => {
  const queryClient = useQueryClient();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [testimonialToDelete, setTestimonialToDelete] = useState<Testimonial | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    reviewer_name: '',
    position: '',
    image: null as File | null,
  });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-testimonials'],
    queryFn: async () => {
      const res = await adminAPI.getTestimonials();
      return res.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('title', formData.title);
      fd.append('description', formData.description);
      fd.append('reviewer_name', formData.reviewer_name);
      fd.append('position', formData.position);
      if (formData.image) fd.append('image', formData.image);
      return adminAPI.addTestimonial(fd);
    },
    onSuccess: () => {
      toast.success('Testimonial added successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-testimonials'] });
      resetForm();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to add testimonial');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminAPI.deleteTestimonial(id),
    onSuccess: () => {
      toast.success('Testimonial deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-testimonials'] });
      setDeleteDialogOpen(false);
      setTestimonialToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to delete testimonial');
    },
  });

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      reviewer_name: '',
      position: '',
      image: null,
    });
    setImagePreview(null);
  };

  const handleAddTestimonial = () => {
    if (!formData.title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!formData.description.trim()) {
      toast.error('Description is required');
      return;
    }
    if (!formData.reviewer_name.trim()) {
      toast.error('Reviewer name is required');
      return;
    }
    if (!formData.position.trim()) {
      toast.error('Reviewer position is required');
      return;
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

  const handleDeleteClick = (testimonial: Testimonial) => {
    setTestimonialToDelete(testimonial);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (testimonialToDelete) {
      deleteMutation.mutate(testimonialToDelete.id);
    }
  };

  const testimonials: Testimonial[] = data?.data || [];

  const getImageUrl = (image: string) => {
    if (!image) return '';
    if (image.startsWith('http')) return image;
    return `/media/${image}`;
  };

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
        Failed to load testimonials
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
            <QuoteIcon sx={{ fontSize: 24, color: 'text.secondary' }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5 }}>
              Testimonial
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px' }}>
              Add or delete customer testimonials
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

      {/* Main Content - Two Column Layout */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '340px 1fr' }, gap: 3 }}>
        {/* Left Column - Add New Testimonial */}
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
              Add New Testimonial
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {/* Title */}
            <TextField
              fullWidth
              size="small"
              placeholder="Title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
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

            {/* Description */}
            <TextField
              fullWidth
              multiline
              rows={3}
              size="small"
              placeholder="Description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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

            {/* Reviewer Name */}
            <TextField
              fullWidth
              size="small"
              placeholder="Reviewer Name"
              value={formData.reviewer_name}
              onChange={(e) => setFormData({ ...formData, reviewer_name: e.target.value })}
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

            {/* Reviewer Position */}
            <TextField
              fullWidth
              size="small"
              placeholder="Reviewer Position"
              value={formData.position}
              onChange={(e) => setFormData({ ...formData, position: e.target.value })}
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

            {/* Image Upload */}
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
              Upload Image (Optional)
              <input
                type="file"
                hidden
                accept="image/*"
                onChange={handleFileSelect}
              />
            </Button>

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
              onClick={handleAddTestimonial}
              disabled={
                addMutation.isPending ||
                !formData.title.trim() ||
                !formData.description.trim() ||
                !formData.reviewer_name.trim() ||
                !formData.position.trim()
              }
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

        {/* Right Column - Existing Testimonials */}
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
              Existing Testimonials
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '12px' }}>
              {testimonials.length} {testimonials.length === 1 ? 'item' : 'items'}
            </Typography>
          </Box>

          {isLoading ? (
            <PageLoader inline subtitle="Loading testimonials…" />
          ) : testimonials.length === 0 ? (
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
              <QuoteIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1.5 }} />
              <Typography variant="subtitle1" color="text.secondary" gutterBottom sx={{ fontSize: '15px', fontWeight: 600 }}>
                No testimonials yet
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '12px' }}>
                Add your first testimonial using the form on the left
              </Typography>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {testimonials.map((testimonial) => (
                <Card
                  key={testimonial.id}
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
                      {/* Reviewer Image or Icon */}
                      <Avatar
                        src={testimonial.image ? getImageUrl(testimonial.image) : ''}
                        sx={{
                          width: 48,
                          height: 48,
                          bgcolor: 'action.hover',
                          color: 'text.disabled',
                        }}
                      >
                        {!testimonial.image && <PersonIcon />}
                      </Avatar>

                      {/* Testimonial Info */}
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          variant="subtitle2"
                          fontWeight={600}
                          sx={{
                            fontSize: '14px',
                            mb: 0.5,
                          }}
                        >
                          {testimonial.title}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            fontSize: '13px',
                            mb: 1,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                          }}
                        >
                          {testimonial.description}
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                          <Typography
                            variant="caption"
                            fontWeight={600}
                            sx={{ fontSize: '12px', color: 'text.secondary' }}
                          >
                            {testimonial.reviewer_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '12px' }}>
                            • {testimonial.position}
                          </Typography>
                        </Box>
                      </Box>

                      {/* Delete Button */}
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteClick(testimonial)}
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
        <DialogTitle>Delete Testimonial</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete the testimonial by{' '}
            <strong>"{testimonialToDelete?.reviewer_name}"</strong>? This action cannot be undone.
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
    </Box>
  );
};

export default AdminTestimonials;
