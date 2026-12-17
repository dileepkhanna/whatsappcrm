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
  ToggleButton,
  ToggleButtonGroup,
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
  Phone as PhoneIcon,
  Schedule as ScheduleIcon,
  Contacts as ContactsIcon,
  Inventory as PlanIcon,
  AttachMoney as MoneyIcon,
  Star as StarIcon,
  Diamond as DiamondIcon,
  WorkspacePremium as ProIcon,
  Webhook as WebhookIcon,
  Widgets as WidgetIcon,
  Groups as AgentsIcon,
  Call as CallIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';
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
  allow_wa_call: boolean;
  allow_webhook: boolean;
  allow_chat_widget: boolean;
  allow_agents: boolean;
  allow_ai_voice: boolean;
  ai_voice_minutes: number;
  plan_type: 'base' | 'addon';
  /** 'contact_sales' = enterprise plan: no price, no online checkout */
  pricing_mode: 'fixed' | 'contact_sales';
  /** WhatsApp number, email or link used by the "Talk to sales" button */
  sales_contact: string;
  /** Enterprise card text (all optional) */
  tagline: string;
  /** one feature per line */
  custom_features: string;
  rates_title: string;
  /** one "Label | Value" per line */
  rate_rows: string;
  createdAt: string;
  userCount?: number;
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
  allow_wa_call: false,
  allow_webhook: false,
  allow_chat_widget: false,
  allow_agents: false,
  allow_ai_voice: false,
  ai_voice_minutes: 0,
  plan_type: 'base',
  pricing_mode: 'fixed',
  sales_contact: '',
  tagline: '',
  custom_features: '',
  rates_title: '',
  rate_rows: '',
};

const FEATURE_GROUPS = {
  core: {
    label: 'Core Features',
    items: [
      { key: 'allow_tag', label: 'Chat Tags', icon: <TagIcon sx={{ fontSize: 16 }} /> },
      { key: 'allow_note', label: 'Chat Notes', icon: <NoteIcon sx={{ fontSize: 16 }} /> },
      { key: 'allow_chatbot', label: 'WhatsApp Chatbot', icon: <ChatbotIcon sx={{ fontSize: 16 }} /> },
      { key: 'allow_api', label: 'Cloud API', icon: <CloudIcon sx={{ fontSize: 16 }} /> },
      { key: 'allow_wa_forms', label: 'WhatsApp Forms', icon: <FormIcon sx={{ fontSize: 16 }} /> },
    ],
  },
  qr: {
    label: 'QR Add-on',
    items: [
      { key: 'qr_account', label: 'QR Accounts', type: 'number', icon: <QrCodeIcon sx={{ fontSize: 16 }} /> },
      { key: 'rest_api_qr', label: 'QR API Access', icon: <QrCodeIcon sx={{ fontSize: 16 }} /> },
      { key: 'wa_warmer', label: 'WhatsApp Warmer', icon: <WarmIcon sx={{ fontSize: 16 }} /> },
    ],
  },
  social: {
    label: 'Social Inbox',
    items: [
      { key: 'instagram_inbox', label: 'Instagram Inbox', icon: <InstagramIcon sx={{ fontSize: 16 }} /> },
    ],
  },
  automation: {
    label: 'Automation & Add-ons',
    items: [
      { key: 'allow_wa_call', label: 'AI WhatsApp Calling', icon: <CallIcon sx={{ fontSize: 16 }} /> },
      { key: 'allow_ai_voice', label: 'AI Phone Calling (Twilio)', icon: <CallIcon sx={{ fontSize: 16 }} /> },
      { key: 'ai_voice_minutes', label: 'AI Phone minutes / month', type: 'number', icon: <CallIcon sx={{ fontSize: 16 }} /> },
      { key: 'allow_webhook', label: 'Webhook Automation', icon: <WebhookIcon sx={{ fontSize: 16 }} /> },
      { key: 'allow_chat_widget', label: 'Chat Widget', icon: <WidgetIcon sx={{ fontSize: 16 }} /> },
      { key: 'allow_agents', label: 'Team Agents', icon: <AgentsIcon sx={{ fontSize: 16 }} /> },
    ],
  },
} as const;

