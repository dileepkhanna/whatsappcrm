import { useState, useEffect } from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Checkbox,
  Button,
  Typography,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import { waFormsAPI, FormSubmission } from '../../../api/waforms.service';
import toast from 'react-hot-toast';

const FormSubmissions = () => {
  const [submissions, setSubmissions] = useState<FormSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<number[]>([]);
  const [viewSubmission, setViewSubmission] = useState<FormSubmission | null>(null);

  // Load submissions
  const loadSubmissions = async () => {
    try {
      setLoading(true);
      const response = await waFormsAPI.getSubmissions();
      if (response.data.success) {
        setSubmissions(response.data.data);
      }
    } catch (error: any) {
      toast('Failed to load submissions', { icon: '❌' });
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  // Delete selected submissions
  const handleDeleteSelected = async () => {
    if (selected.length === 0) return;
    if (!confirm(`Delete ${selected.length} submission(s)?`)) return;

    try {
      const response = await waFormsAPI.deleteSubmissions(selected);
      if (response.data.success) {
        toast.success(response.data.msg);
        loadSubmissions();
        setSelected([]);
      } else {
        toast(response.data.msg, { icon: '❌' });
      }
    } catch (error: any) {
      toast('Failed to delete submissions', { icon: '❌' });
      console.error(error);
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (submissions.length === 0) {
      toast('No submissions to export', { icon: 'ℹ️' });
      return;
    }

    // Collect all unique field names from all submissions
    const allFieldNames = new Set<string>();
    submissions.forEach(s => {
      if (s.payload && typeof s.payload === 'object') {
        Object.keys(s.payload).forEach(key => {
          if (key !== 'flow_token') { // Exclude internal fields
            allFieldNames.add(key);
          }
        });
      }
    });

    const fieldNames = Array.from(allFieldNames).sort();

    // Prepare CSV data with dynamic columns
    const headers = ['ID', 'Form Name', 'Phone Number', 'Date', ...fieldNames];
    
    const rows = submissions.map(s => {
      const baseData = [
        s.id,
        s.form_name,
        s.from_phone,
        new Date(s.createdAt).toLocaleString(),
      ];

      // Add field values in the same order as headers
      const fieldValues = fieldNames.map(fieldName => {
        const value = s.payload?.[fieldName];
        if (value === undefined || value === null) return '';
        if (Array.isArray(value)) return value.join(', ');
        if (typeof value === 'object') return JSON.stringify(value);
        return String(value);
      });

      return [...baseData, ...fieldValues];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    // Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `form_submissions_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    toast.success(`Exported ${submissions.length} submission(s)`);
  };

  // Toggle selection
  const handleToggleSelect = (id: number) => {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    if (selected.length === submissions.length) {
      setSelected([]);
    } else {
      setSelected(submissions.map(s => s.id));
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (submissions.length === 0) {
    return (
      <Box display="flex" flexDirection="column" alignItems="center" py={8}>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          No submissions yet
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Submissions will appear here when users fill out your forms.
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Toolbar */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Box>
          {selected.length > 0 && (
            <>
              <Chip label={`${selected.length} selected`} sx={{ mr: 1 }} />
              <Button
                size="small"
                color="error"
                startIcon={<DeleteIcon />}
                onClick={handleDeleteSelected}
              >
                Delete Selected
              </Button>
            </>
          )}
        </Box>
        <Button
          size="small"
          startIcon={<DownloadIcon />}
          onClick={handleExportCSV}
          variant="outlined"
        >
          Export CSV
        </Button>
      </Box>

      {/* Table */}
      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox
                  checked={selected.length === submissions.length}
                  indeterminate={
                    selected.length > 0 && selected.length < submissions.length
                  }
                  onChange={handleToggleSelectAll}
                />
              </TableCell>
              <TableCell>ID</TableCell>
              <TableCell>Form Name</TableCell>
              <TableCell>Phone Number</TableCell>
              <TableCell>Date</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {submissions.map((submission) => (
              <TableRow
                key={submission.id}
                hover
                selected={selected.includes(submission.id)}
              >
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={selected.includes(submission.id)}
                    onChange={() => handleToggleSelect(submission.id)}
                  />
                </TableCell>
                <TableCell>{submission.id}</TableCell>
                <TableCell>{submission.form_name}</TableCell>
                <TableCell>{submission.from_phone}</TableCell>
                <TableCell>
                  {new Date(submission.createdAt).toLocaleString()}
                </TableCell>
                <TableCell align="right">
                  <IconButton
                    size="small"
                    onClick={() => setViewSubmission(submission)}
                  >
                    <ViewIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* View Submission Dialog */}
      <Dialog
        open={Boolean(viewSubmission)}
        onClose={() => setViewSubmission(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Submission Details</DialogTitle>
        <DialogContent dividers>
          {viewSubmission && (
            <Box display="flex" flexDirection="column" gap={2}>
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Form Name
                </Typography>
                <Typography variant="body1" fontWeight="bold">
                  {viewSubmission.form_name}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  Phone Number
                </Typography>
                <Typography variant="body1" fontWeight="bold">
                  {viewSubmission.from_phone}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  Submitted At
                </Typography>
                <Typography variant="body1" fontWeight="bold">
                  {new Date(viewSubmission.createdAt).toLocaleString()}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Form Data
                </Typography>
                <Paper
                  variant="outlined"
                  sx={{ p: 2, bgcolor: 'grey.50', maxHeight: 300, overflow: 'auto' }}
                >
                  {viewSubmission.payload && typeof viewSubmission.payload === 'object' ? (
                    <Box display="flex" flexDirection="column" gap={1}>
                      {Object.entries(viewSubmission.payload).map(([key, value]) => (
                        <Box key={key}>
                          <Typography variant="caption" color="text.secondary">
                            {key.replace(/_/g, ' ').toUpperCase()}
                          </Typography>
                          <Typography variant="body2">
                            {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  ) : (
                    <Typography variant="body2" fontFamily="monospace">
                      {JSON.stringify(viewSubmission.payload, null, 2)}
                    </Typography>
                  )}
                </Paper>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewSubmission(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default FormSubmissions;
