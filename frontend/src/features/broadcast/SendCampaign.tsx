import { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Chip,
  Alert,
  CircularProgress,
  Stack,
  Card,
  CardContent,
  Divider,
  InputAdornment,
  Checkbox,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Search as SearchIcon,
  Refresh as RefreshIcon,
  Send as SendIcon,
  CheckCircle as CheckCircleIcon,
  EmailOutlined as EmailIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useMutation, useQuery } from '@tanstack/react-query';
import { broadcastAPI } from '../../api/broadcast.service';
import PageLoader from '../../components/common/PageLoader';

interface Template {
  id: string;
  name: string;
  status: string;
  category: string;
  language: string;
  components: any[];
}

const SendCampaign = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [searchTemplate, setSearchTemplate] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Template Selection
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);

  // Configure & Send (Step 2)
  const [campaignName, setCampaignName] = useState('');
  const [selectedPhonebooks, setSelectedPhonebooks] = useState<number[]>([]);
  const [variables, setVariables] = useState<{ [key: string]: string }>({});
  const [headerMediaUrl, setHeaderMediaUrl] = useState('');
  const [headerMediaType, setHeaderMediaType] = useState<'image' | 'video' | 'document' | null>(null);

  // Carousel: per-card image URLs (index-aligned to the template's cards)
  const [isCarousel, setIsCarousel] = useState(false);
  const [carouselImageUrls, setCarouselImageUrls] = useState<string[]>([]);

  const steps = ['Select Template', 'Configure & Send'];

  // Fetch templates
  const {
    data: templatesData,
    isLoading: templatesLoading,
    refetch: refetchTemplates,
  } = useQuery({
    queryKey: ['meta-templates'],
    queryFn: broadcastAPI.getMetaTemplates,
  });

  // Fetch phonebooks
  const { data: phonebooksData, isLoading: phonebooksLoading } = useQuery({
    queryKey: ['phonebooks'],
    queryFn: async () => {
      const response = await broadcastAPI.getPhonebooks();
      return response.data;
    },
  });

  // Mock contacts - Replace with actual API call
  const mockContacts: Contact[] = [
    { id: 1, name: 'John Doe', phone: '+1234567890', tags: ['Customer'] },
    { id: 2, name: 'Jane Smith', phone: '+0987654321', tags: ['Lead'] },
    { id: 3, name: 'Bob Johnson', phone: '+1122334455', tags: ['Customer', 'VIP'] },
  ];

  const templates = templatesData?.data?.data || [];
  const filteredTemplates = templates.filter((t: Template) => {
    const matchesSearch = t.name.toLowerCase().includes(searchTemplate.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Distinct colors per template approval status (previously all green).
  const statusChipStyle = (status: string) => {
    const s = String(status || '').toUpperCase();
    if (s === 'APPROVED') return { bg: '#e7f7ee', color: '#087f5b', dot: '#12b76a' };
    if (s === 'PENDING' || s === 'IN_APPEAL' || s === 'PENDING_DELETION')
      return { bg: '#fff4e5', color: '#b54708', dot: '#f79009' };
    if (s === 'REJECTED' || s === 'DISABLED' || s === 'PAUSED')
      return { bg: '#feecec', color: '#c01c28', dot: '#f04438' };
    return { bg: '#eef0f2', color: '#475467', dot: '#98a2b3' };
  };

  // Send campaign mutation
  const sendCampaignMutation = useMutation({
    mutationFn: async (data: any) => {
      // Prepare header_variable if template has header media
      let headerVariable = null;
      if (data.headerMediaUrl && data.headerMediaType) {
        headerVariable = {
          type: data.headerMediaType,
          url: data.headerMediaUrl,
        };
      }

      return broadcastAPI.sendBulkCampaign({
        campaign_name: data.campaignName,
        template_name: data.template,
        template_language: selectedTemplate?.language || 'en_US',
        recipients: data.recipients,
        body_variables: Object.values(data.variables),
        header_variable: headerVariable,
        button_variables: [],
        carousel_cards: data.carouselCards || null,
        schedule_mode: data.scheduleMode,
        scheduled_at: data.scheduledAt,
      });
    },
    onSuccess: (response) => {
      const result = response?.data;
      if (result?.successful > 0) {
        toast.success(`Campaign sent successfully! ${result.successful}/${result.total} messages sent.`);
      } else {
        toast.error('Campaign failed to send any messages.');
      }
      navigate('/user/broadcast');
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to send campaign');
    },
  });

  const handleUseTemplate = async (template: Template) => {
    setSelectedTemplate(template);
    setActiveStep(1);

    const carouselComponent = template.components.find((c: any) => c.type === 'CAROUSEL');

    if (carouselComponent && Array.isArray(carouselComponent.cards)) {
      const count = carouselComponent.cards.length;
      // Seed from the template's own header example handles (works for any template
      // whose card images were public URLs at creation time).
      const seededFromTemplate = carouselComponent.cards.map((card: any) => {
        const header = card?.components?.find((cc: any) => cc.type === 'HEADER');
        const handle = header?.example?.header_handle?.[0];
        return typeof handle === 'string' && /^https?:\/\//i.test(handle) ? handle : '';
      });

      // Ask the backend for own-domain /media URLs. Pass the template's own image
      // URLs as fallback so old templates get re-hosted and return a clean
      // https://<domain>/media/<file>.jpg (instead of a long Meta scontent URL).
      let saved: string[] = [];
      try {
        const response = await broadcastAPI.getCarouselCardMedia(template.name, seededFromTemplate);
        saved = response.data?.cards || [];
      } catch (error) {
        console.log('Could not auto-load carousel card images from DB');
      }

      // Prefer the own-domain URL from our endpoint over the raw scontent handle.
      const merged = Array.from({ length: count }, (_, i) => saved[i] || seededFromTemplate[i] || '');
      setCarouselImageUrls(merged);
      if (merged.some((u) => u)) {
        toast.success('Card images loaded automatically');
      }
      return;
    }

    // Standard: check if template has media header, fetch the URL from database
    const headerComponent = template.components.find((c: any) => c.type === 'HEADER');
    if (headerComponent && headerComponent.format !== 'TEXT') {
      try {
        // Fetch template media URL from server
        const response = await broadcastAPI.getTemplateMedia(template.name);
        if (response.data?.success && response.data?.url) {
          setHeaderMediaUrl(response.data.url);
          toast.success('Template media loaded automatically');
        }
      } catch (error) {
        console.log('Could not auto-load template media, user can enter manually');
      }
    }
  };

  const handleBack = () => {
    setActiveStep(0);
    setSelectedTemplate(null);
  };

  const validateStep = (): boolean => {
    if (!selectedTemplate) {
      toast.error('Please select a template');
      return false;
    }

    if (selectedPhonebooks.length === 0) {
      toast.error('Please select at least one phonebook');
      return false;
    }

    return true;
  };

  const handleSendCampaign = async () => {
    if (!validateStep()) return;

    // Fetch contacts from selected phonebooks
    try {
      const response = await broadcastAPI.getPhonebookContacts();
      const allContacts = response.data?.data || [];
      
      // Filter contacts by selected phonebooks
      const recipients = allContacts
        .filter((contact: any) => selectedPhonebooks.includes(contact.phonebook_id))
        .map((contact: any) => contact.mobile)
        .filter(Boolean);

      if (recipients.length === 0) {
        toast.error('No contacts found in selected phonebooks');
        return;
      }

      const payload = {
        campaignName: campaignName || `Campaign ${new Date().toLocaleDateString()}`,
        template: selectedTemplate?.name,
        recipients,
        variables,
        headerMediaUrl,
        headerMediaType,
        carouselCards: isCarousel ? carouselImageUrls : null,
        scheduleMode: 'now',
        scheduledAt: null,
      };

      sendCampaignMutation.mutate(payload);
    } catch (error) {
      toast.error('Failed to fetch contacts from phonebooks');
    }
  };

  // Extract variables from template and check for header media
  useEffect(() => {
    if (selectedTemplate) {
      // Carousel detection — cards live inside the CAROUSEL component
      const carouselComponent = selectedTemplate.components.find((c: any) => c.type === 'CAROUSEL');
      if (carouselComponent && Array.isArray(carouselComponent.cards)) {
        setIsCarousel(true);
        const count = carouselComponent.cards.length;
        // Seed each card URL from the template's own header example handle
        // (Meta returns example.header_handle[0], which is the URL used at creation).
        const seededFromTemplate = carouselComponent.cards.map((card: any) => {
          const header = card?.components?.find((cc: any) => cc.type === 'HEADER');
          const handle = header?.example?.header_handle?.[0];
          return typeof handle === 'string' && /^https?:\/\//i.test(handle) ? handle : '';
        });
        setCarouselImageUrls((prev) =>
          Array.from({ length: count }, (_, i) => prev[i] || seededFromTemplate[i] || '')
        );
        // No top-level media header for carousels
        setHeaderMediaType(null);
        setHeaderMediaUrl('');
      } else {
        setIsCarousel(false);
        setCarouselImageUrls([]);

        // Check for a top-level media header (standard templates)
        const headerComponent = selectedTemplate.components.find((c: any) => c.type === 'HEADER');
        if (headerComponent && headerComponent.format !== 'TEXT') {
          const format = headerComponent.format.toLowerCase();
          setHeaderMediaType(format as 'image' | 'video' | 'document');
          setHeaderMediaUrl(''); // User needs to provide URL
        } else {
          setHeaderMediaType(null);
          setHeaderMediaUrl('');
        }
      }

      // Extract body variables
      const bodyComponent = selectedTemplate.components.find((c: any) => c.type === 'BODY');
      if (bodyComponent?.text) {
        const matches = bodyComponent.text.match(/\{\{\d+\}\}/g) || [];
        const vars: { [key: string]: string } = {};
        matches.forEach((match: string) => {
          vars[match] = '';
        });
        setVariables(vars);
      }
    }
  }, [selectedTemplate]);

  const renderSelectTemplate = () => (
    <Box>
      <Stack direction="row" spacing={1.5} sx={{ mb: 2 }}>
        <TextField
          size="small"
          placeholder="Search templates..."
          value={searchTemplate}
          onChange={(e) => setSearchTemplate(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 18, color: 'text.disabled' }} />
              </InputAdornment>
            ),
          }}
          sx={{ 
            flex: 1, 
            '& .MuiInputBase-root': { 
              fontSize: '13px',
              height: '36px'
            } 
          }}
        />
        <FormControl size="small" sx={{ minWidth: 130 }}>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            sx={{ fontSize: '13px', height: '36px' }}
          >
            <MenuItem value="APPROVED" sx={{ fontSize: '13px' }}>Approved</MenuItem>
            <MenuItem value="all" sx={{ fontSize: '13px' }}>All Status</MenuItem>
            <MenuItem value="PENDING" sx={{ fontSize: '13px' }}>Pending</MenuItem>
            <MenuItem value="REJECTED" sx={{ fontSize: '13px' }}>Rejected</MenuItem>
          </Select>
        </FormControl>
        <Button
          variant="outlined"
          size="small"
          onClick={() => refetchTemplates()}
          startIcon={<RefreshIcon sx={{ fontSize: 16 }} />}
          sx={{ 
            textTransform: 'none', 
            fontSize: '12px',
            height: '36px',
            borderColor: 'divider',
            color: 'text.secondary',
            '&:hover': {
              borderColor: 'text.secondary',
              bgcolor: 'action.hover'
            }
          }}
        >
          Refresh
        </Button>
      </Stack>

      {templatesLoading ? (
        <PageLoader inline subtitle="Loading templates…" />
      ) : filteredTemplates.length === 0 ? (
        <Alert severity="info" sx={{ fontSize: '12px' }}>
          {statusFilter === 'all'
            ? 'No templates found. Create a template first, then send a campaign once it is approved.'
            : `No ${statusFilter.toLowerCase()} templates found. Try "All Status" to see templates in other states.`}
        </Alert>
      ) : (
        <Stack spacing={1.5}>
          {filteredTemplates.map((template: Template) => {
            const bodyComponent = template.components.find((c: any) => c.type === 'BODY');
            const hasHeader = template.components.find((c: any) => c.type === 'HEADER');
            
            return (
              <Card
                key={template.id}
                elevation={0}
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  transition: 'all 0.18s ease',
                  '&:hover': {
                    borderColor: '#008069',
                    boxShadow: '0 4px 14px rgba(0,128,105,0.10)',
                  },
                }}
              >
                <CardContent sx={{ p: 2.25, '&:last-child': { pb: 2.25 } }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1.5 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="h6" sx={{ fontSize: '15px', fontWeight: 700, mb: 0.75, color: 'text.primary' }}>
                        {template.name}
                      </Typography>
                      <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                        <Chip
                          label={template.category}
                          size="small"
                          sx={{ fontSize: '10px', height: 20, bgcolor: '#eef2ff', color: '#3538cd', fontWeight: 600, border: 'none' }}
                        />
                        <Chip
                          label={template.language}
                          size="small"
                          variant="outlined"
                          sx={{ fontSize: '10px', height: 20, borderColor: 'divider', color: 'text.secondary' }}
                        />
                        {hasHeader && (
                          <Chip
                            icon={<EmailIcon sx={{ fontSize: 12 }} />}
                            label="Header"
                            size="small"
                            variant="outlined"
                            sx={{ fontSize: '10px', height: 20, borderColor: 'divider', color: 'text.secondary', '& .MuiChip-icon': { ml: 0.5 } }}
                          />
                        )}
                      </Stack>
                    </Box>
                    {(() => {
                      const s = statusChipStyle(template.status);
                      return (
                        <Chip
                          label={String(template.status || '').toUpperCase()}
                          size="small"
                          icon={<Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: s.dot, ml: '8px !important' }} />}
                          sx={{
                            fontSize: '10px',
                            height: 22,
                            bgcolor: s.bg,
                            color: s.color,
                            fontWeight: 700,
                            letterSpacing: 0.3,
                            flexShrink: 0,
                            '& .MuiChip-label': { pl: 0.75 },
                          }}
                        />
                      );
                    })()}
                  </Stack>

                  {bodyComponent && (
                    <Typography
                      variant="body2"
                      sx={{ fontSize: '12.5px', color: 'text.secondary', mb: 2, lineHeight: 1.55 }}
                    >
                      {bodyComponent.text.length > 150
                        ? `${bodyComponent.text.substring(0, 150)}...`
                        : bodyComponent.text}
                    </Typography>
                  )}

                  <Button
                    fullWidth
                    variant="contained"
                    disableElevation
                    onClick={() => handleUseTemplate(template)}
                    sx={{
                      textTransform: 'none',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      py: 1.1,
                      borderRadius: '10px',
                      bgcolor: '#008069',
                      '&:hover': { bgcolor: '#006854' },
                    }}
                  >
                    Use Template
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}
    </Box>
  );

  const renderConfigureAndSend = () => {
    const bodyComponent = selectedTemplate?.components.find((c: any) => c.type === 'BODY');
    const phonebooks = phonebooksData?.data || [];
    
    return (
      <Box>
        <Stack spacing={2.5}>
          <Box>
            <Typography variant="subtitle2" sx={{ fontSize: '13px', fontWeight: 600, mb: 1 }}>
              Select Phonebooks
            </Typography>
            {phonebooksLoading ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <CircularProgress size={24} />
              </Box>
            ) : phonebooks.length === 0 ? (
              <Alert severity="warning" sx={{ fontSize: '12px' }}>
                No phonebooks found. Please create phonebooks and add contacts first.
              </Alert>
            ) : (
              <FormControl fullWidth size="small">
                <Select
                  multiple
                  value={selectedPhonebooks}
                  onChange={(e) => setSelectedPhonebooks(e.target.value as number[])}
                  renderValue={(selected) => {
                    const selectedNames = phonebooks
                      .filter((pb: any) => selected.includes(pb.id))
                      .map((pb: any) => `${pb.name} (${pb.contactCount || 0})`)
                      .join(', ');
                    return selectedNames || 'Select phonebooks...';
                  }}
                  sx={{ '& .MuiSelect-select': { fontSize: '13px' } }}
                >
                  {phonebooks.map((phonebook: any) => (
                    <MenuItem key={phonebook.id} value={phonebook.id} sx={{ fontSize: '13px' }}>
                      <Checkbox 
                        checked={selectedPhonebooks.includes(phonebook.id)}
                        size="small"
                      />
                      <Typography sx={{ fontSize: '13px' }}>
                        {phonebook.name} ({phonebook.contactCount || 0} contacts)
                      </Typography>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
            {selectedPhonebooks.length > 0 && (
              <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', mt: 0.5, display: 'block' }}>
                Total contacts: {phonebooks
                  .filter((pb: any) => selectedPhonebooks.includes(pb.id))
                  .reduce((sum: number, pb: any) => sum + (pb.contactCount || 0), 0)}
              </Typography>
            )}
          </Box>

          {isCarousel && carouselImageUrls.length > 0 && (
            <Box>
              <Typography variant="subtitle2" sx={{ fontSize: '13px', fontWeight: 600, mb: 1 }}>
                Carousel Card Images
              </Typography>
              <Alert severity="info" sx={{ fontSize: '11px', mb: 1.5, py: 0.5 }}>
                WhatsApp needs a publicly reachable image URL for each card at send time.
                These are pre-filled from the images you uploaded; edit if needed.
              </Alert>
              <Stack spacing={1.5}>
                {carouselImageUrls.map((imgUrl, i) => (
                  <Box key={i}>
                    <TextField
                      fullWidth
                      size="small"
                      label={`Card ${i + 1} image URL`}
                      placeholder="https://your-domain.com/media/image.jpg"
                      value={imgUrl}
                      onChange={(e) => {
                        const next = [...carouselImageUrls];
                        next[i] = e.target.value;
                        setCarouselImageUrls(next);
                      }}
                      sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }}
                    />
                    {imgUrl && /^https?:\/\//i.test(imgUrl) && (
                      <Box
                        component="img"
                        src={imgUrl}
                        alt={`Card ${i + 1} preview`}
                        sx={{ mt: 1, maxHeight: 90, maxWidth: '100%', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}
                        onError={(e: any) => { e.currentTarget.style.display = 'none'; }}
                      />
                    )}
                  </Box>
                ))}
              </Stack>
            </Box>
          )}

          {headerMediaType && (
            <Box>
              <Typography variant="subtitle2" sx={{ fontSize: '13px', fontWeight: 600, mb: 1 }}>
                Header {headerMediaType.charAt(0).toUpperCase() + headerMediaType.slice(1)} URL *
              </Typography>
              <TextField
                fullWidth
                size="small"
                placeholder={`Enter ${headerMediaType} URL (e.g., https://your-domain.com/media/image.png)`}
                value={headerMediaUrl}
                onChange={(e) => setHeaderMediaUrl(e.target.value)}
                sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }}
              />
              <Alert severity="info" sx={{ fontSize: '11px', mt: 1, py: 0.5 }}>
                This template requires a {headerMediaType} URL. Provide the publicly accessible URL of your {headerMediaType}.
              </Alert>
            </Box>
          )}

          {Object.keys(variables).length > 0 && (
            <Box>
              <Typography variant="subtitle2" sx={{ fontSize: '13px', fontWeight: 600, mb: 1 }}>
                Template Variables
              </Typography>
              <Stack spacing={1.5}>
                {Object.keys(variables).map((varKey) => (
                  <TextField
                    key={varKey}
                    size="small"
                    label={`Variable ${varKey}`}
                    placeholder={`Value for ${varKey}`}
                    value={variables[varKey]}
                    onChange={(e) => setVariables({ ...variables, [varKey]: e.target.value })}
                    sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }}
                  />
                ))}
              </Stack>
            </Box>
          )}

          {bodyComponent && (
            <Box>
              <Typography variant="subtitle2" sx={{ fontSize: '13px', fontWeight: 600, mb: 1 }}>
                Message Preview
              </Typography>
              <Paper 
                variant="outlined" 
                sx={{ 
                  p: 2, 
                  bgcolor: 'action.hover',
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider'
                }}
              >
                <Typography 
                  variant="body2" 
                  sx={{ 
                    fontSize: '13px',
                    lineHeight: 1.6,
                    color: 'text.primary',
                    whiteSpace: 'pre-wrap'
                  }}
                >
                  {bodyComponent.text}
                </Typography>
              </Paper>
            </Box>
          )}
        </Stack>
      </Box>
    );
  };



  const renderStepContent = () => {
    if (activeStep === 0) {
      return renderSelectTemplate();
    } else {
      return renderConfigureAndSend();
    }
  };

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
      {/* Header */}
      <Box sx={{ bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <Box sx={{ maxWidth: 1000, margin: '0 auto', px: { xs: 1.5, sm: 3 }, py: 1.75 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <IconButton
              onClick={() => navigate('/user/broadcast')}
              size="small"
              sx={{ bgcolor: 'action.hover', '&:hover': { bgcolor: 'action.selected' } }}
            >
              <ArrowBackIcon sx={{ fontSize: 20 }} />
            </IconButton>
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #25d366 0%, #008069 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <SendIcon sx={{ fontSize: 19, color: 'white' }} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700, fontSize: '18px', lineHeight: 1.3, color: 'text.primary' }}>
                Send Campaign
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px' }}>
                Send bulk messages on WhatsApp using Meta API
              </Typography>
            </Box>
          </Stack>
        </Box>
      </Box>

      {/* Main Content */}
      <Box sx={{ maxWidth: 1000, margin: '0 auto', px: { xs: 1.5, sm: 3 }, py: 3 }}>
        {/* Step Indicator */}
        <Box sx={{ mb: 3 }}>
          <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
            {/* Step 1 */}
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  bgcolor: activeStep >= 0 ? '#008069' : 'action.disabledBackground',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              >
                1
              </Box>
              <Typography
                variant="body2"
                sx={{
                  fontSize: '13px',
                  fontWeight: activeStep === 0 ? 700 : 500,
                  color: activeStep === 0 ? '#008069' : 'text.secondary',
                }}
              >
                Select Template
              </Typography>
            </Stack>

            {/* Divider */}
            <Box sx={{ flex: 1, height: '2px', bgcolor: activeStep >= 1 ? '#008069' : 'action.disabledBackground' }} />

            {/* Step 2 */}
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  bgcolor: activeStep >= 1 ? '#008069' : 'action.disabledBackground',
                  color: activeStep >= 1 ? 'white' : 'text.disabled',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              >
                2
              </Box>
              <Typography
                variant="body2"
                sx={{
                  fontSize: '13px',
                  fontWeight: activeStep === 1 ? 700 : 500,
                  color: activeStep === 1 ? '#008069' : 'text.secondary',
                }}
              >
                Configure & Send
              </Typography>
            </Stack>
          </Stack>
        </Box>

        {/* Content Area */}
        <Paper 
          elevation={0} 
          sx={{ 
            borderRadius: 2, 
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
            minHeight: 450
          }}
        >
          <Box sx={{ p: 3 }}>
            {renderStepContent()}
          </Box>

          {/* Footer - Only show on step 2 */}
          {activeStep === 1 && (
            <Box sx={{ p: 3, bgcolor: 'action.hover', borderTop: '1px solid', borderColor: 'divider' }}>
              <Stack direction="row" spacing={2} sx={{ justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={handleBack}
                  disabled={sendCampaignMutation.isPending}
                  sx={{ 
                    textTransform: 'none', 
                    px: 3, 
                    fontSize: '13px',
                    borderColor: 'divider',
                    color: 'text.secondary',
                    '&:hover': {
                      borderColor: 'text.secondary',
                      bgcolor: 'action.hover'
                    }
                  }}
                >
                  Back
                </Button>
                <Button
                  variant="contained"
                  onClick={handleSendCampaign}
                  disabled={sendCampaignMutation.isPending}
                  startIcon={
                    sendCampaignMutation.isPending ? (
                      <CircularProgress size={16} color="inherit" />
                    ) : (
                      <SendIcon sx={{ fontSize: 18 }} />
                    )
                  }
                  disableElevation
                  sx={{ 
                    textTransform: 'none', 
                    px: 4, 
                    fontSize: '13px',
                    borderRadius: '10px',
                    bgcolor: '#008069',
                    fontWeight: 600,
                    '&:hover': {
                      bgcolor: '#006854'
                    }
                  }}
                >
                  {sendCampaignMutation.isPending ? 'Sending...' : 'Send Campaign'}
                </Button>
              </Stack>
            </Box>
          )}
        </Paper>
      </Box>
    </Box>
  );
};

export default SendCampaign;
