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
  Typography,
  Alert,
  Paper,
  Tooltip,
  Stack,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Close as CloseIcon,
  CloudUpload as CloudUploadIcon,
  Refresh as RefreshIcon,
  Handshake as PartnerIcon,
  ImageNotSupported as NoImageIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../../api/admin.service';
import PageLoader from '../../../components/common/PageLoader';
import toast from 'react-hot-toast';

interface Brand {
  id: number;
  filename: string;
  name?: string;
}

const AdminPartners = () => {
  const queryClient = useQueryClient();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [brandToDelete, setBrandToDelete] = useState<Brand | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-brands'],
    queryFn: async () => {
      const res = await adminAPI.getBrands();
      return res.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      if (selectedFile) fd.append('file', selectedFile);
      return adminAPI.addBrand(fd);
    },
    onSuccess: () => {
      toast.success('Partner logo uploaded successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-brands'] });
      setSelectedFile(null);
      setImagePreview(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to upload logo');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminAPI.deleteBrand(id),
    onSuccess: () => {
      toast.success('Partner logo deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-brands'] });
      setDeleteDialogOpen(false);
      setBrandToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to delete logo');
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    if (file) {
      setImagePreview(URL.createObjectURL(file));
    } else {
      setImagePreview(null);
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      addMutation.mutate();
    }
  };

  const handleDeleteClick = (brand: Brand) => {
    setBrandToDelete(brand);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (brandToDelete) {
      deleteMutation.mutate(brandToDelete.id);
    }
  };

  const brands: Brand[] = data?.data || [];

  const getLogoUrl = (filename: string) => {
    if (!filename) return '';
    if (filename.startsWith('http')) return filename;
    return `/media/${filename}`;
  };

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
        Failed to load partners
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
            <PartnerIcon sx={{ fontSize: 24, color: 'text.secondary' }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5 }}>
              Partner Logos
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px' }}>
              Add or manage partner logos displayed on your website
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
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '320px 1fr' }, gap: 3 }}>
        {/* Left Column - Upload Area */}
        <Paper
          elevation={0}
          sx={{
            p: 3,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            height: 'fit-content',
          }}
        >
          <Box sx={{ textAlign: 'center' }}>
            {/* Upload Icon */}
            <Box
              sx={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                bgcolor: 'action.hover',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <CloudUploadIcon sx={{ fontSize: 40, color: 'text.secondary' }} />
            </Box>

            <Typography variant="h6" fontWeight={600} sx={{ mb: 0.5 }}>
              Click to upload logo
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              PNG, JPEG, JPG — max 200KB
            </Typography>

            {/* File Input Button */}
            <Button
              component="label"
              variant="outlined"
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                width: '100%',
                mb: 2,
                borderColor: 'divider',
                color: 'text.secondary',
                '&:hover': {
                  borderColor: 'text.secondary',
                  bgcolor: 'action.hover',
                },
              }}
            >
              Browse files
              <input
                type="file"
                hidden
                accept="image/*"
                onChange={handleFileSelect}
              />
            </Button>

            {/* Image Preview */}
            {imagePreview && (
              <Box sx={{ mt: 2 }}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 2,
                    bgcolor: 'action.hover',
                  }}
                >
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                    Preview
                  </Typography>
                  <img
                    src={imagePreview}
                    alt="Preview"
                    style={{
                      maxWidth: '100%',
                      maxHeight: 120,
                      objectFit: 'contain',
                      borderRadius: 4,
                    }}
                  />
                </Paper>
                <Button
                  variant="contained"
                  fullWidth
                  onClick={handleUpload}
                  disabled={addMutation.isPending}
                  sx={{
                    mt: 2,
                    textTransform: 'none',
                    fontWeight: 600,
                    bgcolor: '#1a1a1a',
                    '&:hover': { bgcolor: '#000' },
                  }}
                >
                  {addMutation.isPending ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Upload Logo'}
                </Button>
              </Box>
            )}
          </Box>
        </Paper>

        {/* Right Column - Existing Logos */}
        <Paper
          elevation={0}
          sx={{
            p: 3,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            minHeight: 400,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" fontWeight={600}>
              Existing Logos
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {brands.length} {brands.length === 1 ? 'logo' : 'logos'}
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Hover a logo and click delete
          </Typography>

          {isLoading ? (
            <PageLoader inline subtitle="Loading partners…" />
          ) : brands.length === 0 ? (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 300,
                textAlign: 'center',
              }}
            >
              <NoImageIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No logos yet
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Upload your first partner logo on the left
              </Typography>
            </Box>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
                gap: 2,
              }}
            >
              {brands.map((brand) => (
                <Box
                  key={brand.id}
                  sx={{
                    position: 'relative',
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 2,
                    p: 2,
                    bgcolor: 'action.hover',
                    transition: 'all 0.2s',
                    '&:hover': {
                      borderColor: 'text.secondary',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                      '& .delete-button': {
                        opacity: 1,
                      },
                    },
                  }}
                >
                  {/* Delete Button - Hidden by default, shown on hover */}
                  <IconButton
                    className="delete-button"
                    size="small"
                    onClick={() => handleDeleteClick(brand)}
                    disabled={deleteMutation.isPending}
                    sx={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      bgcolor: 'background.paper',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                      width: 28,
                      height: 28,
                      opacity: 0,
                      transition: 'opacity 0.2s',
                      '&:hover': {
                        bgcolor: '#fee',
                        color: '#d32f2f',
                      },
                    }}
                  >
                    <DeleteIcon sx={{ fontSize: 16 }} />
                  </IconButton>

                  {/* Logo Image */}
                  <Box
                    sx={{
                      width: '100%',
                      height: 100,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: 'background.paper',
                      borderRadius: 1,
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      src={getLogoUrl(brand.filename)}
                      alt={`Partner ${brand.id}`}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain',
                      }}
                      onError={(e: any) => {
                        e.target.style.display = 'none';
                        e.target.parentElement.innerHTML = '<div style="color: #ccc; font-size: 12px;">No Image</div>';
                      }}
                    />
                  </Box>

                  {/* Logo ID */}
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      display: 'block',
                      mt: 1,
                      textAlign: 'center',
                      fontSize: '11px',
                    }}
                  >
                    ID: {brand.id}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}
        </Paper>
      </Box>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Partner Logo</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete logo <strong>#{brandToDelete?.id}</strong>? This action cannot be undone.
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

export default AdminPartners;
