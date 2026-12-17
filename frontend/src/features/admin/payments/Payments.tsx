import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Typography,
  Alert,
  Paper,
  TextField,
  Switch,
  FormControlLabel,
  Grid,
  Chip,
  IconButton,
  Collapse,
} from '@mui/material';
import {
  Payment as PaymentIcon,
  Refresh as RefreshIcon,
  Save as SaveIcon,
  ExpandMore as ExpandMoreIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { client } from '../../../api/client';
import PageLoader from '../../../components/common/PageLoader';
import toast from 'react-hot-toast';

interface PaymentGatewayData {
  pay_offline_id?: string;
  pay_offline_key?: string;
  offline_active?: number;
  pay_stripe_id?: string;
  pay_stripe_key?: string;
  stripe_active?: number;
  pay_paypal_id?: string;
  pay_paypal_key?: string;
  paypal_active?: number;
  rz_id?: string;
  rz_key?: string;
  rz_active?: number;
  pay_paystack_id?: string;
  pay_paystack_key?: string;
  paystack_active?: number;
  pay_mercadopago_public_key?: string;
  pay_mercadopago_access_token?: string;
  mercadopago_active?: number;
}

interface GatewayCardProps {
  title: string;
  icon: string;
  description: string;
  isActive: boolean;
  onToggle: () => void;
  fields: Array<{
    name: string;
    label: string;
    value: string;
    placeholder: string;
    type?: string;
  }>;
  onFieldChange: (name: string, value: string) => void;
  color: string;
}

const GatewayCard = ({
  title,
  icon,
  description,
  isActive,
  onToggle,
  fields,
  onFieldChange,
  color,
}: GatewayCardProps) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <Paper
      elevation={0}
      sx={{
        border: '1px solid',
        borderColor: isActive ? color : 'divider',
        borderRadius: 2,
        overflow: 'hidden',
        transition: 'all 0.3s',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: 2,
          bgcolor: isActive ? `${color}10` : 'action.hover',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: 'background.paper',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '28px',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            {icon}
          </Box>
          <Box>
            <Typography variant="h6" fontWeight="bold" sx={{ fontSize: '16px', mb: 0.5 }}>
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '13px' }}>
              {description}
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip
            icon={isActive ? <CheckCircleIcon /> : <CancelIcon />}
            label={isActive ? 'Active' : 'Inactive'}
            size="small"
            sx={{
              bgcolor: isActive ? `${color}20` : 'action.hover',
              color: isActive ? color : 'text.secondary',
              fontWeight: 600,
              fontSize: '12px',
            }}
          />
          <IconButton
            onClick={() => setExpanded(!expanded)}
            sx={{
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.3s',
            }}
          >
            <ExpandMoreIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Configuration Fields */}
      <Collapse in={expanded}>
        <Box sx={{ p: 3, bgcolor: 'background.paper' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
            <Typography variant="subtitle2" fontWeight={600} color="text.secondary" sx={{ fontSize: '13px' }}>
              CONFIGURATION
            </Typography>
            <FormControlLabel
              control={<Switch checked={isActive} onChange={onToggle} size="small" />}
              label={<Typography sx={{ fontSize: '13px', fontWeight: 600 }}>Enable Gateway</Typography>}
            />
          </Box>

          <Box display="flex" flexDirection="column" gap={2.5}>
            {fields.map((field) => (
              <TextField
                key={field.name}
                label={field.label}
                value={field.value}
                onChange={(e) => onFieldChange(field.name, e.target.value)}
                placeholder={field.placeholder}
                type={field.type || 'text'}
                size="small"
                fullWidth
                sx={{
                  '& .MuiInputBase-input': {
                    fontSize: '14px',
                    padding: '10px 12px',
                  },
                  '& .MuiInputLabel-root': {
                    fontSize: '13px',
                  },
                }}
              />
            ))}
          </Box>
        </Box>
      </Collapse>
    </Paper>
  );
};

