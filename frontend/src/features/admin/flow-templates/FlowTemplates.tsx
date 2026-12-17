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
  TextField,
} from '@mui/material';
import { DataTable } from '../../../components/common/DataTable';
import { GridColDef } from '@mui/x-data-grid';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  Visibility as ViewIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../../api/admin.service';
import toast from 'react-hot-toast';

interface FlowTemplate {
  id: number;
  name: string;
  category?: string;
  data?: Record<string, any>;
  created_at?: string;
}

const AdminFlowTemplates = () => {
  const queryClient = useQueryClient();
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<FlowTemplate | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-flow-templates'],
    queryFn: async () => {
      const res = await adminAPI.getFlowTemplates();
      return res.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminAPI.deleteFlowTemplate(id),
    onSuccess: () => {
      toast.success('Template deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-flow-templates'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to delete template');
    },
  });

  const templates: FlowTemplate[] = data?.data || [];

  const columns: GridColDef[] = [
    { field: 'id', headerName: 'ID', width: 80 },
    { field: 'name', headerName: 'Name', flex: 1, minWidth: 200 },
    { field: 'category', headerName: 'Category', width: 180 },
    { field: 'created_at', headerName: 'Created', width: 180 },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 180,
      sortable: false,
      renderCell: (params) => (
        <Box display="flex" gap={0.5}>
          <IconButton
            color="primary"
            size="small"
            onClick={() => {
              setSelectedTemplate(params.row);
              setViewDialogOpen(true);
            }}
          >
            <ViewIcon fontSize="small" />
          </IconButton>
          <IconButton
            color="error"
            size="small"
            onClick={() => deleteMutation.mutate(params.row.id)}
            disabled={deleteMutation.isPending}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>
      ),
    },
  ];

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        Failed to load flow templates
      </Alert>
    );
  }

  return (
    <Box>
      <Typography variant="h5" fontWeight="bold" gutterBottom>
        Flow Templates
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Manage chatbot flow templates
      </Typography>

      {isLoading ? (
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      ) : templates.length === 0 ? (
        <Alert severity="info">No flow templates found.</Alert>
      ) : (
        <DataTable rows={templates} columns={columns} />
      )}

      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Typography variant="h6" fontWeight="bold">
              Template Data Preview
            </Typography>
            <IconButton onClick={() => setViewDialogOpen(false)} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedTemplate && (
            <Box display="flex" flexDirection="column" gap={2}>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Name
                </Typography>
                <Typography variant="body1">{selectedTemplate.name}</Typography>
              </Box>
              {selectedTemplate.category && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Category
                  </Typography>
                  <Typography variant="body1">{selectedTemplate.category}</Typography>
                </Box>
              )}
              {selectedTemplate.data && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Flow Data
                  </Typography>
                  <Box
                    sx={{
                      bgcolor: 'action.hover',
                      p: 2,
                      borderRadius: 1,
                      overflow: 'auto',
                      maxHeight: 400,
                    }}
                  >
                    <pre style={{ fontSize: 12, margin: 0 }}>
                      {JSON.stringify(selectedTemplate.data, null, 2)}
                    </pre>
                  </Box>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminFlowTemplates;