const ManagePlans = () => {
  const [open, setOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [formData, setFormData] = useState<Omit<Plan, 'id' | 'createdAt'>>(emptyPlan);
  const [activeTab, setActiveTab] = useState<'basic' | 'features'>('basic');
  const queryClient = useQueryClient();

  const { data: plansData, isLoading } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: async () => {
      const response = await client.get('/api/admin/get_plans');
      return response.data;
    },
  });

  const plans: Plan[] = plansData?.data || [];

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
        allow_wa_call: Boolean(plan.allow_wa_call),
        allow_webhook: Boolean(plan.allow_webhook),
        allow_chat_widget: Boolean(plan.allow_chat_widget),
        allow_agents: Boolean(plan.allow_agents),
        allow_ai_voice: Boolean(plan.allow_ai_voice),
        ai_voice_minutes: Number(plan.ai_voice_minutes) || 0,
        plan_type: plan.plan_type === 'addon' ? 'addon' : 'base',
        pricing_mode: plan.pricing_mode === 'contact_sales' ? 'contact_sales' : 'fixed',
        sales_contact: plan.sales_contact || '',
        tagline: plan.tagline || '',
        custom_features: plan.custom_features || '',
        rates_title: plan.rates_title || '',
        rate_rows: plan.rate_rows || '',
      });
    } else {
      setEditMode(false);
      setSelectedPlan(null);
      setFormData(emptyPlan);
    }
    setActiveTab('basic');
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setEditMode(false);
    setSelectedPlan(null);
    setFormData(emptyPlan);
    setActiveTab('basic');
  };

  const handleSubmit = () => {
    if (!formData.title || !formData.short_description) {
      toast.error('Please fill in required fields');
      return;
    }

    if (formData.pricing_mode === 'contact_sales' && !formData.sales_contact.trim()) {
      toast.error('Enter a sales contact (WhatsApp number, email or link)');
      return;
    }

    if (formData.pricing_mode !== 'contact_sales' && !formData.is_trial && formData.plan_type !== 'addon' && (!formData.price || formData.price <= 0)) {
      toast.error('Please enter a valid price for paid plans');
      return;
    }

    if (!formData.plan_duration_in_days || formData.plan_duration_in_days <= 0) {
      toast.error('Plan duration must be greater than 0 days');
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

  const getPlanBadge = (plan: Plan) => {
    if (plan.pricing_mode === 'contact_sales') {
      return (
        <Chip
          label="ENTERPRISE"
          size="small"
          sx={{ bgcolor: '#fef3c7', color: '#b45309', fontWeight: 700, fontSize: '11px', height: 24, letterSpacing: '0.5px' }}
        />
      );
    }
    if (plan.plan_type === 'addon') {
      return (
        <Chip
          label="ADD-ON"
          size="small"
          sx={{
            bgcolor: '#ede9fe',
            color: '#6d28d9',
            fontWeight: 700,
            fontSize: '11px',
            height: 24,
            letterSpacing: '0.5px',
          }}
        />
      );
    }
    if (plan.is_trial) {
      return (
        <Chip
          icon={<StarIcon sx={{ fontSize: 14, color: 'white !important' }} />}
          label="TRIAL"
          size="small"
          sx={{
            bgcolor: '#10b981',
            color: 'white',
            fontWeight: 700,
            fontSize: '11px',
            height: 24,
            letterSpacing: '0.5px',
          }}
        />
      );
    }
    return (
      <Chip
        icon={<DiamondIcon sx={{ fontSize: 14, color: '#6366f1 !important' }} />}
        label="PAID"
        size="small"
        sx={{
          bgcolor: '#eef2ff',
          color: '#6366f1',
          fontWeight: 700,
          fontSize: '11px',
          height: 24,
          letterSpacing: '0.5px',
        }}
      />
    );
  };

  const renderFeatureItem = (feature: any, plan: Plan) => {
    const value = plan[feature.key as keyof Plan];
    const enabled = typeof value === 'boolean' ? value : (value as number) > 0;
    const displayValue = typeof value === 'number' ? value : undefined;

    return (
      <Box
        key={feature.key}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          py: 0.5,
          borderBottom: '1px solid',
          borderColor: 'divider',
          '&:last-child': {
            borderBottom: 'none',
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box
            sx={{
              width: 26,
              height: 26,
              borderRadius: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: enabled ? '#f0fdf4' : 'action.hover',
              color: enabled ? '#10b981' : 'text.disabled',
              flexShrink: 0,
            }}
          >
            {enabled ? <CheckIcon sx={{ fontSize: 16 }} /> : <CloseIcon sx={{ fontSize: 16 }} />}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box sx={{ color: enabled ? 'text.primary' : 'text.disabled' }}>
              {feature.icon}
            </Box>
            <Typography
              variant="body2"
              sx={{
                fontWeight: 500,
                fontSize: '13px',
                color: enabled ? 'text.primary' : 'text.disabled',
              }}
            >
              {feature.label}
            </Typography>
          </Box>
        </Box>
        {displayValue !== undefined && (
          <Chip
            label={displayValue}
            size="small"
            sx={{
              bgcolor: 'action.hover',
              fontWeight: 600,
              fontSize: '12px',
              height: 24,
            }}
          />
        )}
      </Box>
    );
  };

  if (isLoading) {
    return <PageLoader inline subtitle="Loading plans…" />;
  }

  return (
    <Box width="100%">
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          textAlign: 'left',
          mb: 3,
          width: '100%',
          gap: 2,
        }}
      >
        <Box sx={{ textAlign: 'left' }}>
          <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5, textAlign: 'left' }}>
            Manage Plans
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'left' }}>
            Create and manage subscription plans for your users
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpen()}
          sx={{
            flexShrink: 0,
            bgcolor: '#008069',
            '&:hover': { bgcolor: '#006e5a' },
            textTransform: 'none',
            fontWeight: 600,
            px: 3,
            py: 1,
            borderRadius: 2,
            boxShadow: 'none',
          }}
        >
          Add New Plan
        </Button>
      </Box>

      {/* Plans Grid */}
      <Grid container spacing={2.5} justifyContent="flex-start">
        {plans.length === 0 ? (
          <Grid size={{ xs: 12, md: 8, lg: 6 }}>
            <Alert
              severity="info"
              sx={{
                borderRadius: 2,
                '& .MuiAlert-icon': {
                  fontSize: 24,
                },
              }}
            >
              No plans created yet. Click "Add New Plan" to create your first subscription plan.
            </Alert>
          </Grid>
        ) : (
          plans.map((plan) => (
            <Grid size={{ xs: 12, sm: 12, md: 6, lg: 4 }} key={plan.id}>
              <Card
                elevation={0}
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 3,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  position: 'relative',
                  overflow: 'hidden',
                  maxWidth: 420,
                  width: '100%',
                  '&:hover': {
                    borderColor: 'primary.main',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                    transform: 'translateY(-2px)',
                  },
                }}
              >
                {/* Top Accent */}
                <Box
                  sx={{
                    height: 4,
                    bgcolor: plan.is_trial ? 'linear-gradient(135deg, #10b981 0%, #34d399 100%)' : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                    background: plan.is_trial
                      ? 'linear-gradient(135deg, #10b981 0%, #34d399 100%)'
                      : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                  }}
                />

                <CardContent sx={{ p: 2, flex: 1 }}>
                  {/* Badges Row */}
                  <Box display="flex" gap={0.75} mb={1.5} alignItems="center" flexWrap="wrap">
                    {getPlanBadge(plan)}
                    <Chip
                      label={`${plan.userCount || 0} users`}
                      size="small"
                      sx={{
                        bgcolor: 'action.hover',
                        color: 'text.secondary',
                        fontWeight: 600,
                        fontSize: '11px',
                        height: 24,
                      }}
                    />
                    <Chip
                      icon={<PhoneIcon sx={{ fontSize: 12 }} />}
                      label={`${plan.contact_limit} contacts`}
                      size="small"
                      sx={{
                        bgcolor: 'action.hover',
                        color: 'text.secondary',
                        fontWeight: 600,
                        fontSize: '11px',
                        height: 24,
                      }}
                    />
                  </Box>

                  {/* Plan Title */}
                  <Typography
                    variant="h6"
                    fontWeight="bold"
                    mb={0.5}
                    sx={{ fontSize: '1.25rem', color: 'text.primary' }}
                  >
                    {plan.title}
                  </Typography>

                  {/* Plan Description */}
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    mb={1.5}
                    sx={{ fontSize: '13px', lineHeight: 1.4 }}
                  >
                    {plan.short_description}
                  </Typography>

                  {/* Pricing Box */}
                  <Box
                    sx={{
                      bgcolor: 'action.hover',
                      borderRadius: 2,
                      p: 1.5,
                      mb: 2,
                      border: '1px solid',
                      borderColor: 'divider',
                    }}
                  >
                    {plan.pricing_mode === 'contact_sales' ? (
                      <Box>
                        <Typography variant="h5" sx={{ fontWeight: 'bold', lineHeight: 1.2 }}>Custom pricing</Typography>
                        <Typography variant="body2" color="text.secondary">Talk to sales · {plan.sales_contact}</Typography>
                      </Box>
                    ) : plan.is_trial ? (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Chip
                          label="FREE"
                          size="small"
                          sx={{
                            bgcolor: '#10b981',
                            color: 'white',
                            fontWeight: 700,
                            fontSize: '13px',
                            height: 28,
                          }}
                        />
                        <Typography variant="body2" color="text.secondary">
                          {plan.plan_duration_in_days} days trial
                        </Typography>
                      </Box>
                    ) : (
                      <Stack direction="row" spacing={1.5} alignItems="baseline">
                        <Typography variant="h3" fontWeight="bold" sx={{ fontSize: '2rem', lineHeight: 1, color: 'text.primary' }}>
                          ₹{Number(plan.price).toFixed(2)}
                        </Typography>
                        {plan.price_strike && plan.price_strike > 0 && (
                          <Typography
                            variant="body1"
                            color="text.disabled"
                            sx={{
                              textDecoration: 'line-through',
                              fontSize: '16px',
                            }}
                          >
                            ₹{Number(plan.price_strike).toFixed(2)}
                          </Typography>
                        )}
                        <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto' }}>
                          /{plan.plan_duration_in_days} days
                        </Typography>
                      </Stack>
                    )}
                  </Box>

                  {/* Features Section */}
                  <Box>
                    <Typography
                      variant="subtitle2"
                      fontWeight={700}
                      mb={1}
                      fontSize="11px"
                      color="text.secondary"
                      letterSpacing="0.8px"
                      textTransform="uppercase"
                    >
                      What's Included
                    </Typography>

                    <Stack spacing={0}>
                      {/* Contact Limit */}
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          py: 0.5,
                          borderBottom: '1px solid',
                          borderColor: 'divider',
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <ContactsIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                          <Typography variant="body2" fontSize="13px" fontWeight={500}>
                            Contact Limit
                          </Typography>
                        </Box>
                        <Chip
                          label={plan.contact_limit.toLocaleString()}
                          size="small"
                          sx={{
                            bgcolor: 'action.hover',
                            fontWeight: 700,
                            fontSize: '12px',
                            height: 24,
                          }}
                        />
                      </Box>

                      {/* Core Features */}
                      {FEATURE_GROUPS.core.items.map((feature: any) => renderFeatureItem(feature, plan))}

                      {/* QR Add-on Section */}
                      <Box sx={{ mt: 1, mb: 0.5 }}>
                        <Typography
                          variant="caption"
                          fontWeight={700}
                          fontSize="10px"
                          color="#f57c00"
                          letterSpacing="0.5px"
                          textTransform="uppercase"
                          sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
                        >
                          <QrCodeIcon sx={{ fontSize: 14 }} />
                          QR Add-on
                        </Typography>
                      </Box>
                      {FEATURE_GROUPS.qr.items.map((feature) => renderFeatureItem(feature, plan))}

                      {/* Social Inbox Section */}
                      <Box sx={{ mt: 1, mb: 0.5 }}>
                        <Typography
                          variant="caption"
                          fontWeight={700}
                          fontSize="10px"
                          color="#6366f1"
                          letterSpacing="0.5px"
                          textTransform="uppercase"
                          sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
                        >
                          <PhoneIcon sx={{ fontSize: 14 }} />
                          Social Inbox
                        </Typography>
                      </Box>
                      {FEATURE_GROUPS.social.items.map((feature) => renderFeatureItem(feature, plan))}

                      {/* Automation & Add-ons Section */}
                      <Box sx={{ mt: 1, mb: 0.5 }}>
                        <Typography
                          variant="caption"
                          fontWeight={700}
                          fontSize="10px"
                          color="#6366f1"
                          letterSpacing="0.5px"
                          textTransform="uppercase"
                          sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
                        >
                          <WebhookIcon sx={{ fontSize: 14 }} />
                          Automation &amp; Add-ons
                        </Typography>
                      </Box>
                      {FEATURE_GROUPS.automation.items.map((feature) => renderFeatureItem(feature, plan))}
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
                    bgcolor: 'action.hover',
                  }}
                >
                  <Button
                    fullWidth
                    size="small"
                    variant="outlined"
                    startIcon={<EditIcon sx={{ fontSize: 16 }} />}
                    onClick={() => handleOpen(plan)}
                    sx={{
                      textTransform: 'none',
                      borderColor: 'divider',
                      color: 'text.primary',
                      fontWeight: 600,
                      fontSize: '13px',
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
                    startIcon={<DeleteIcon sx={{ fontSize: 16 }} />}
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
            maxWidth: '900px',
          },
        }}
      >
        <DialogTitle sx={{ p: 0 }}>
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            sx={{
              px: 3,
              py: 2.25,
              background: 'linear-gradient(135deg, #008069 0%, #25d366 100%)',
            }}
          >
            <Box display="flex" alignItems="center" gap={1.5}>
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 2,
                  bgcolor: 'rgba(255,255,255,0.18)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AddIcon sx={{ color: 'white', fontSize: 24 }} />
              </Box>
              <Box>
                <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1.15rem', color: '#fff', lineHeight: 1.2 }}>
                  {editMode ? 'Edit Plan' : 'Add New Plan'}
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)' }}>
                  {editMode ? 'Update plan details and features' : 'Create a new subscription plan'}
                </Typography>
              </Box>
            </Box>
            <IconButton
              onClick={handleClose}
              sx={{
                width: 34,
                height: 34,
                color: '#fff',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.18)' },
              }}
            >
              <CloseIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Box>
        </DialogTitle>

        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 3 }}>
          <ToggleButtonGroup
            value={activeTab}
            exclusive
            onChange={(_, value) => value && setActiveTab(value)}
            sx={{
              '& .MuiToggleButton-root': {
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '13px',
                color: 'text.secondary',
                border: 'none',
                borderBottom: '2px solid transparent',
                borderRadius: 0,
                py: 1.5,
                px: 2,
                '&.Mui-selected': {
                  color: '#008069',
                  borderBottom: '2px solid',
                  borderBottomColor: '#008069',
                  bgcolor: 'transparent',
                  '&:hover': {
                    bgcolor: '#e7f7ee',
                  },
                },
              },
            }}
          >
            <ToggleButton value="basic">Basic Information</ToggleButton>
            <ToggleButton value="features">Features & Permissions</ToggleButton>
          </ToggleButtonGroup>
        </Box>

        <DialogContent sx={{ p: 3, maxHeight: 'calc(100vh - 280px)', overflowY: 'auto' }}>
          {activeTab === 'basic' && (
            <Stack spacing={2}>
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

              <TextField
                label="Short Description"
                placeholder="Describe your plan briefly"
                fullWidth
                required
                size="small"
                multiline
                rows={2}
                value={formData.short_description}
                onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
              />

              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75, fontWeight: 600 }}>
                  Plan type
                </Typography>
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  value={formData.plan_type}
                  onChange={(_, v) => v && setFormData({ ...formData, plan_type: v, ...(v === 'addon' ? { is_trial: false } : {}) })}
                >
                  <ToggleButton value="base" sx={{ textTransform: 'none', px: 2 }}>Base plan</ToggleButton>
                  <ToggleButton value="addon" sx={{ textTransform: 'none', px: 2 }}>Add-on</ToggleButton>
                </ToggleButtonGroup>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                  {formData.plan_type === 'addon'
                    ? 'Bought on top of a base plan. Its features are added to the user\'s plan, limits add up, and it expires on its own date. Needs an active base plan.'
                    : 'The main subscription. Buying a new base plan replaces the user\'s current one.'}
                </Typography>
              </Box>

              {/* Price type: fixed price (online checkout) or enterprise (talk to sales) */}
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75, fontWeight: 600 }}>
                  Price type
                </Typography>
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  value={formData.pricing_mode}
                  onChange={(_, v) => v && setFormData({
                    ...formData,
                    pricing_mode: v,
                    ...(v === 'contact_sales' ? { is_trial: false, price: 0, price_strike: 0 } : {}),
                  })}
                >
                  <ToggleButton value="fixed" sx={{ textTransform: 'none', px: 2 }}>Fixed price</ToggleButton>
                  <ToggleButton value="contact_sales" sx={{ textTransform: 'none', px: 2 }}>Talk to sales (Enterprise)</ToggleButton>
                </ToggleButtonGroup>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                  {formData.pricing_mode === 'contact_sales'
                    ? 'No price is shown and users cannot pay online. They see a "Talk to sales" button. You activate the plan for a user from Manage Users.'
                    : 'Users see the price and can pay online.'}
                </Typography>
                {formData.pricing_mode === 'contact_sales' && (
                  <Stack spacing={1.5} sx={{ mt: 1.5 }}>
                    <TextField
                      label="Sales contact"
                      placeholder="919876543210, sales@yourdomain.com or https://..."
                      fullWidth
                      required
                      size="small"
                      value={formData.sales_contact}
                      onChange={(e) => setFormData({ ...formData, sales_contact: e.target.value })}
                      helperText="A WhatsApp number (with country code), an email address, or a link. The Talk to sales button opens it."
                    />
                    <TextField
                      label="Tagline (green line under the title)"
                      placeholder="Built for enterprise scale"
                      fullWidth
                      size="small"
                      value={formData.tagline}
                      onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                    />
                    <TextField
                      label="Features shown on the card (one per line)"
                      placeholder={'Dedicated 1:1 Onboarding & Setup\nCustom Integrations\nSSO & Audit Logs\nCustom Contracts & Invoicing'}
                      fullWidth
                      multiline
                      minRows={4}
                      size="small"
                      value={formData.custom_features}
                      onChange={(e) => setFormData({ ...formData, custom_features: e.target.value })}
                      helperText="Leave empty to list the permissions ticked in the Features tab instead."
                    />
                    <TextField
                      label="Rates box title (optional)"
                      placeholder="PER MESSAGE RATES"
                      fullWidth
                      size="small"
                      value={formData.rates_title}
                      onChange={(e) => setFormData({ ...formData, rates_title: e.target.value })}
                    />
                    <TextField
                      label="Rates box rows (optional, one per line: Label | Value)"
                      placeholder={'Marketing | Custom\nUtility | Custom\nAuthentication | Custom\nService | Custom'}
                      fullWidth
                      multiline
                      minRows={3}
                      size="small"
                      value={formData.rate_rows}
                      onChange={(e) => setFormData({ ...formData, rate_rows: e.target.value })}
                      helperText="Leave empty to hide the rates box. The short description above is shown as the paragraph on the card."
                    />
                  </Stack>
                )}
              </Box>

              <Box
                sx={{
                  display: formData.pricing_mode === 'contact_sales' ? 'none' : 'block',
                  p: 2,
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <FormControlLabel
                  control={
                    <Switch
                      checked={formData.is_trial}
                      onChange={(e) => setFormData({ ...formData, is_trial: e.target.checked })}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2" fontWeight={600}>
                        Trial Plan
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Enable for free trial plans with limited features
                      </Typography>
                    </Box>
                  }
                />
              </Box>

              {!formData.is_trial && formData.pricing_mode !== 'contact_sales' && (
                <Stack direction="row" spacing={2}>
                  <TextField
                    label="Price"
                    placeholder="2499"
                    fullWidth
                    required
                    size="small"
                    type="number"
                    inputProps={{ min: 0, step: 0.01 }}
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Typography variant="body2" color="text.secondary" fontWeight={700}>
                              ₹
                            </Typography>
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                  <TextField
                    label="Original Price"
                    placeholder="3499"
                    fullWidth
                    size="small"
                    type="number"
                    inputProps={{ min: 0, step: 0.01 }}
                    value={formData.price_strike || ''}
                    onChange={(e) => setFormData({ ...formData, price_strike: parseFloat(e.target.value) || 0 })}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Typography variant="body2" color="text.secondary" fontWeight={700}>
                              ₹
                            </Typography>
                          </InputAdornment>
                        ),
                      },
                    }}
                    helperText="Show strikethrough discount"
                  />
                </Stack>
              )}

              <Stack direction="row" spacing={2}>
                <TextField
                  label="Duration"
                  placeholder="30"
                  fullWidth
                  required
                  size="small"
                  type="number"
                  inputProps={{ min: 1 }}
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
                <TextField
                  label="Contact Limit"
                  placeholder="100"
                  fullWidth
                  required
                  size="small"
                  type="number"
                  inputProps={{ min: 0 }}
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
            </Stack>
          )}

          {activeTab === 'features' && (
            <Stack spacing={2}>
              {Object.entries(FEATURE_GROUPS).map(([groupKey, group]) => (
                <Box key={groupKey}>
                  <Typography
                    variant="subtitle2"
                    fontWeight={700}
                    mb={2}
                    fontSize="12px"
                    color="text.secondary"
                    letterSpacing="0.5px"
                    textTransform="uppercase"
                  >
                    {group.label}
                  </Typography>
                  <Box
                    sx={{
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 2,
                      overflow: 'hidden',
                    }}
                  >
                    {group.items.map((feature, idx) => {
                      if (feature.type === 'number') {
                        const value = formData[feature.key as keyof typeof formData] as number;
                        return (
                          <Box
                            key={feature.key}
                            sx={{
                              p: 2,
                              borderBottom: idx < group.items.length - 1 ? '1px solid' : 'none',
                              borderColor: 'divider',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                            }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                              <Box sx={{ color: 'text.secondary' }}>{feature.icon}</Box>
                              <Typography variant="body2" fontWeight={500}>
                                {feature.label}
                              </Typography>
                            </Box>
                            <TextField
                              size="small"
                              type="number"
                              inputProps={{ min: 0, style: { textAlign: 'right' } }}
                              value={value}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  [feature.key]: parseInt(e.target.value) || 0,
                                })
                              }
                              sx={{ width: 120 }}
                            />
                          </Box>
                        );
                      }

                      const checked = formData[feature.key as keyof typeof formData] as boolean;
                      return (
                        <Box
                          key={feature.key}
                          sx={{
                            p: 2,
                            borderBottom: idx < group.items.length - 1 ? '1px solid' : 'none',
                            borderColor: 'divider',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Box sx={{ color: 'text.secondary' }}>{feature.icon}</Box>
                            <Typography variant="body2" fontWeight={500}>
                              {feature.label}
                            </Typography>
                          </Box>
                          <Switch
                            checked={checked}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                [feature.key]: e.target.checked,
                              })
                            }
                            size="small"
                          />
                        </Box>
                      );
                    })}
                  </Box>
                </Box>
              ))}
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 3, pt: 2, gap: 1 }}>
          <Button
            onClick={handleClose}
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
            variant="contained"
            onClick={handleSubmit}
            disabled={addPlanMutation.isPending || updatePlanMutation.isPending}
            sx={{
              bgcolor: '#008069',
              '&:hover': { bgcolor: '#006e5a' },
              textTransform: 'none',
              fontWeight: 600,
              px: 4,
              boxShadow: 'none',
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
        <DialogTitle sx={{ fontWeight: 600 }}>Delete Plan</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete <strong>{selectedPlan?.title}</strong>? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, gap: 1 }}>
          <Button
            onClick={() => setDeleteDialogOpen(false)}
            variant="outlined"
            sx={{ textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteConfirm}
            disabled={deletePlanMutation.isPending}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            {deletePlanMutation.isPending ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ManagePlans;