const AdminPayments = () => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<PaymentGatewayData>({});

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-payment-gateways'],
    queryFn: async () => {
      const res = await client.get('/api/admin/get_payment_gateway_admin');
      return res.data;
    },
  });

  useEffect(() => {
    if (data?.data) {
      setFormData(data.data);
    }
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: (payload: PaymentGatewayData) =>
      client.post('/api/admin/update_pay_gateway', payload),
    onSuccess: () => {
      toast.success('Payment gateway settings updated successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-payment-gateways'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to update payment gateway');
    },
  });

  const handleFieldChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleToggle = (activeField: string) => {
    const currentValue = formData[activeField as keyof PaymentGatewayData];
    setFormData((prev) => ({ ...prev, [activeField]: currentValue === 1 ? 0 : 1 }));
  };

  const handleSaveAll = () => {
    updateMutation.mutate(formData);
  };

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
        Failed to load payment gateway settings
      </Alert>
    );
  }

  if (isLoading) {
    return <PageLoader inline subtitle="Loading payments…" />;
  }

  const gateways = [
    {
      title: 'Stripe',
      icon: '💳',
      description: 'Accept credit cards and online payments',
      activeField: 'stripe_active',
      color: '#635BFF',
      fields: [
        {
          name: 'pay_stripe_id',
          label: 'Publishable Key',
          value: formData.pay_stripe_id || '',
          placeholder: 'pk_live_...',
        },
        {
          name: 'pay_stripe_key',
          label: 'Secret Key',
          value: formData.pay_stripe_key || '',
          placeholder: 'sk_live_...',
          type: 'password',
        },
      ],
    },
    {
      title: 'PayPal',
      icon: '🅿️',
      description: 'Accept PayPal and credit card payments',
      activeField: 'paypal_active',
      color: '#0070BA',
      fields: [
        {
          name: 'pay_paypal_id',
          label: 'Client ID',
          value: formData.pay_paypal_id || '',
          placeholder: 'Your PayPal Client ID',
        },
        {
          name: 'pay_paypal_key',
          label: 'Secret Key',
          value: formData.pay_paypal_key || '',
          placeholder: 'Your PayPal Secret Key',
          type: 'password',
        },
      ],
    },
    {
      title: 'Razorpay',
      icon: '💎',
      description: 'Accept payments in India',
      activeField: 'rz_active',
      color: '#3395FF',
      fields: [
        {
          name: 'rz_id',
          label: 'Key ID',
          value: formData.rz_id || '',
          placeholder: 'rzp_live_...',
        },
        {
          name: 'rz_key',
          label: 'Key Secret',
          value: formData.rz_key || '',
          placeholder: 'Your Razorpay Secret',
          type: 'password',
        },
      ],
    },
    {
      title: 'Paystack',
      icon: '🔷',
      description: 'Accept payments in Africa',
      activeField: 'paystack_active',
      color: '#00C3F7',
      fields: [
        {
          name: 'pay_paystack_id',
          label: 'Public Key',
          value: formData.pay_paystack_id || '',
          placeholder: 'pk_live_...',
        },
        {
          name: 'pay_paystack_key',
          label: 'Secret Key',
          value: formData.pay_paystack_key || '',
          placeholder: 'sk_live_...',
          type: 'password',
        },
      ],
    },
    {
      title: 'Mercado Pago',
      icon: '🇦🇷',
      description: 'Accept payments in Latin America',
      activeField: 'mercadopago_active',
      color: '#00B1EA',
      fields: [
        {
          name: 'pay_mercadopago_public_key',
          label: 'Public Key',
          value: formData.pay_mercadopago_public_key || '',
          placeholder: 'APP_USR-...',
        },
        {
          name: 'pay_mercadopago_access_token',
          label: 'Access Token',
          value: formData.pay_mercadopago_access_token || '',
          placeholder: 'APP_USR-...',
          type: 'password',
        },
      ],
    },
    {
      title: 'Offline Payment',
      icon: '💵',
      description: 'Manual/Bank transfer payments',
      activeField: 'offline_active',
      color: '#4CAF50',
      fields: [
        {
          name: 'pay_offline_id',
          label: 'Payment Instructions',
          value: formData.pay_offline_id || '',
          placeholder: 'Bank account details or payment instructions',
        },
        {
          name: 'pay_offline_key',
          label: 'Additional Notes',
          value: formData.pay_offline_key || '',
          placeholder: 'Additional information for customers',
        },
      ],
    },
  ];

  return (
    <Box width="100%">
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          mb: 3,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: '#e3f2fd',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PaymentIcon sx={{ fontSize: 24, color: '#1976d2' }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5 }}>
              Payment Gateways
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px' }}>
              Configure payment methods for subscription plans
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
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
          <Button
            variant="contained"
            startIcon={updateMutation.isPending ? <CircularProgress size={16} /> : <SaveIcon />}
            onClick={handleSaveAll}
            disabled={updateMutation.isPending}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              bgcolor: '#1976d2',
              '&:hover': { bgcolor: '#1565c0' },
            }}
          >
            {updateMutation.isPending ? 'Saving...' : 'Save All Changes'}
          </Button>
        </Box>
      </Box>

      {/* Gateway Cards */}
      <Grid container spacing={2}>
        {gateways.map((gateway) => (
          <Grid item xs={12} key={gateway.title}>
            <GatewayCard
              title={gateway.title}
              icon={gateway.icon}
              description={gateway.description}
              isActive={formData[gateway.activeField as keyof PaymentGatewayData] === 1}
              onToggle={() => handleToggle(gateway.activeField)}
              fields={gateway.fields}
              onFieldChange={handleFieldChange}
              color={gateway.color}
            />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default AdminPayments;
