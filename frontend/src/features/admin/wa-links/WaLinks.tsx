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
  Link as LinkIcon,
  WhatsApp as WhatsAppIcon,
  Email as EmailIcon,
  Message as MessageIcon,
  CalendarToday as DateIcon,
  ContentCopy as CopyIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { client } from '../../../api/client';
import PageLoader from '../../../components/common/PageLoader';
import toast from 'react-hot-toast';

interface WaLink {
  id: number;
  wa_mobile: string;
  email?: string;
  msg?: string;
  createdAt: string;
}

const AdminWaLinks = () => {
  const queryClient = useQueryClient();
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedLink, setSelectedLink] = useState<WaLink | null>(null);
  const [linkToDelete, setLinkToDelete] = useState<WaLink | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-wa-links'],
    queryFn: async () => {
      const res = await client.get('/api/admin/get_wa_gen');
      return res.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => client.post('/api/admin/de_wa_den_link', { id }),
    onSuccess: () => {
      toast.success('WhatsApp link deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-wa-links'] });
      setDeleteDialogOpen(false);
      setLinkToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to delete link');
    },
  });

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleViewClick = (link: WaLink) => {
    setSelectedLink(link);
    setViewDialogOpen(true);
  };

  const handleDeleteClick = (link: WaLink) => {
    setLinkToDelete(link);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (linkToDelete) {
      deleteMutation.mutate(linkToDelete.id);
    }
  };

  const generateWhatsAppLink = (mobile: string, message?: string) => {
    const cleanMobile = mobile.replace(/\D/g, '');
    const encodedMessage = message ? encodeURIComponent(message) : '';
    return `https://wa.me/${cleanMobile}${encodedMessage ? `?text=${encodedMessage}` : ''}`;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  const links: WaLink[] = data?.data || [];
  const paginatedLinks = links.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
        Failed to load WhatsApp links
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
              bgcolor: '#e8f5e9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <WhatsAppIcon sx={{ fontSize: 24, color: '#25D366' }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5 }}>
              WA Links data
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px' }}>
              Generated WhatsApp links from your website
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
          <PageLoader inline subtitle="Loading links…" />
        ) : links.length === 0 ? (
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
            <WhatsAppIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom sx={{ fontWeight: 600 }}>
              No WhatsApp links generated yet
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Generated WhatsApp links will appear here
            </Typography>
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'action.hover' }}>
                    <TableCell sx={{ fontWeight: 600, fontSize: '13px', color: 'text.secondary' }}>
                      WhatsApp Number
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, fontSize: '13px', color: 'text.secondary' }}>
                      Email
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, fontSize: '13px', color: 'text.secondary' }}>
                      Message
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, fontSize: '13px', color: 'text.secondary' }}>
                      Date
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, fontSize: '13px', color: 'text.secondary', textAlign: 'center' }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedLinks.map((link) => (
                    <TableRow
                      key={link.id}
                      sx={{
                        '&:hover': { bgcolor: 'action.hover' },
                        '&:last-child td': { border: 0 },
                      }}
                    >
                      <TableCell sx={{ fontSize: '14px' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <WhatsAppIcon sx={{ fontSize: 16, color: '#25D366' }} />
                          <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 500 }}>
                            {link.wa_mobile}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ fontSize: '14px' }}>
                        {link.email || '-'}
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
                          {link.msg || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ fontSize: '14px', color: 'text.secondary' }}>
                        {new Date(link.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell sx={{ textAlign: 'center' }}>
                        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                          <IconButton
                            size="small"
                            onClick={() => handleViewClick(link)}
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
                            onClick={() => handleDeleteClick(link)}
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
                count={links.length}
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
            WhatsApp Link Details
          </Typography>
          <IconButton onClick={() => setViewDialogOpen(false)} size="small" sx={{ color: 'text.secondary' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {selectedLink && (
            <Box display="flex" flexDirection="column" gap={2.5}>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <WhatsAppIcon sx={{ fontSize: 16, color: '#25D366' }} />
                  <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ fontSize: '12px' }}>
                    WHATSAPP NUMBER
                  </Typography>
                </Box>
                <Typography variant="body1" sx={{ fontSize: '15px', pl: 3, fontFamily: 'monospace', fontWeight: 500 }}>
                  {selectedLink.wa_mobile}
                </Typography>
              </Box>

              {selectedLink.email && (
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                    <EmailIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ fontSize: '12px' }}>
                      EMAIL
                    </Typography>
                  </Box>
                  <Typography variant="body1" sx={{ fontSize: '15px', pl: 3 }}>
                    {selectedLink.email}
                  </Typography>
                </Box>
              )}

              {selectedLink.msg && (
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
                      {selectedLink.msg}
                    </Typography>
                  </Paper>
                </Box>
              )}

              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <LinkIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ fontSize: '12px' }}>
                    GENERATED LINK
                  </Typography>
                </Box>
                <Paper
                  elevation={0}
                  sx={{
                    p: 1.5,
                    bgcolor: '#e8f5e9',
                    border: '1px solid #a5d6a7',
                    borderRadius: 1.5,
                    ml: 3,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontSize: '13px',
                      fontFamily: 'monospace',
                      flex: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {generateWhatsAppLink(selectedLink.wa_mobile, selectedLink.msg)}
                  </Typography>
                  <IconButton
                    size="small"
                    onClick={() => copyToClipboard(generateWhatsAppLink(selectedLink.wa_mobile, selectedLink.msg))}
                    sx={{ color: '#25D366' }}
                  >
                    <CopyIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Paper>
              </Box>

              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <DateIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ fontSize: '12px' }}>
                    CREATED ON
                  </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px', pl: 3 }}>
                  {new Date(selectedLink.createdAt).toLocaleString()}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2.5, gap: 1 }}>
          <Button
            onClick={() => setViewDialogOpen(false)}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
            }}
          >
            Close
          </Button>
          {selectedLink && (
            <Button
              variant="contained"
              startIcon={<WhatsAppIcon />}
              onClick={() => window.open(generateWhatsAppLink(selectedLink.wa_mobile, selectedLink.msg), '_blank')}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                bgcolor: '#25D366',
                '&:hover': { bgcolor: '#1faa52' },
              }}
            >
              Open in WhatsApp
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete WhatsApp Link</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete the WhatsApp link for{' '}
            <strong>"{linkToDelete?.wa_mobile}"</strong>? This action cannot be undone.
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

export default AdminWaLinks;
