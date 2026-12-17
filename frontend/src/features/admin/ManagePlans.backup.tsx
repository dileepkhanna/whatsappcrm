import { useState, useEffect } from 'react';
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
  FormControlLabel,
  Grid,
  IconButton,
  Stack,
  Switch,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Divider,
  Tooltip,
  InputAdornment,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  Tag as TagIcon,
  Note as NoteIcon,
  SmartToy as ChatbotIcon,
  Cloud as CloudIcon,
  Description as FormIcon,
  QrCode as QrCodeIcon,
  Whatshot as WarmIcon,
  Instagram as InstagramIcon,
  Telegram as TelegramIcon,
  Phone as PhoneIcon,
  Schedule as ScheduleIcon,
  Contacts as ContactsIcon,
  Inventory as PlanIcon,
  AttachMoney as MoneyIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import toast from 'react-hot-toast';

interface Plan {
  id: number;
  title: string;
  short_description: string;
  allow_tag: boolean;
  allow_note: boolean;
  allow_chatbot: boolean;
  contact_limit: number;
  allow_api: boolean;
  is_trial: boolean;
  price: number;
  price_strike?: number;
  plan_duration_in_days: number;
  qr_account: number;
  wa_warmer: boolean;
  rest_api_qr: boolean;
  instagram_inbox: boolean;
  telegram_inbox: boolean;
  allow_wa_forms: boolean;
  createdAt: string;
}

const emptyPlan: Omit<Plan, 'id' | 'createdAt'> = {
  title: '',
  short_description: '',
  allow_tag: false,
  allow_note: false,
  allow_chatbot: false,
  contact_limit: 100,
  allow_api: false,
  is_trial: false,
  price: 0,
  price_strike: 0,
  plan_duration_in_days: 30,
  qr_account: 0,
  wa_warmer: false,
  rest_api_qr: false,
  instagram_inbox: false,
  telegram_inbox: false,
  allow_wa_forms: false,
};

