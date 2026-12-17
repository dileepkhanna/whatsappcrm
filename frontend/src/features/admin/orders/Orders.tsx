import { useState, useMemo } from 'react';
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
  Chip,
  Paper,
  InputAdornment,
  Stack,
  Tooltip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Close as CloseIcon,
  Search as SearchIcon,
  Refresh as RefreshIcon,
  Visibility as ViewIcon,
  Download as DownloadIcon,
  FilterList as FilterIcon,
  ShoppingCart as OrderIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../../api/admin.service';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

interface Order {
  id: number;
  user: string;
  email: string;
  amount: number;
  payment_mode: string;
  date: string;
  status: string;
}

const AdminOrders = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      const res = await adminAPI.getOrders();
      return res.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminAPI.deleteOrder(id),
    onSuccess: () => {
      toast.success('Order deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      setDeleteDialogOpen(false);
      setOrderToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to delete order');
    },
  });

  const orders: Order[] = data?.data || [];

  const filteredOrders = useMemo(() => {
    if (!Array.isArray(orders)) return [];
    
    return orders.filter((order) => {
      const orderId = String(order?.id || '');
      const userName = String(order?.user || '');
      const userEmail = String(order?.email || '');
      const paymentMode = String(order?.payment_mode || '');
      const searchLower = searchQuery.toLowerCase();
      
      const matchesSearch =
        orderId.includes(searchQuery) ||
        userName.toLowerCase().includes(searchLower) ||
        userEmail.toLowerCase().includes(searchLower) ||
        paymentMode.toLowerCase().includes(searchLower);
      
      return matchesSearch;
    });
  }, [orders, searchQuery]);

  const handleViewDetails = (order: Order) => {
    setSelectedOrder(order);
    setDetailsDialogOpen(true);
  };

  const handleDeleteClick = (order: Order) => {
    setOrderToDelete(order);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (orderToDelete) {
      deleteMutation.mutate(orderToDelete.id);
    }
  };

  const handleExport = () => {
    const headers = ['ID', 'Payment Method', 'Amount', 'Status', 'Name', 'Email', 'Date'];
    const csvContent = [
      headers.join(','),
      ...filteredOrders.map((o) =>
        [o.id, o.payment_mode || 'N/A', o.amount, o.status || 'completed', o.user || '', o.email || '', o.date].join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Orders exported successfully');
  };

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const paginatedOrders = filteredOrders.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const getStatusChip = (status: string) => {
    if (!status) status = 'completed';
    
    const normalized = String(status).toLowerCase();
    
    if (normalized === 'completed' || normalized === 'success' || normalized === 'paid') {
      return (
        <Chip
          label="Completed"
          size="small"
          sx={{
            bgcolor: '#f0fdf4',
            color: '#059669',
            fontWeight: 600,
            fontSize: '12px',
            height: 22,
            border: '1px solid #bbf7d0',
          }}
        />
      );
    }
    if (normalized === 'pending') {
      return (
        <Chip
          label="Pending"
          size="small"
          sx={{
            bgcolor: '#fffbeb',
            color: '#d97706',
            fontWeight: 600,
            fontSize: '12px',
            height: 22,
            border: '1px solid #fde68a',
          }}
        />
      );
    }
    if (normalized === 'cancelled' || normalized === 'failed') {
      return (
        <Chip
          label="Failed"
          size="small"
          sx={{
            bgcolor: '#fef2f2',
            color: '#dc2626',
            fontWeight: 600,
            fontSize: '12px',
            height: 22,
            border: '1px solid #fecaca',
          }}
        />
      );
    }
    return (
      <Chip
        label={status}
        size="small"
        sx={{
          bgcolor: 'action.hover',
          color: 'text.secondary',
          fontWeight: 600,
          fontSize: '12px',
          height: 22,
        }}
      />
    );
  };

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
        Failed to load orders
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
            <OrderIcon sx={{ fontSize: 24, color: 'text.secondary' }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5 }}>
              Orders
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px' }}>
              All orders and transactions from your website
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

      {/* Search and Export Bar */}
      <Box
        sx={{
          display: 'flex',
          gap: 2,
          mb: 2,
          alignItems: 'center',
        }}
      >
        <Button
          variant="outlined"
          startIcon={<FilterIcon />}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            borderColor: 'divider',
            color: 'text.secondary',
            minWidth: 100,
            '&:hover': {
              borderColor: 'text.secondary',
              bgcolor: 'action.hover',
            },
          }}
        >
          Filters
        </Button>
        <TextField
          size="small"
          placeholder="Search..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(0);
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
              </InputAdornment>
            ),
            endAdornment: searchQuery && (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setSearchQuery('')}>
                  <CloseIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </InputAdornment>
            ),
          }}
          sx={{
            flex: 1,
            maxWidth: 400,
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
              bgcolor: 'background.paper',
              '& fieldset': { borderColor: 'divider' },
              '&:hover fieldset': { borderColor: 'text.disabled' },
              '&.Mui-focused fieldset': { borderColor: 'primary.main' },
            },
          }}
        />
        <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
          <IconButton
            onClick={() => refetch()}
            sx={{
              width: 40,
              height: 40,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              '&:hover': { bgcolor: 'action.hover', borderColor: 'text.disabled' },
            }}
          >
            <RefreshIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
          </IconButton>
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={handleExport}
            disabled={filteredOrders.length === 0}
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
            Export
          </Button>
        </Box>
      </Box>

      {/* Orders Table */}
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          overflow: 'hidden',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
        }}
      >
        {isLoading ? (
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
            <CircularProgress />
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'action.hover' }}>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Payment Method
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Amount
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Status
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Name
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Email
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Date
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedOrders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                        <Typography variant="body2" color="text.secondary">
                          No rows
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedOrders.map((order) => (
                      <TableRow
                        key={order.id}
                        hover
                        sx={{
                          '&:hover': { bgcolor: 'action.hover' },
                          cursor: 'pointer',
                        }}
                        onClick={() => handleViewDetails(order)}
                      >
                        <TableCell sx={{ fontSize: '14px', textTransform: 'capitalize' }}>
                          {order.payment_mode || 'N/A'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '14px', fontWeight: 600 }}>
                          ₹{Number(order.amount || 0).toFixed(2)}
                        </TableCell>
                        <TableCell>{getStatusChip(order.status)}</TableCell>
                        <TableCell sx={{ fontSize: '14px' }}>
                          {order.user || 'Unknown User'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '14px', color: 'text.secondary' }}>
                          {order.email || '-'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '14px', color: 'text.secondary' }}>
                          {order.date ? format(new Date(order.date), 'MMM dd, yyyy') : '-'}
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5}>
                            <Tooltip title="View Details">
                              <IconButton
                                size="small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleViewDetails(order);
                                }}
                                sx={{ width: 32, height: 32 }}
                              >
                                <ViewIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete Order">
                              <IconButton
                                size="small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteClick(order);
                                }}
                                disabled={deleteMutation.isPending}
                                sx={{ width: 32, height: 32 }}
                              >
                                <DeleteIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <Box sx={{ borderTop: '1px solid', borderColor: 'divider', bgcolor: 'action.hover', px: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '13px' }}>
                Rows per page: {rowsPerPage}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '13px' }}>
                  {filteredOrders.length > 0 ? page * rowsPerPage + 1 : 0}-{Math.min((page + 1) * rowsPerPage, filteredOrders.length)} of {filteredOrders.length}
                </Typography>
                <TablePagination
                  component="div"
                  count={filteredOrders.length}
                  page={page}
                  onPageChange={handleChangePage}
                  rowsPerPage={rowsPerPage}
                  onRowsPerPageChange={handleChangeRowsPerPage}
                  rowsPerPageOptions={[10, 25, 50, 100]}
                  labelRowsPerPage=""
                  labelDisplayedRows={() => ''}
                  sx={{
                    border: 'none',
                    '& .MuiTablePagination-toolbar': {
                      minHeight: 48,
                      paddingLeft: 0,
                      paddingRight: 0,
                    },
                    '& .MuiTablePagination-selectLabel': {
                      display: 'none',
                    },
                    '& .MuiTablePagination-displayedRows': {
                      display: 'none',
                    },
                  }}
                />
              </Box>
            </Box>
          </>
        )}
      </Paper>

      {/* Order Details Dialog */}
      <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ pb: 2, pt: 3, px: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6" fontWeight="bold">
              Order Details
            </Typography>
            <IconButton onClick={() => setDetailsDialogOpen(false)} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pb: 2 }}>
          {selectedOrder && (
            <Box sx={{ mt: 1 }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                    Order ID
                  </Typography>
                  <Typography variant="body2" fontWeight={600} sx={{ mt: 0.5 }}>
                    #{selectedOrder.id}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                    Customer
                  </Typography>
                  <Typography variant="body2" fontWeight={600} sx={{ mt: 0.5 }}>
                    {selectedOrder.user || 'Unknown User'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                    Email
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {selectedOrder.email || '-'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                    Amount
                  </Typography>
                  <Typography variant="body2" fontWeight={700} sx={{ mt: 0.5, color: '#059669' }}>
                    ₹{Number(selectedOrder.amount).toFixed(2)}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                    Payment Method
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.5, textTransform: 'capitalize' }}>
                    {selectedOrder.payment_mode || 'N/A'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                    Date
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {selectedOrder.date ? format(new Date(selectedOrder.date), 'MMM dd, yyyy HH:mm') : '-'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                    Status
                  </Typography>
                  <Box sx={{ mt: 0.5 }}>
                    {getStatusChip(selectedOrder.status || 'completed')}
                  </Box>
                </Box>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button
            onClick={() => setDetailsDialogOpen(false)}
            variant="outlined"
            sx={{ textTransform: 'none' }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Order</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete order <strong>#{orderToDelete?.id}</strong>{orderToDelete?.user ? ` by ${orderToDelete.user}` : ''}? This action cannot be undone.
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

export default AdminOrders;
