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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Close as CloseIcon,
  Visibility as ViewIcon,
  Refresh as RefreshIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  CalendarToday as DateIcon,
  Message as MessageIcon,
  ContactMail as ContactIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../../api/admin.service';
import PageLoader from '../../../components/common/PageLoader';
import toast from 'react-hot-toast';

interface ContactLead {
  id: number;
  name: string;
  email: string;
  phone?: string;
  message: string;
  date: string;
}

const AdminContact = () => {
  const queryClient = useQueryClient();
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<ContactLead | null>(null);
  const [leadToDelete, setLeadToDelete] = useState<ContactLead | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-contact-leads'],
    queryFn: async () => {
      const res = await adminAPI.getContactLeads();
      return res.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminAPI.deleteContactLead(id),
    onSuccess: () => {
      toast.success('Contact lead deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-contact-leads'] });
      setDeleteDialogOpen(false);
      setLeadToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to delete lead');
    },
  });

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleViewClick = (lead: ContactLead) => {
    setSelectedLead(lead);
    setViewDialogOpen(true);
  };

  const handleDeleteClick = (lead: ContactLead) => {
    setLeadToDelete(lead);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (leadToDelete) {
      deleteMutation.mutate(leadToDelete.id);
    }
  };

  const leads: ContactLead[] = data?.data || [];
  const paginatedLeads = leads.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
        Failed to load contact leads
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
            <ContactIcon sx={{ fontSize: 24, color: 'text.secondary' }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5 }}>
              Contact Leads
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px' }}>
              All contact form submissions from your website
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

      {/* Table */}
      <Paper
        elevation={0}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        {isLoading ? (
          <PageLoader inline subtitle="Loading leads…" />
        ) : leads.length === 0 ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 400,
              textAlign: 'center',
              p: 4,
            }}
          >
            <ContactIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom sx={{ fontWeight: 600 }}>
              No contact submissions yet
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Contact form submissions will appear here
            </Typography>
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'action.hover' }}>
                    <TableCell sx={{ fontWeight: 600, fontSize: '13px', color: 'text.secondary' }}>
                      Email
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, fontSize: '13px', color: 'text.secondary' }}>
                      Name
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, fontSize: '13px', color: 'text.secondary' }}>
                      Mobile
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, fontSize: '13px', color: 'text.secondary' }}>
                      Message
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, fontSize: '13px', color: 'text.secondary', textAlign: 'center' }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedLeads.map((lead) => (
                    <TableRow
                      key={lead.id}
                      sx={{
                        '&:hover': { bgcolor: 'action.hover' },
                        '&:last-child td': { border: 0 },
                      }}
                    >
                      <TableCell sx={{ fontSize: '14px' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <EmailIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                          {lead.email}
                        </Box>
                      </TableCell>
                      <TableCell sx={{ fontSize: '14px', fontWeight: 500 }}>
                        {lead.name}
                      </TableCell>
                      <TableCell sx={{ fontSize: '14px' }}>
                        {lead.phone || '-'}
                      </TableCell>
                      <TableCell sx={{ fontSize: '14px', maxWidth: 300 }}>
                        <Typography
                          variant="body2"
                          sx={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            maxWidth: 280,
                          }}
                        >
                          {lead.message}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ textAlign: 'center' }}>
                        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                          <IconButton
                            size="small"
                            onClick={() => handleViewClick(lead)}
                            sx={{
                              width: 32,
                              height: 32,
                              color: 'text.secondary',
                              '&:hover': {
                                color: '#1976d2',
                                bgcolor: '#e3f2fd',
                              },
                            }}
                          >
                            <ViewIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() => handleDeleteClick(lead)}
                            disabled={deleteMutation.isPending}
                            sx={{
                              width: 32,
                              height: 32,
                              color: 'text.secondary',
                              '&:hover': {
                                color: '#d32f2f',
                                bgcolor: '#fee',
                              },
                            }}
                          >
                            <DeleteIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Pagination */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                px: 2,
                py: 1,
                borderTop: '1px solid',
                borderColor: 'divider',
                bgcolor: 'action.hover',
              }}
            >
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '13px' }}>
                Rows per page: {rowsPerPage}
              </Typography>
              <TablePagination
                component="div"
                count={leads.length}
                page={page}
                onPageChange={handleChangePage}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                rowsPerPageOptions={[5, 10, 25, 50]}
                sx={{
                  border: 'none',
                  '.MuiTablePagination-selectLabel, .MuiTablePagination-displayedRows': {
                    fontSize: '13px',
                  },
                }}
              />
            </Box>
          </>
        )}
      </Paper>

      {/* View Details Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
          <Typography variant="h6" fontWeight="bold" sx={{ fontSize: '1.1rem' }}>
            Contact Details
          </Typography>
          <IconButton onClick={() => setViewDialogOpen(false)} size="small" sx={{ color: 'text.secondary' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {selectedLead && (
            <Box display="flex" flexDirection="column" gap={2.5}>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <ContactIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ fontSize: '12px' }}>
                    NAME
                  </Typography>
                </Box>
                <Typography variant="body1" sx={{ fontSize: '15px', pl: 3 }}>
                  {selectedLead.name}
                </Typography>
              </Box>

              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <EmailIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ fontSize: '12px' }}>
                    EMAIL
                  </Typography>
                </Box>
                <Typography variant="body1" sx={{ fontSize: '15px', pl: 3 }}>
                  {selectedLead.email}
                </Typography>
              </Box>

              {selectedLead.phone && (
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                    <PhoneIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ fontSize: '12px' }}>
                      PHONE
                    </Typography>
                  </Box>
                  <Typography variant="body1" sx={{ fontSize: '15px', pl: 3 }}>
                    {selectedLead.phone}
                  </Typography>
                </Box>
              )}

              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <MessageIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ fontSize: '12px' }}>
                    MESSAGE
                  </Typography>
                </Box>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    bgcolor: 'action.hover',
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1.5,
                    ml: 3,
                  }}
                >
                  <Typography variant="body2" sx={{ fontSize: '14px', lineHeight: 1.7 }}>
                    {selectedLead.message}
                  </Typography>
                </Paper>
              </Box>

              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <DateIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ fontSize: '12px' }}>
                    SUBMITTED ON
                  </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px', pl: 3 }}>
                  {selectedLead.date}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button
            onClick={() => setViewDialogOpen(false)}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              bgcolor: '#1a1a1a',
              color: '#fff',
              '&:hover': { bgcolor: '#000' },
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Contact Lead</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete the contact submission from{' '}
            <strong>"{leadToDelete?.name}"</strong>? This action cannot be undone.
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

export default AdminContact;
