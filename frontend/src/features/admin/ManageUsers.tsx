import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Login as LoginIcon,
  Search as SearchIcon,
  Close as CloseIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Schedule as ScheduleIcon,
  Inventory as PlanIcon,
  Star as StarIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Refresh as RefreshIcon,
  People as PeopleIcon,
  TrendingUp as ActiveIcon,
  StarBorder as TrialIcon,
  Warning as ExpiredIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

interface User {
  id: number;
  uid: string;
  name: string;
  email: string;
  mobile_with_country_code: string;
  timezone: string;
  role: string;
  plan: any;
  plan_expire: string | null;
  trial: boolean;
  api_key: string;
  createdAt: string;
}

interface Plan {
  id: number;
  title: string;
  is_trial: boolean;
  price: number;
  plan_duration_in_days: number;
}

const ManageUsers = () => {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile_with_country_code: '',
    newPassword: '',
  });
  const [selectedPlanId, setSelectedPlanId] = useState<number | ''>('');
  const [extendDays, setExtendDays] = useState<number | ''>(30);
  const queryClient = useQueryClient();

  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const response = await client.get('/api/admin/get_users');
      return response.data;
    },
  });

  const { data: plansData } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: async () => {
      const response = await client.get('/api/admin/get_plans');
      return response.data;
    },
  });

  const users: User[] = usersData?.data || [];
  const plans: Plan[] = plansData?.data || [];

  const updateUserMutation = useMutation({
    mutationFn: async (data: any) => {
      return client.post('/api/admin/update_user', data);
    },
    onSuccess: () => {
      toast.success('User updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      handleCloseEdit();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || 'Failed to update user');
    },
  });

  const updatePlanMutation = useMutation({
    mutationFn: async (data: any) => {
      return client.post('/api/admin/update_plan', data);
    },
    onSuccess: () => {
      toast.success('Plan updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setPlanDialogOpen(false);
      setSelectedUser(null);
      setSelectedPlanId('');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || 'Failed to update plan');
    },
  });

  const extendPlanMutation = useMutation({
    mutationFn: async (data: { uid: string; days: number }) => {
      return client.post('/api/admin/extend_user_plan', data);
    },
    onSuccess: (res: any) => {
      if (res.data?.success) {
        toast.success(res.data?.msg || 'Plan extended');
        queryClient.invalidateQueries({ queryKey: ['admin-users'] });
        setPlanDialogOpen(false);
        setSelectedUser(null);
        setSelectedPlanId('');
        setExtendDays(30);
      } else {
        toast.error(res.data?.msg || 'Failed to extend plan');
      }
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || 'Failed to extend plan');
    },
  });

  const handleExtendPlan = () => {
    const days = Number(extendDays);
    if (!days || days < 1) {
      toast.error('Enter a valid number of days');
      return;
    }
    if (selectedUser) {
      extendPlanMutation.mutate({ uid: selectedUser.uid, days });
    }
  };

  const autoLoginMutation = useMutation({
    mutationFn: async (uid: string) => {
      return client.post('/api/admin/auto_login', { uid });
    },
    onSuccess: (response) => {
      const token = response.data.token;
      if (token) {
        localStorage.setItem('wacrm_token', token);
        localStorage.setItem('wacrm_role', 'user');
        toast.success('Logged in as user!');
        window.location.href = '/dashboard';
      }
    },
    onError: () => {
      toast.error('Failed to login as user');
    },
  });

  const handleEditClick = (user: User) => {
    setSelectedUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      mobile_with_country_code: user.mobile_with_country_code,
      newPassword: '',
    });
    setEditDialogOpen(true);
  };

  const handleCloseEdit = () => {
    setEditDialogOpen(false);
    setSelectedUser(null);
    setFormData({
      name: '',
      email: '',
      mobile_with_country_code: '',
      newPassword: '',
    });
  };

  const handleUpdateUser = () => {
    if (!formData.name || !formData.email || !formData.mobile_with_country_code) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (selectedUser) {
      updateUserMutation.mutate({
        uid: selectedUser.uid,
        ...formData,
      });
    }
  };

  const handleChangePlanClick = (user: User) => {
    setSelectedUser(user);
    try {
      const userPlan = typeof user.plan === 'string' ? JSON.parse(user.plan) : user.plan;
      setSelectedPlanId(userPlan?.id || '');
    } catch {
      setSelectedPlanId('');
    }
    setPlanDialogOpen(true);
  };

  const handleUpdatePlan = () => {
    if (!selectedPlanId) {
      toast.error('Please select a plan');
      return;
    }

    const plan = plans.find(p => p.id === selectedPlanId);
    if (plan && selectedUser) {
      updatePlanMutation.mutate({
        uid: selectedUser.uid,
        plan: plan,
      });
    }
  };

  const handleAutoLogin = (uid: string) => {
    if (confirm('Are you sure you want to login as this user? You will be redirected to their dashboard.')) {
      autoLoginMutation.mutate(uid);
    }
  };

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const filteredUsers = users.filter(user => 
    user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.mobile_with_country_code?.includes(searchQuery)
  );

  const paginatedUsers = filteredUsers.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const getUserPlan = (user: User) => {
    try {
      const plan = typeof user.plan === 'string' ? JSON.parse(user.plan) : user.plan;
      return plan?.title || 'No Plan';
    } catch {
      return 'No Plan';
    }
  };

  const isPlanExpired = (user: User) => {
    if (!user.plan_expire) return false;
    return new Date(user.plan_expire) < new Date();
  };

  const getStatusChip = (user: User) => {
    const plan = getUserPlan(user);
    const expired = isPlanExpired(user);

    if (plan === 'No Plan') {
      return <Chip label="No Plan" size="small" sx={{ bgcolor: 'action.hover', color: 'text.secondary', fontWeight: 600, fontSize: '11px', height: 24 }} />;
    }

    if (expired) {
      return <Chip label="Expired" size="small" icon={<CancelIcon sx={{ fontSize: 14, color: '#ef4444 !important' }} />} sx={{ bgcolor: '#fef2f2', color: '#dc2626', fontWeight: 600, fontSize: '11px', height: 24, border: '1px solid #fecaca' }} />;
    }

    if (user.trial) {
      return <Chip label="Trial" size="small" icon={<StarIcon sx={{ fontSize: 14, color: '#f59e0b !important' }} />} sx={{ bgcolor: '#fffbeb', color: '#d97706', fontWeight: 600, fontSize: '11px', height: 24, border: '1px solid #fde68a' }} />;
    }

    return <Chip label="Active" size="small" icon={<CheckCircleIcon sx={{ fontSize: 14, color: '#10b981 !important' }} />} sx={{ bgcolor: '#f0fdf4', color: '#059669', fontWeight: 600, fontSize: '11px', height: 24, border: '1px solid #bbf7d0' }} />;
  };

  if (usersLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  const activeCount = users.filter(u => !isPlanExpired(u) && getUserPlan(u) !== 'No Plan').length;
  const trialCount = users.filter(u => u.trial).length;
  const expiredCount = users.filter(u => isPlanExpired(u)).length;

  return (
    <Box width="100%">
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4} width="100%" flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5 }}>
            Manage Users
          </Typography>
          <Typography variant="body2" color="text.secondary">
            View and manage all registered users ({filteredUsers.length} users)
          </Typography>
        </Box>
        <Box sx={{ flexShrink: 0, ml: 'auto' }}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => queryClient.invalidateQueries({ queryKey: ['admin-users'] })}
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
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            elevation={0}
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              transition: 'all 0.2s',
              '&:hover': {
                borderColor: 'primary.main',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              },
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    bgcolor: 'action.hover',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'text.secondary',
                  }}
                >
                  <PeopleIcon sx={{ fontSize: 22 }} />
                </Box>
              </Box>
              <Typography variant="h3" fontWeight="bold" sx={{ fontSize: '1.75rem', mb: 0.5 }}>
                {users.length}
              </Typography>
              <Typography variant="body2" color="text.secondary" fontWeight={500}>
                Total Users
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            elevation={0}
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              transition: 'all 0.2s',
              '&:hover': {
                borderColor: 'success.main',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              },
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    bgcolor: '#f0fdf4',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#10b981',
                  }}
                >
                  <ActiveIcon sx={{ fontSize: 22 }} />
                </Box>
              </Box>
              <Typography variant="h3" fontWeight="bold" sx={{ fontSize: '1.75rem', mb: 0.5, color: '#10b981' }}>
                {activeCount}
              </Typography>
              <Typography variant="body2" color="text.secondary" fontWeight={500}>
                Active Subscriptions
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            elevation={0}
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              transition: 'all 0.2s',
              '&:hover': {
                borderColor: 'info.main',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              },
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    bgcolor: '#fffbeb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#f59e0b',
                  }}
                >
                  <TrialIcon sx={{ fontSize: 22 }} />
                </Box>
              </Box>
              <Typography variant="h3" fontWeight="bold" sx={{ fontSize: '1.75rem', mb: 0.5, color: '#f59e0b' }}>
                {trialCount}
              </Typography>
              <Typography variant="body2" color="text.secondary" fontWeight={500}>
                Trial Users
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            elevation={0}
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              transition: 'all 0.2s',
              '&:hover': {
                borderColor: 'error.main',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              },
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    bgcolor: '#fef2f2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ef4444',
                  }}
                >
                  <ExpiredIcon sx={{ fontSize: 22 }} />
                </Box>
              </Box>
              <Typography variant="h3" fontWeight="bold" sx={{ fontSize: '1.75rem', mb: 0.5, color: '#ef4444' }}>
                {expiredCount}
              </Typography>
              <Typography variant="body2" color="text.secondary" fontWeight={500}>
                Expired Plans
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Search Bar */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 3,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
        }}
      >
        <TextField
          fullWidth
          size="small"
          placeholder="Search by name, email, or mobile number..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(0);
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: 'text.secondary' }} />
              </InputAdornment>
            ),
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
              bgcolor: 'action.hover',
              '& fieldset': {
                borderColor: 'divider',
              },
              '&:hover fieldset': {
                borderColor: 'text.disabled',
              },
              '&.Mui-focused fieldset': {
                borderColor: 'primary.main',
              },
            },
          }}
        />
      </Paper>

      {/* Users Table */}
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
        <TableContainer sx={{ maxHeight: 600 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                <TableCell sx={{ fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'text.secondary', py: 2 }}>User</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'text.secondary', py: 2 }}>Email</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'text.secondary', py: 2 }}>Mobile</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'text.secondary', py: 2 }}>Plan</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'text.secondary', py: 2 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'text.secondary', py: 2 }}>Plan Expires</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'text.secondary', py: 2 }}>Joined</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'text.secondary', py: 2 }} align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    <Box sx={{ py: 6 }}>
                      <PeopleIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                      <Typography variant="body2" color="text.secondary">
                        {searchQuery ? 'No users found matching your search' : 'No users found'}
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedUsers.map((user) => (
                  <TableRow
                    key={user.id}
                    hover
                    sx={{
                      '&:hover': {
                        bgcolor: 'action.hover',
                      },
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                    }}
                  >
                    <TableCell>
                      <Box display="flex" alignItems="center" gap={1.5}>
                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            bgcolor: 'action.hover',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <PersonIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                        </Box>
                        <Typography variant="body2" fontWeight={600} sx={{ fontSize: '13px' }}>
                          {user.name}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box display="flex" alignItems="center" gap={1}>
                        <EmailIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography variant="body2" sx={{ fontSize: '13px' }}>
                          {user.email}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontSize: '13px' }}>
                        {user.mobile_with_country_code || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600} sx={{ fontSize: '13px' }}>
                        {getUserPlan(user)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {getStatusChip(user)}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontSize: '13px', color: isPlanExpired(user) ? '#ef4444' : 'text.primary' }}>
                        {user.plan_expire ? format(new Date(user.plan_expire), 'MMM dd, yyyy') : '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary" sx={{ fontSize: '13px' }}>
                        {format(new Date(user.createdAt), 'MMM dd, yyyy')}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} justifyContent="center">
                        <Tooltip title="Edit User">
                          <IconButton
                            size="small"
                            onClick={() => handleEditClick(user)}
                            sx={{
                              width: 32,
                              height: 32,
                              '&:hover': { bgcolor: '#e3f2fd' },
                              '&:hover svg': { color: '#1976d2' },
                            }}
                          >
                            <EditIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Change Plan">
                          <IconButton
                            size="small"
                            onClick={() => handleChangePlanClick(user)}
                            sx={{
                              width: 32,
                              height: 32,
                              '&:hover': { bgcolor: '#f3e8ff' },
                              '&:hover svg': { color: '#6366f1' },
                            }}
                          >
                            <PlanIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Login as User">
                          <IconButton
                            size="small"
                            onClick={() => handleAutoLogin(user.uid)}
                            sx={{
                              width: 32,
                              height: 32,
                              '&:hover': { bgcolor: '#f0fdf4' },
                              '&:hover svg': { color: '#10b981' },
                            }}
                          >
                            <LoginIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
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
        <TablePagination
          rowsPerPageOptions={[5, 10, 25, 50]}
          component="div"
          count={filteredUsers.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          sx={{
            borderTop: '1px solid',
            borderColor: 'divider',
            '& .MuiTablePagination-toolbar': {
              minHeight: 56,
            },
            '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
              fontSize: '13px',
              color: 'text.secondary',
            },
          }}
        />
      </Paper>

      {/* Edit User Dialog */}
      <Dialog open={editDialogOpen} onClose={handleCloseEdit} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ pb: 2, pt: 3, px: 3 }}>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box display="flex" alignItems="center" gap={1.5}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'text.secondary',
                }}
              >
                <PersonIcon sx={{ fontSize: 20 }} />
              </Box>
              <Typography variant="h6" fontWeight="bold" sx={{ fontSize: '1.125rem' }}>
                Edit User
              </Typography>
            </Box>
            <IconButton onClick={handleCloseEdit} size="small" sx={{ width: 32, height: 32, '&:hover': { bgcolor: 'action.hover' } }}>
              <CloseIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pb: 2 }}>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              label="Name"
              fullWidth
              required
              size="small"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              label="Email"
              fullWidth
              required
              size="small"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              label="Mobile Number"
              fullWidth
              required
              size="small"
              value={formData.mobile_with_country_code}
              onChange={(e) => setFormData({ ...formData, mobile_with_country_code: e.target.value })}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PhoneIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              }}
              helperText="Include country code (e.g., +1234567890)"
            />
            <TextField
              label="New Password (Optional)"
              fullWidth
              size="small"
              type="password"
              value={formData.newPassword}
              onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
              helperText="Leave blank to keep current password"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1, gap: 1 }}>
          <Button
            onClick={handleCloseEdit}
            variant="outlined"
            sx={{
              textTransform: 'none',
              borderColor: 'divider',
              color: 'text.secondary',
              '&:hover': {
                borderColor: 'text.secondary',
                bgcolor: 'action.hover',
              },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleUpdateUser}
            variant="contained"
            disabled={updateUserMutation.isPending}
            sx={{
              bgcolor: '#1a1a1a',
              '&:hover': { bgcolor: '#000' },
              textTransform: 'none',
              fontWeight: 600,
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            }}
          >
            {updateUserMutation.isPending ? 'Updating...' : 'Update User'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Change Plan Dialog */}
      <Dialog open={planDialogOpen} onClose={() => setPlanDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ pb: 2, pt: 3, px: 3 }}>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box display="flex" alignItems="center" gap={1.5}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'text.secondary',
                }}
              >
                <PlanIcon sx={{ fontSize: 20 }} />
              </Box>
              <Typography variant="h6" fontWeight="bold" sx={{ fontSize: '1.125rem' }}>
                Change User Plan
              </Typography>
            </Box>
            <IconButton onClick={() => setPlanDialogOpen(false)} size="small" sx={{ width: 32, height: 32, '&:hover': { bgcolor: 'action.hover' } }}>
              <CloseIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pb: 2 }}>
          <Box sx={{ mt: 1 }}>
            {selectedUser && (
              <Alert severity="info" sx={{ mb: 3, borderRadius: 2, '& .MuiAlert-icon': { fontSize: 20 } }}>
                Changing plan for <strong>{selectedUser.name}</strong>
              </Alert>
            )}
            <FormControl fullWidth size="small">
              <InputLabel>Select Plan</InputLabel>
              <Select
                value={selectedPlanId}
                label="Select Plan"
                onChange={(e) => setSelectedPlanId(e.target.value as number)}
              >
                {plans.map((plan) => (
                  <MenuItem key={plan.id} value={plan.id}>
                    <Box display="flex" alignItems="center" justifyContent="space-between" width="100%">
                      <Typography fontWeight={500} sx={{ fontSize: '13px' }}>{plan.title}</Typography>
                      <Chip
                        label={plan.is_trial ? 'Trial' : `₹${plan.price}`}
                        size="small"
                        sx={{
                          bgcolor: plan.is_trial ? '#fffbeb' : 'action.hover',
                          color: plan.is_trial ? '#d97706' : 'text.secondary',
                          fontWeight: 600,
                          fontSize: '11px',
                          height: 24,
                          border: plan.is_trial ? '1px solid #fde68a' : '1px solid',
                          borderColor: plan.is_trial ? '#fde68a' : 'divider',
                        }}
                      />
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Extend the CURRENT plan by N days (keeps the same plan, just
                pushes the expiry out). Independent of "Update Plan" above. */}
            <Box sx={{ mt: 3, pt: 3, borderTop: '1px solid', borderColor: 'divider' }}>
              <Typography fontWeight={600} sx={{ fontSize: '13px', mb: 0.5 }}>
                Extend current plan
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px', mb: 1.5 }}>
                Add days to the user's existing expiry without changing their plan.
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <TextField
                  type="number"
                  size="small"
                  label="Days"
                  value={extendDays}
                  onChange={(e) => setExtendDays(e.target.value === '' ? '' : parseInt(e.target.value))}
                  inputProps={{ min: 1 }}
                  sx={{ width: 140 }}
                />
                <Button
                  onClick={handleExtendPlan}
                  variant="outlined"
                  disabled={extendPlanMutation.isPending || !extendDays}
                  sx={{ textTransform: 'none', fontWeight: 600 }}
                >
                  {extendPlanMutation.isPending ? 'Extending…' : 'Extend'}
                </Button>
              </Box>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1, gap: 1 }}>
          <Button
            onClick={() => setPlanDialogOpen(false)}
            variant="outlined"
            sx={{
              textTransform: 'none',
              borderColor: 'divider',
              color: 'text.secondary',
              '&:hover': {
                borderColor: 'text.secondary',
                bgcolor: 'action.hover',
              },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleUpdatePlan}
            variant="contained"
            disabled={updatePlanMutation.isPending || !selectedPlanId}
            sx={{
              bgcolor: '#1a1a1a',
              '&:hover': { bgcolor: '#000' },
              textTransform: 'none',
              fontWeight: 600,
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            }}
          >
            {updatePlanMutation.isPending ? 'Updating...' : 'Update Plan'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ManageUsers;
