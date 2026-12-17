import { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Tabs,
  Tab,
  InputAdornment,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Phone as PhoneIcon,
  PowerSettingsNew as PowerIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { telegramAPI } from '../../api/telegram.service';
import toast from 'react-hot-toast';
import PageLoader from '../../components/common/PageLoader';

interface OtpForm {
  phone: string;
  otp: string;
}

const TelegramSessions = () => {
  const [otpDialogOpen, setOtpDialogOpen] = useState(false);
  const [currentPhone, setCurrentPhone] = useState('');
  const [otpForm, setOtpForm] = useState<OtpForm>({ phone: '', otp: '' });
  const [activeTab, setActiveTab] = useState(0);
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['telegramSessions'],
    queryFn: telegramAPI.getSessions,
  });

  const sendOtpMutation = useMutation({
    mutationFn: (phone: string) => telegramAPI.sendOtp({ phone }),
    onSuccess: (_, phone) => {
      setCurrentPhone(phone);
      toast.success('OTP sent to ' + phone);
      setActiveTab(1);
    },
    onError: () => toast.error('Failed to send OTP'),
  });

  const verifyOtpMutation = useMutation({
    mutationFn: (data: OtpForm) => telegramAPI.verifyOtp(data),
    onSuccess: () => {
      toast.success('Session verified successfully');
      setOtpDialogOpen(false);
      setOtpForm({ phone: '', otp: '' });
      setActiveTab(0);
      queryClient.invalidateQueries({ queryKey: ['telegramSessions'] });
    },
    onError: () => toast.error('Invalid OTP'),
  });

  const disconnectMutation = useMutation({
    mutationFn: (id: number) => telegramAPI.disconnect(id),
    onSuccess: () => {
      toast.success('Session disconnected');
      queryClient.invalidateQueries({ queryKey: ['telegramSessions'] });
    },
    onError: () => toast.error('Failed to disconnect'),
  });

  if (isLoading) {
    return <PageLoader inline subtitle="Loading sessions…" />;
  }

  if (error) {
    return <Alert severity="error">Failed to load Telegram sessions</Alert>;
  }

  const sessions = Array.isArray(data?.data?.data) 
    ? data.data.data 
    : Array.isArray(data?.data) 
    ? data.data 
    : [];

  const handleAddSession = () => {
    if (!otpForm.phone.trim()) {
      toast.error('Please enter a phone number');
      return;
    }
    sendOtpMutation.mutate(otpForm.phone);
  };

  const handleVerifyOtp = () => {
    if (!otpForm.otp.trim()) {
      toast.error('Please enter OTP');
      return;
    }
    verifyOtpMutation.mutate({ ...otpForm, phone: currentPhone || otpForm.phone });
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">
          Telegram Sessions
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOtpDialogOpen(true)}>
          Add Session
        </Button>
      </Box>

      <Paper sx={{ borderRadius: 3 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Phone</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Connected At</TableCell>
                <TableCell>Created At</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sessions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    <Typography color="text.secondary" sx={{ py: 4 }}>
                      No Telegram sessions yet. Add one to get started.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                sessions.map((session: any) => (
                  <TableRow key={session.id}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PhoneIcon fontSize="small" color="action" />
                        {session.phone}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={session.status}
                        size="small"
                        color={session.status === 'active' ? 'success' : session.status === 'pending' ? 'warning' : 'default'}
                        icon={session.status === 'active' ? <CheckCircleIcon /> : undefined}
                      />
                    </TableCell>
                    <TableCell>{session.connected_at ? new Date(session.connected_at).toLocaleString() : '-'}</TableCell>
                    <TableCell>{new Date(session.created_at).toLocaleDateString()}</TableCell>
                    <TableCell align="right">
                      <IconButton
                        color="primary"
                        onClick={() => {
                          setCurrentPhone(session.phone);
                          setActiveTab(1);
                          setOtpDialogOpen(true);
                        }}
                      >
                        <RefreshIcon />
                      </IconButton>
                      <IconButton color="error" onClick={() => disconnectMutation.mutate(session.id)}>
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={otpDialogOpen} onClose={() => setOtpDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {activeTab === 0 ? 'Add Telegram Session' : 'Verify OTP'}
        </DialogTitle>
        <DialogContent>
          {activeTab === 0 ? (
            <TextField
              fullWidth
              label="Phone Number"
              placeholder="+1234567890"
              value={otpForm.phone}
              onChange={(e) => setOtpForm(prev => ({ ...prev, phone: e.target.value }))}
              sx={{ mt: 2 }}
              InputProps={{
                startAdornment: <InputAdornment position="start">+</InputAdornment>,
              }}
            />
          ) : (
            <TextField
              fullWidth
              label="OTP Code"
              placeholder="123456"
              value={otpForm.otp}
              onChange={(e) => setOtpForm(prev => ({ ...prev, otp: e.target.value }))}
              sx={{ mt: 2 }}
              helperText={`OTP sent to ${currentPhone}`}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOtpDialogOpen(false)}>Cancel</Button>
          {activeTab === 0 ? (
            <Button
              variant="contained"
              onClick={handleAddSession}
              disabled={sendOtpMutation.isPending}
            >
              {sendOtpMutation.isPending ? <CircularProgress size={20} /> : 'Send OTP'}
            </Button>
          ) : (
            <Button
              variant="contained"
              onClick={handleVerifyOtp}
              disabled={verifyOtpMutation.isPending}
            >
              {verifyOtpMutation.isPending ? <CircularProgress size={20} /> : 'Verify'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default TelegramSessions;
