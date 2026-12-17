import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  CircularProgress,
  Grid,
  Tabs,
  Tab,
  IconButton,
  Typography,
  Alert,
  Link,
  LinearProgress,
} from '@mui/material';
import {
  Close as CloseIcon,
  ContactsOutlined as ContactIcon,
  Save as SaveIcon,
  CloudUpload as UploadIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  Description as FileIcon,
} from '@mui/icons-material';
import { useMutation } from '@tanstack/react-query';
import { client } from '../../../api/client';
import toast from 'react-hot-toast';

interface ContactDialogProps {
  open: boolean;
  onClose: () => void;
  contact: any;
  phonebook: any;
  onSuccess: () => void;
}

const ContactDialog = ({ open, onClose, contact, phonebook, onSuccess }: ContactDialogProps) => {
  const [activeTab, setActiveTab] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    var1: '',
    var2: '',
    var3: '',
    var4: '',
    var5: '',
  });

  // CSV Import state
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useState<any>(null);

  // Reset form when dialog opens/closes or contact changes
  useEffect(() => {
    if (contact) {
      setFormData({
        name: contact.name || '',
        mobile: contact.mobile || '',
        var1: contact.var1 || '',
        var2: contact.var2 || '',
        var3: contact.var3 || '',
        var4: contact.var4 || '',
        var5: contact.var5 || '',
      });
    } else {
      setFormData({
        name: '',
        mobile: '',
        var1: '',
        var2: '',
        var3: '',
        var4: '',
        var5: '',
      });
    }
    setActiveTab(0);
    setFile(null);
  }, [contact, open]);

  // Create/Update contact mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      if (contact) {
        const response = await client.put('/api/phonebook/edit_contact', {
          ...data,
          contactId: contact.id,
        });
        return response.data;
      } else {
        const response = await client.post('/api/phonebook/add_single_contact', {
          ...data,
          id: phonebook.id,
          phonebook_name: phonebook.name,
        });
        return response.data;
      }
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.msg);
        onSuccess();
      } else {
        toast.error(data.msg);
      }
    },
    onError: () => {
      toast.error('Failed to save contact');
    },
  });

  // CSV Import mutation
  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('id', phonebook.id);
      formData.append('phonebook_name', phonebook.name);

      const response = await client.post('/api/phonebook/import_contacts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.msg);
        onSuccess();
        setFile(null);
      } else {
        toast.error(data.msg);
      }
    },
    onError: () => {
      toast.error('Failed to import contacts');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (activeTab === 0) {
      // Manual Entry
      if (!formData.mobile.trim()) {
        toast.error('Mobile number is required');
        return;
      }
      createMutation.mutate(formData);
    } else {
      // CSV Import
      if (!file) {
        toast.error('Please select a CSV file');
        return;
      }
      importMutation.mutate(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.endsWith('.csv')) {
        setFile(droppedFile);
      } else {
        toast.error('Please upload a CSV file');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.name.endsWith('.csv')) {
        setFile(selectedFile);
      } else {
        toast.error('Please upload a CSV file');
      }
    }
  };

  const downloadSampleCSV = () => {
    const csvContent = 'name,mobile,var1,var2,var3,var4,var5\nJohn Doe,+1234567890,Value1,Value2,Value3,Value4,Value5\nJane Smith,+9876543210,Data1,Data2,Data3,Data4,Data5';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'phonebook_sample.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const isLoading = createMutation.isPending || importMutation.isPending;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 2 } }}>
      <form onSubmit={handleSubmit}>
        {/* Header */}
        <Box sx={{ p: 2, pb: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ 
              bgcolor: '#000', 
              borderRadius: 1.5, 
              p: 1, 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <ContactIcon sx={{ color: 'white', fontSize: 20 }} />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '15px' }}>
              Add Contacts — {phonebook?.name || 'Unknown'}
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small" disabled={isLoading}>
            <CloseIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Box>

        {/* Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
          <Tabs
            value={activeTab}
            onChange={(_, val) => setActiveTab(val)}
            sx={{
              minHeight: 40,
              '& .MuiTab-root': {
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '13px',
                minHeight: 40,
                px: 2,
                py: 1,
                borderRadius: '6px 6px 0 0',
                color: '#666',
                '&.Mui-selected': {
                  color: 'white',
                  bgcolor: '#000',
                },
              },
              '& .MuiTabs-indicator': {
                display: 'none',
              },
            }}
          >
            <Tab label="Manual Entry" />
            <Tab label="Import CSV" disabled={!!contact} />
          </Tabs>
        </Box>

        <DialogContent sx={{ p: 2, pb: 1.5 }}>
          {activeTab === 0 ? (
            // Manual Entry Tab
            <Box>
              <Grid container spacing={1.5}>
                {/* Contact Name and Mobile Number */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Contact Name"
                    placeholder="Contact Name"
                    fullWidth
                    size="small"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    disabled={isLoading}
                    sx={{ '& .MuiInputBase-root': { borderRadius: 1.5 } }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Mobile Number"
                    placeholder="Mobile Number"
                    fullWidth
                    size="small"
                    required
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    disabled={isLoading}
                    sx={{ '& .MuiInputBase-root': { borderRadius: 1.5 } }}
                  />
                </Grid>
              </Grid>

              {/* Additional Fields Section */}
              <Box sx={{ mt: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <FileIcon sx={{ fontSize: 16, color: '#666' }} />
                  <Typography sx={{ fontSize: '12px', fontWeight: 600, color: '#666' }}>
                    Additional Fields
                  </Typography>
                </Box>

                <Grid container spacing={1.5}>
                  {/* Variable 1, 2, 3 */}
                  <Grid item xs={12} sm={4}>
                    <TextField
                      placeholder="Variable 1"
                      fullWidth
                      size="small"
                      value={formData.var1}
                      onChange={(e) => setFormData({ ...formData, var1: e.target.value })}
                      disabled={isLoading}
                      sx={{ '& .MuiInputBase-root': { borderRadius: 1.5 } }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={4}>
                    <TextField
                      placeholder="Variable 2"
                      fullWidth
                      size="small"
                      value={formData.var2}
                      onChange={(e) => setFormData({ ...formData, var2: e.target.value })}
                      disabled={isLoading}
                      sx={{ '& .MuiInputBase-root': { borderRadius: 1.5 } }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={4}>
                    <TextField
                      placeholder="Variable 3"
                      fullWidth
                      size="small"
                      value={formData.var3}
                      onChange={(e) => setFormData({ ...formData, var3: e.target.value })}
                      disabled={isLoading}
                      sx={{ '& .MuiInputBase-root': { borderRadius: 1.5 } }}
                    />
                  </Grid>

                  {/* Variable 4, 5 */}
                  <Grid item xs={12} sm={6}>
                    <TextField
                      placeholder="Variable 4"
                      fullWidth
                      size="small"
                      value={formData.var4}
                      onChange={(e) => setFormData({ ...formData, var4: e.target.value })}
                      disabled={isLoading}
                      sx={{ '& .MuiInputBase-root': { borderRadius: 1.5 } }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      placeholder="Variable 5"
                      fullWidth
                      size="small"
                      value={formData.var5}
                      onChange={(e) => setFormData({ ...formData, var5: e.target.value })}
                      disabled={isLoading}
                      sx={{ '& .MuiInputBase-root': { borderRadius: 1.5 } }}
                    />
                  </Grid>
                </Grid>
              </Box>
            </Box>
          ) : (
            // Import CSV Tab
            <Box>
              <Alert severity="info" sx={{ mb: 1.5, fontSize: '11px', borderRadius: 1.5, py: 0.5 }}>
                Upload CSV: name, mobile, var1, var2, var3, var4, var5.{' '}
                <Link
                  component="button"
                  type="button"
                  onClick={downloadSampleCSV}
                  sx={{ fontSize: '11px', fontWeight: 600 }}
                >
                  Download sample
                </Link>
              </Alert>

              {/* Drop Zone */}
              <Box
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef[0]?.click()}
                sx={{
                  border: `2px dashed ${dragActive ? '#000' : '#e0e0e0'}`,
                  borderRadius: 2,
                  p: 3,
                  textAlign: 'center',
                  bgcolor: dragActive ? 'rgba(0, 0, 0, 0.02)' : '#fafafa',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  '&:hover': {
                    bgcolor: 'rgba(0, 0, 0, 0.02)',
                    borderColor: '#000',
                  },
                }}
              >
                <input
                  ref={(ref) => fileInputRef[0] = ref}
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />

                {!file ? (
                  <>
                    <UploadIcon sx={{ fontSize: 40, color: '#bdbdbd', mb: 1 }} />
                    <Typography variant="body1" sx={{ mb: 0.5, fontWeight: 500, fontSize: '14px' }}>
                      Drop your CSV file here
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px' }}>
                      or click to browse
                    </Typography>
                  </>
                ) : (
                  <>
                    {importMutation.isSuccess ? (
                      <SuccessIcon sx={{ fontSize: 40, color: '#4caf50', mb: 1 }} />
                    ) : importMutation.isError ? (
                      <ErrorIcon sx={{ fontSize: 40, color: '#f44336', mb: 1 }} />
                    ) : (
                      <FileIcon sx={{ fontSize: 40, color: '#000', mb: 1 }} />
                    )}
                    <Typography variant="body1" sx={{ mb: 0.5, fontWeight: 500, fontSize: '14px' }}>
                      {file.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px' }}>
                      {(file.size / 1024).toFixed(2)} KB
                    </Typography>
                  </>
                )}
              </Box>

              {importMutation.isPending && (
                <Box sx={{ mt: 1.5 }}>
                  <LinearProgress />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: 'center', fontSize: '12px' }}>
                    Importing contacts...
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2, pt: 0, justifyContent: 'center' }}>
          <Button
            type="submit"
            variant="contained"
            disabled={isLoading}
            startIcon={isLoading ? <CircularProgress size={14} color="inherit" /> : <SaveIcon />}
            sx={{
              bgcolor: '#000',
              color: 'white',
              borderRadius: 1.5,
              px: 3,
              py: 0.75,
              fontSize: '13px',
              fontWeight: 600,
              textTransform: 'none',
              '&:hover': {
                bgcolor: '#333',
              },
              '&:disabled': {
                bgcolor: '#e0e0e0',
                color: '#999',
              },
            }}
          >
            {activeTab === 0 ? 'Save Contact' : 'Import Contacts'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default ContactDialog;
