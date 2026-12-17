import { useState, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  LinearProgress,
  Alert,
  Link,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
} from '@mui/icons-material';
import { useMutation } from '@tanstack/react-query';
import { client } from '../../../api/client';
import toast from 'react-hot-toast';

interface ImportDialogProps {
  open: boolean;
  onClose: () => void;
  phonebook: any;
  onSuccess: () => void;
}

const ImportDialog = ({ open, onClose, phonebook, onSuccess }: ImportDialogProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleUpload = () => {
    if (!phonebook) {
      toast.error('Please select a phonebook first');
      return;
    }
    if (!file) {
      toast.error('Please select a file');
      return;
    }
    importMutation.mutate(file);
  };

  const handleClose = () => {
    if (!importMutation.isPending) {
      setFile(null);
      onClose();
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

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Import Contacts from CSV</DialogTitle>

      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {/* Instructions */}
          <Alert severity="info" sx={{ fontSize: '12px' }}>
            Upload a CSV file with columns: name, mobile, var1, var2, var3, var4, var5.
            Mobile number is required.{' '}
            <Link
              component="button"
              onClick={downloadSampleCSV}
              sx={{ fontSize: '12px', fontWeight: 600 }}
            >
              Download sample CSV
            </Link>
          </Alert>

          {!phonebook && (
            <Alert severity="warning" sx={{ fontSize: '12px' }}>
              Please select a phonebook before importing contacts.
            </Alert>
          )}

          {phonebook && (
            <Alert severity="success" sx={{ fontSize: '12px' }}>
              Importing to: <strong>{phonebook.name}</strong>
            </Alert>
          )}

          {/* Drop Zone */}
          <Box
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            sx={{
              border: `2px dashed ${dragActive ? '#2196f3' : '#e0e0e0'}`,
              borderRadius: 2,
              p: 4,
              textAlign: 'center',
              bgcolor: dragActive ? 'rgba(33, 150, 243, 0.05)' : '#fafafa',
              cursor: 'pointer',
              transition: 'all 0.2s',
              '&:hover': {
                bgcolor: 'rgba(33, 150, 243, 0.05)',
                borderColor: '#2196f3',
              },
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />

            {!file ? (
              <>
                <UploadIcon
                  sx={{ fontSize: 48, color: '#bdbdbd', mb: 2 }}
                />
                <Typography variant="body1" sx={{ mb: 0.5, fontWeight: 500 }}>
                  Drop your CSV file here
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  or click to browse
                </Typography>
              </>
            ) : (
              <>
                {importMutation.isSuccess ? (
                  <SuccessIcon
                    sx={{ fontSize: 48, color: '#4caf50', mb: 2 }}
                  />
                ) : importMutation.isError ? (
                  <ErrorIcon
                    sx={{ fontSize: 48, color: '#f44336', mb: 2 }}
                  />
                ) : (
                  <UploadIcon
                    sx={{ fontSize: 48, color: '#2196f3', mb: 2 }}
                  />
                )}
                <Typography variant="body1" sx={{ mb: 0.5, fontWeight: 500 }}>
                  {file.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {(file.size / 1024).toFixed(2)} KB
                </Typography>
              </>
            )}
          </Box>

          {/* Progress */}
          {importMutation.isPending && (
            <Box>
              <LinearProgress />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
                Importing contacts...
              </Typography>
            </Box>
          )}

          {/* Success Message */}
          {importMutation.isSuccess && (
            <Alert severity="success">
              Contacts imported successfully!
            </Alert>
          )}

          {/* Error Message */}
          {importMutation.isError && (
            <Alert severity="error">
              Failed to import contacts. Please check your CSV format.
            </Alert>
          )}
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={importMutation.isPending}>
          {importMutation.isSuccess ? 'Close' : 'Cancel'}
        </Button>
        {!importMutation.isSuccess && (
          <Button
            variant="contained"
            onClick={handleUpload}
            disabled={!file || importMutation.isPending || !phonebook}
          >
            {importMutation.isPending ? 'Importing...' : 'Import'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default ImportDialog;