/* Updated: Horizontal layout with icon and text side-by-side - v2.0 */
const ManagePlans = () => {
  const [open, setOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [formData, setFormData] = useState<Omit<Plan, 'id' | 'createdAt'>>(emptyPlan);
  const queryClient = useQueryClient();

  // Fetch plans
  const { data: plansData, isLoading } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: async () => {
      const response = await client.get('/api/admin/get_plans');
      return response.data;
    },
  });

  const plans: Plan[] = plansData?.data || [];

  // Add plan mutation
  const addPlanMutation = useMutation({
    mutationFn: async (data: Omit<Plan, 'id' | 'createdAt'>) => {
      return client.post('/api/admin/add_plan', data);
    },
    onSuccess: () => {
      toast.success('Plan created successfully!');
      queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      handleClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || 'Failed to create plan');
    },
  });

  // Update plan mutation
  const updatePlanMutation = useMutation({
    mutationFn: async (data: Plan) => {
      return client.post('/api/admin/update_plan_data', data);
    },
    onSuccess: () => {
      toast.success('Plan updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      handleClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || 'Failed to update plan');
    },
  });

  // Delete plan mutation
  const deletePlanMutation = useMutation({
    mutationFn: async (id: number) => {
      return client.post('/api/admin/del_plan', { id });
    },
    onSuccess: () => {
      toast.success('Plan deleted successfully!');
      queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      setDeleteDialogOpen(false);
      setSelectedPlan(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.msg || 'Failed to delete plan');
    },
  });

  const handleOpen = (plan?: Plan) => {
    if (plan) {
      setEditMode(true);
      setSelectedPlan(plan);
      setFormData({
        title: plan.title,
        short_description: plan.short_description,
        allow_tag: Boolean(plan.allow_tag),
        allow_note: Boolean(plan.allow_note),
        allow_chatbot: Boolean(plan.allow_chatbot),
        contact_limit: plan.contact_limit,
        allow_api: Boolean(plan.allow_api),
        is_trial: Boolean(plan.is_trial),
        price: plan.price,
        price_strike: plan.price_strike || 0,
        plan_duration_in_days: plan.plan_duration_in_days,
        qr_account: plan.qr_account,
        wa_warmer: Boolean(plan.wa_warmer),
        rest_api_qr: Boolean(plan.rest_api_qr),
        instagram_inbox: Boolean(plan.instagram_inbox),
        telegram_inbox: Boolean(plan.telegram_inbox),
        allow_wa_forms: Boolean(plan.allow_wa_forms),
      });
    } else {
      setEditMode(false);
      setSelectedPlan(null);
      setFormData(emptyPlan);
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setEditMode(false);
    setSelectedPlan(null);
    setFormData(emptyPlan);
  };

  const handleSubmit = () => {
    if (!formData.title || !formData.short_description) {
      toast.error('Please fill in required fields');
      return;
    }

    if (editMode && selectedPlan) {
      updatePlanMutation.mutate({ ...formData, id: selectedPlan.id, createdAt: selectedPlan.createdAt });
    } else {
      addPlanMutation.mutate(formData);
    }
  };

  const handleDeleteClick = (plan: Plan) => {
    setSelectedPlan(plan);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (selectedPlan) {
      deletePlanMutation.mutate(selectedPlan.id);
    }
  };

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h5" fontWeight="bold">
            Manage Plans
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Create and manage subscription plans for your users
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpen()}
          sx={{
            bgcolor: '#1a1a1a',
            '&:hover': { bgcolor: '#000' },
            textTransform: 'none',
            fontSize: '14px',
            fontWeight: 600,
            borderRadius: 2,
          }}
        >
          Add New Plan
        </Button>
      </Box>

      {/* Plans Grid */}
      <Grid container spacing={3}>
        {plans.length === 0 ? (
          <Grid item xs={12}>
            <Alert severity="info">
              No plans created yet. Click "Add New Plan" to create your first subscription plan.
            </Alert>
          </Grid>
        ) : (
          plans.map((plan) => (
            <Grid item xs={12} sm={12} md={6} lg={6} xl={6} key={plan.id}>
              <Card
                elevation={0}
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.2s',
                  minWidth: { md: '400px', lg: '500px' },
                  '&:hover': {
                    borderColor: 'primary.light',
                    boxShadow: 2,
                  },
                }}
              >
                <CardContent sx={{ p: 3, flex: 1 }}>
                  {/* Badges Row */}
                  <Box display="flex" gap={1.5} mb={2.5} alignItems="center">
                    <Chip
                      label="Paid"
                      icon={<Box component="span" sx={{ width: 18, height: 18, borderRadius: '50%', bgcolor: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: '#1976d2', ml: '6px !important' }}>0</Box>}
                      size="small"
                      sx={{
                        bgcolor: plan.is_trial ? '#e8f5e9' : '#e3f2fd',
                        color: plan.is_trial ? '#2e7d32' : '#1976d2',
                        fontWeight: 600,
                        fontSize: '13px',
                        height: 28,
                        px: 0.5,
                        '& .MuiChip-icon': {
                          marginLeft: '6px',
                        },
                        '& .MuiChip-label': {
                          pl: 1,
                          pr: 1.5,
                        }
                      }}
                    />
                    <Chip
                      icon={<Box component="span" sx={{ fontSize: '16px', ml: '6px !important' }}>✓</Box>}
                      label="WA Forms"
                      size="small"
                      sx={{
                        bgcolor: plan.allow_wa_forms ? '#dcfce7' : '#f5f5f5',
                        color: plan.allow_wa_forms ? '#16a34a' : '#9e9e9e',
                        fontWeight: 600,
                        fontSize: '13px',
                        height: 28,
                        px: 0.5,
                        '& .MuiChip-icon': {
                          marginLeft: '6px',
                          color: plan.allow_wa_forms ? '#16a34a' : '#9e9e9e',
                        },
                        '& .MuiChip-label': {
                          pl: 0.5,
                          pr: 1.5,
                        }
                      }}
                    />
                  </Box>

                  {/* Plan Title */}
                  <Typography variant="h6" fontWeight="bold" mb={0.5} sx={{ fontSize: '1.375rem', color: 'text.primary' }}>
                    {plan.title}
                  </Typography>
                  
                  {/* Plan Description */}
                  <Typography variant="body2" color="text.secondary" mb={2.5} sx={{ fontSize: '14px', lineHeight: 1.5 }}>
                    {plan.short_description}
                  </Typography>

                  {/* Pricing Box with Gray Background */}
                  <Box 
                    sx={{
                      bgcolor: '#f5f5f5',
                      borderRadius: 3,
                      p: 2.5,
                      mb: 3,
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="baseline" mb={0.5}>
                      <Typography variant="h3" fontWeight="bold" sx={{ fontSize: '2.5rem', lineHeight: 1, color: 'text.primary' }}>
                        {plan.is_trial ? '0.00' : Number(plan.price).toFixed(2)}
                      </Typography>
                      {plan.price_strike && plan.price_strike > 0 && !plan.is_trial && (
                        <Typography 
                          variant="body1" 
                          color="text.disabled" 
                          sx={{ 
                            textDecoration: 'line-through',
                            fontSize: '18px',
                          }}
                        >
                          {Number(plan.price_strike).toFixed(2)}
                        </Typography>
                      )}
                    </Stack>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px' }}>
                      For {plan.plan_duration_in_days} days
                    </Typography>
                  </Box>

                  {/* Features Section */}
                  <Box>
                    <Typography 
                      variant="subtitle2" 
                      fontWeight={600} 
                      mb={2} 
                      fontSize="11px" 
                      color="text.disabled"
                      letterSpacing="1px"
                      textTransform="uppercase"
                    >
                      Included Features
                    </Typography>
                    
                    <Stack spacing={1.75}>
                      <PlanFeature
                        enabled={true}
                        label="Contact Limit"
                        value={plan.contact_limit.toString()}
                      />
                      <PlanFeature
                        enabled={plan.allow_tag}
                        label="Allow Chat Tags"
                      />
                      <PlanFeature
                        enabled={plan.allow_note}
                        label="Allow Chat Notes"
                      />
                      <PlanFeature
                        enabled={plan.allow_chatbot}
                        label="Allow WhatsApp Chatbot"
                      />
                      <PlanFeature
                        enabled={plan.allow_api}
                        label="Allow Cloud API"
                      />
                      <PlanFeature
                        enabled={plan.allow_wa_forms}
                        label="Allow WhatsApp Forms"
                      />
                      
                      {/* QR Add-on Badge centered above features */}
                      {(plan.qr_account > 0 || plan.rest_api_qr || plan.wa_warmer) && (
                        <Box sx={{ display: 'flex', justifyContent: 'center', my: 1.5 }}>
                          <Chip
                            label="🔌QR Add-on"
                            size="small"
                            sx={{
                              bgcolor: '#fff8e1',
                              color: '#f57c00',
                              fontWeight: 600,
                              fontSize: '12px',
                              height: 26,
                              borderRadius: 2,
                              border: '1px solid #ffe082',
                            }}
                          />
                        </Box>
                      )}
                      
                      <PlanFeature
                        enabled={plan.qr_account > 0}
                        label="Allowed QR Accounts"
                      />
                      <PlanFeature
                        enabled={plan.rest_api_qr}
                        label="QR API Access"
                      />
                      <PlanFeature
                        enabled={plan.wa_warmer}
                        label="WhatsApp Warmer"
                      />
                      
                      {/* Instagram Add-on Badge centered above feature */}
                      {plan.instagram_inbox && (
                        <Box sx={{ display: 'flex', justifyContent: 'center', my: 1.5 }}>
                          <Chip
                            label="📷Instagram Add-on"
                            size="small"
                            sx={{
                              bgcolor: '#fce4ec',
                              color: '#c2185b',
                              fontWeight: 600,
                              fontSize: '12px',
                              height: 26,
                              borderRadius: 2,
                              border: '1px solid #f8bbd0',
                            }}
                          />
                        </Box>
                      )}
                      
                      <PlanFeature
                        enabled={plan.instagram_inbox}
                        label="Instagram Inbox"
                      />
                      
                      {/* Telegram Add-on Badge centered above feature */}
                      {plan.telegram_inbox && (
                        <Box sx={{ display: 'flex', justifyContent: 'center', my: 1.5 }}>
                          <Chip
                            label="✈️Telegram Add-on"
                            size="small"
                            sx={{
                              bgcolor: '#e3f2fd',
                              color: '#1976d2',
                              fontWeight: 600,
                              fontSize: '12px',
                              height: 26,
                              borderRadius: 2,
                              border: '1px solid #bbdefb',
                            }}
                          />
                        </Box>
                      )}
                      
                      <PlanFeature
                        enabled={plan.telegram_inbox}
                        label="Telegram Inbox"
                      />
                    </Stack>
                  </Box>
                </CardContent>

                {/* Action Buttons Footer */}
                <Box
                  sx={{
                    borderTop: '1px solid',
                    borderColor: 'divider',
                    p: 1.5,
                    display: 'flex',
                    gap: 1,
                  }}
                >
                  <Button
                    fullWidth
                    size="small"
                    variant="outlined"
                    startIcon={<EditIcon />}
                    onClick={() => handleOpen(plan)}
                    sx={{
                      textTransform: 'none',
                      borderColor: 'divider',
                      color: 'text.primary',
                      '&:hover': {
                        borderColor: 'primary.main',
                        bgcolor: 'primary.50',
                      },
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    fullWidth
                    size="small"
                    variant="outlined"
                    startIcon={<DeleteIcon />}
                    onClick={() => handleDeleteClick(plan)}
                    sx={{
                      textTransform: 'none',
                      borderColor: 'divider',
                      color: 'error.main',
                      '&:hover': {
                        borderColor: 'error.main',
                        bgcolor: 'error.50',
                      },
                    }}
                  >
                    Delete
                  </Button>
                </Box>
              </Card>
            </Grid>
          ))
        )}
      </Grid>

      {/* Add/Edit Dialog */}
      <Dialog 
        open={open} 
        onClose={handleClose} 
        maxWidth="md" 
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            maxWidth: '800px',
          }
        }}
      >
        <DialogTitle sx={{ pb: 2 }}>
          <Box display="flex" alignItems="center" gap={1.5}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 1.5,
                bgcolor: '#1a1a1a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AddIcon sx={{ color: 'white', fontSize: 20 }} />
            </Box>
            <Typography variant="h6" fontWeight="bold">
              {editMode ? 'Edit Plan' : 'Add New Plan'}
            </Typography>
          </Box>
          <IconButton
            onClick={handleClose}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        
        <DialogContent sx={{ p: 2, maxHeight: 'calc(100vh - 200px)', overflowY: 'auto' }}>
          <Grid container spacing={2}>
            {/* Left Column - Basic Information */}
            <Grid item xs={12} md={6}>
              <Typography 
                variant="subtitle2" 
                fontWeight={600} 
                mb={2}
                color="text.secondary"
                fontSize="11px"
                letterSpacing="0.5px"
              >
                BASIC INFORMATION
              </Typography>
              
              <Stack spacing={2}>
                {/* Plan Title */}
                <TextField
                  label="Plan Title"
                  placeholder="e.g. Premium Plan"
                  fullWidth
                  required
                  size="small"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <PlanIcon sx={{ color: 'text.disabled', fontSize: 18 }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                {/* Is Trial Plan */}
                <Box>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={formData.is_trial}
                        onChange={(e) => setFormData({ ...formData, is_trial: e.target.checked })}
                      />
                    }
                    label={
                      <Box>
                        <Typography variant="body2" fontWeight={500}>
                          Is this a trial plan?
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Trial plans are free with limited features
                        </Typography>
                      </Box>
                    }
                  />
                </Box>

                {/* Plan Price */}
                {!formData.is_trial && (
                  <TextField
                    label="Plan Price"
                    placeholder="e.g. 29.99"
                    fullWidth
                    size="small"
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Typography variant="body2" color="text.secondary">$</Typography>
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                )}

                {/* Original Price (Crossed Out) */}
                {!formData.is_trial && (
                  <Box>
                    <TextField
                      label="Original Price (Crossed Out)"
                      placeholder="e.g. 39.99"
                      fullWidth
                      size="small"
                      type="number"
                      value={formData.price_strike}
                      onChange={(e) => setFormData({ ...formData, price_strike: parseFloat(e.target.value) || 0 })}
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              <Typography variant="body2" color="text.secondary">$</Typography>
                            </InputAdornment>
                          ),
                        },
                      }}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                      It will show like this
                    </Typography>
                  </Box>
                )}

                {/* Plan Duration */}
                <TextField
                  label="Plan Duration (Days)"
                  placeholder="e.g. 30"
                  fullWidth
                  size="small"
                  required
                  type="number"
                  value={formData.plan_duration_in_days}
                  onChange={(e) => setFormData({ ...formData, plan_duration_in_days: parseInt(e.target.value) || 30 })}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <ScheduleIcon sx={{ color: 'text.disabled', fontSize: 18 }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                {/* Short Description */}
                <TextField
                  label="Short Description"
                  placeholder="Describe your plan briefly"
                  fullWidth
                  size="small"
                  required
                  multiline
                  rows={2}
                  value={formData.short_description}
                  onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
                />

                {/* Contact Limit */}
                <TextField
                  label="Contact Limit"
                  placeholder="100"
                  fullWidth
                  size="small"
                  type="number"
                  value={formData.contact_limit}
                  onChange={(e) => setFormData({ ...formData, contact_limit: parseInt(e.target.value) || 0 })}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <ContactsIcon sx={{ color: 'text.disabled', fontSize: 18 }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Stack>
            </Grid>

            {/* Right Column - Features & Permissions */}
            <Grid item xs={12} md={6}>
              <Typography 
                variant="subtitle2" 
                fontWeight={600} 
                mb={1}
                color="text.secondary"
                fontSize="11px"
                letterSpacing="0.5px"
              >
                FEATURES & PERMISSIONS
              </Typography>

              <Stack spacing={0}>
                {/* Allow Chat Tags */}
                <Box 
                  display="flex" 
                  alignItems="center" 
                  justifyContent="space-between"
                  sx={{ 
                    py: 0.75,
                    px: 0,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1}>
                    <TagIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" fontSize="13px" color="text.primary">
                      Allow Chat Tags
                    </Typography>
                  </Box>
                  <Switch
                    checked={formData.allow_tag}
                    onChange={(e) => setFormData({ ...formData, allow_tag: e.target.checked })}
                    size="small"
                  />
                </Box>

                {/* Allow Chat Notes */}
                <Box 
                  display="flex" 
                  alignItems="center" 
                  justifyContent="space-between"
                  sx={{ 
                    py: 0.75,
                    px: 0,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1}>
                    <NoteIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" fontSize="13px" color="text.primary">
                      Allow Chat Notes
                    </Typography>
                  </Box>
                  <Switch
                    checked={formData.allow_note}
                    onChange={(e) => setFormData({ ...formData, allow_note: e.target.checked })}
                    size="small"
                  />
                </Box>

                {/* Allow WhatsApp Chatbot */}
                <Box 
                  display="flex" 
                  alignItems="center" 
                  justifyContent="space-between"
                  sx={{ 
                    py: 0.75,
                    px: 0,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1}>
                    <ChatbotIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" fontSize="13px" color="text.primary">
                      Allow WhatsApp Chatbot
                    </Typography>
                  </Box>
                  <Switch
                    checked={formData.allow_chatbot}
                    onChange={(e) => setFormData({ ...formData, allow_chatbot: e.target.checked })}
                    size="small"
                  />
                </Box>

                {/* Allow Cloud API */}
                <Box 
                  display="flex" 
                  alignItems="center" 
                  justifyContent="space-between"
                  sx={{ 
                    py: 0.75,
                    px: 0,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1}>
                    <CloudIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" fontSize="13px" color="text.primary">
                      Allow Cloud API
                    </Typography>
                  </Box>
                  <Switch
                    checked={formData.allow_api}
                    onChange={(e) => setFormData({ ...formData, allow_api: e.target.checked })}
                    size="small"
                  />
                </Box>

                {/* Allow WhatsApp Forms */}
                <Box 
                  display="flex" 
                  alignItems="center" 
                  justifyContent="space-between"
                  sx={{ 
                    py: 0.75,
                    px: 0,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1}>
                    <FormIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" fontSize="13px" color="text.primary">
                      Allow WhatsApp Forms
                    </Typography>
                  </Box>
                  <Switch
                    checked={formData.allow_wa_forms}
                    onChange={(e) => setFormData({ ...formData, allow_wa_forms: e.target.checked })}
                    size="small"
                  />
                </Box>

                {/* QR Add-on Badge */}
                <Box 
                  sx={{ 
                    display: 'flex', 
                    justifyContent: 'flex-end',
                    pt: 1.5,
                    pb: 1,
                  }}
                >
                  <Chip
                    icon={<QrCodeIcon sx={{ fontSize: 14, color: '#f57c00 !important' }} />}
                    label="QR Add-on"
                    size="small"
                    sx={{
                      bgcolor: '#fff8e1',
                      color: '#f57c00',
                      fontWeight: 600,
                      fontSize: '11px',
                      height: 22,
                      border: '1px solid #ffe082',
                      '& .MuiChip-icon': {
                        marginLeft: '6px',
                      },
                    }}
                  />
                </Box>

                {/* Allowed QR Accounts */}
                <Box sx={{ mb: 1 }}>
                  <TextField
                    label="Allowed QR Accounts"
                    placeholder="0"
                    fullWidth
                    type="number"
                    size="small"
                    value={formData.qr_account}
                    onChange={(e) => setFormData({ ...formData, qr_account: parseInt(e.target.value) || 0 })}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <QrCodeIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Box>

                {/* QR API Access */}
                <Box 
                  display="flex" 
                  alignItems="center" 
                  justifyContent="space-between"
                  sx={{ 
                    py: 0.75,
                    px: 0,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1}>
                    <QrCodeIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" fontSize="13px" color="text.primary">
                      QR API Access
                    </Typography>
                  </Box>
                  <Switch
                    checked={formData.rest_api_qr}
                    onChange={(e) => setFormData({ ...formData, rest_api_qr: e.target.checked })}
                    size="small"
                  />
                </Box>

                {/* WhatsApp Warmer */}
                <Box 
                  display="flex" 
                  alignItems="center" 
                  justifyContent="space-between"
                  sx={{ 
                    py: 0.75,
                    px: 0,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1}>
                    <WarmIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" fontSize="13px" color="text.primary">
                      WhatsApp Warmer
                    </Typography>
                  </Box>
                  <Switch
                    checked={formData.wa_warmer}
                    onChange={(e) => setFormData({ ...formData, wa_warmer: e.target.checked })}
                    size="small"
                  />
                </Box>

                {/* Instagram Add-on Badge */}
                <Box 
                  sx={{ 
                    display: 'flex', 
                    justifyContent: 'flex-end',
                    pt: 1.5,
                    pb: 1,
                  }}
                >
                  <Chip
                    icon={<InstagramIcon sx={{ fontSize: 14, color: '#c2185b !important' }} />}
                    label="Instagram Add-on"
                    size="small"
                    sx={{
                      bgcolor: '#fce4ec',
                      color: '#c2185b',
                      fontWeight: 600,
                      fontSize: '11px',
                      height: 22,
                      border: '1px solid #f8bbd0',
                      '& .MuiChip-icon': {
                        marginLeft: '6px',
                      },
                    }}
                  />
                </Box>

                {/* Instagram Inbox */}
                <Box 
                  display="flex" 
                  alignItems="center" 
                  justifyContent="space-between"
                  sx={{ 
                    py: 0.75,
                    px: 0,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1}>
                    <InstagramIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" fontSize="13px" color="text.primary">
                      Instagram Inbox
                    </Typography>
                  </Box>
                  <Switch
                    checked={formData.instagram_inbox}
                    onChange={(e) => setFormData({ ...formData, instagram_inbox: e.target.checked })}
                    size="small"
                  />
                </Box>

                {/* Telegram Add-on Badge */}
                <Box 
                  sx={{ 
                    display: 'flex', 
                    justifyContent: 'flex-end',
                    pt: 1.5,
                    pb: 1,
                  }}
                >
                  <Chip
                    icon={<TelegramIcon sx={{ fontSize: 14, color: '#1976d2 !important' }} />}
                    label="Telegram Add-on"
                    size="small"
                    sx={{
                      bgcolor: '#e3f2fd',
                      color: '#1976d2',
                      fontWeight: 600,
                      fontSize: '11px',
                      height: 22,
                      border: '1px solid #bbdefb',
                      '& .MuiChip-icon': {
                        marginLeft: '6px',
                      },
                    }}
                  />
                </Box>

                {/* Telegram Inbox */}
                <Box 
                  display="flex" 
                  alignItems="center" 
                  justifyContent="space-between"
                  sx={{ 
                    py: 0.75,
                    px: 0,
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1}>
                    <TelegramIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" fontSize="13px" color="text.primary">
                      Telegram Inbox
                    </Typography>
                  </Box>
                  <Switch
                    checked={formData.telegram_inbox}
                    onChange={(e) => setFormData({ ...formData, telegram_inbox: e.target.checked })}
                    size="small"
                  />
                </Box>
              </Stack>
            </Grid>
          </Grid>
        </DialogContent>
        
        <DialogActions sx={{ p: 2.5, gap: 1 }}>
          <Button 
            onClick={handleClose}
            variant="outlined"
            sx={{
              textTransform: 'none',
              borderColor: 'divider',
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={addPlanMutation.isPending || updatePlanMutation.isPending}
            sx={{
              bgcolor: '#1a1a1a',
              '&:hover': { bgcolor: '#000' },
              textTransform: 'none',
              minWidth: 120,
            }}
          >
            {addPlanMutation.isPending || updatePlanMutation.isPending ? (
              <CircularProgress size={20} sx={{ color: 'white' }} />
            ) : editMode ? (
              'Update Plan'
            ) : (
              'Create Plan'
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Plan</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete <strong>{selectedPlan?.title}</strong>? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteConfirm}
            disabled={deletePlanMutation.isPending}
          >
            {deletePlanMutation.isPending ? <CircularProgress size={20} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

// Plan Feature Component - Icon and text side-by-side, value on right
const PlanFeature = ({ 
  enabled, 
  label, 
  value,
  badge,
  badgeColor,
  badgeTextColor,
}: { 
  enabled: boolean; 
  label: string; 
  value?: string;
  badge?: string;
  badgeColor?: string;
  badgeTextColor?: string;
}) => (
  <Box display="flex" alignItems="center" justifyContent="space-between" sx={{ minHeight: '32px' }}>
    {/* Left side: Icon + Text */}
    <Box display="flex" alignItems="center" gap={1.25}>
      {enabled ? (
        <CheckIcon sx={{ fontSize: 22, color: '#10b981', flexShrink: 0 }} />
      ) : (
        <CloseIcon sx={{ fontSize: 22, color: '#d1d5db', flexShrink: 0 }} />
      )}
      <Typography
        variant="body2"
        fontSize="15px"
        fontWeight={enabled ? 500 : 400}
        color={enabled ? 'text.primary' : 'text.disabled'}
        sx={{ lineHeight: 1.4 }}
      >
        {label}
      </Typography>
    </Box>
    
    {/* Right side: Value badge if present */}
    {value !== undefined && (
      <Box
        sx={{
          bgcolor: '#e8e8e8',
          color: 'text.primary',
          px: 2,
          py: 0.5,
          borderRadius: 2,
          fontSize: '14px',
          fontWeight: 700,
          minWidth: '50px',
          textAlign: 'center',
        }}
      >
        {value}
      </Box>
    )}
  </Box>
);

export default ManagePlans;
