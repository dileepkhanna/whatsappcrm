import { useState, useEffect, useRef } from 'react';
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
  Divider,
  Alert,
  CircularProgress,
  Stack,
  Chip,
  LinearProgress,
  Tab,
  Tabs,
  Menu,
  useTheme,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckCircleIcon,
  VisibilityOff as VisibilityOffIcon,
  ViewCarousel as ViewCarouselIcon,
  ShoppingBag as ShoppingBagIcon,
  Article as ArticleIcon,
  DragIndicator as DragIndicatorIcon,
  CloudUpload as CloudUploadIcon,
  Close as CloseIcon,
  Image as ImageIcon,
  Assignment as AssignmentIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
} from '@mui/icons-material';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { broadcastAPI } from '../../api/broadcast.service';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'en_US', label: 'English (US)' },
  { code: 'en_GB', label: 'English (UK)' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'pt_BR', label: 'Portuguese (Brazil)' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ar', label: 'Arabic' },
];

// Meta template type options per category
const TEMPLATE_TYPE_OPTIONS = [
  {
    value: 'STANDARD',
    label: 'Default',
    description: 'Send messages with media and customized buttons to engage your customers.',
    categories: ['MARKETING', 'UTILITY'],
  },
  {
    value: 'CATALOG',
    label: 'Catalog',
    description: 'Send messages that drive sales by connecting your product catalog.',
    categories: ['MARKETING'],
  },
  {
    value: 'FLOWS',
    label: 'Flows',
    description: 'Send a form to capture customer interests, appointment requests or run surveys.',
    categories: ['MARKETING', 'UTILITY'],
  },
  {
    value: 'CAROUSEL',
    label: 'Carousel',
    description: 'Send scrollable image cards with buttons to showcase products or stories.',
    categories: ['MARKETING'],
  },
];

const HEADER_FORMATS = ['TEXT', 'IMAGE', 'VIDEO', 'DOCUMENT'] as const;

interface ButtonComponent {
  type: 'QUICK_REPLY' | 'PHONE_NUMBER' | 'URL' | 'FLOW';
  text: string;
  phone_number?: string;
  url?: string;
  flow_id?: string;
  flow_action?: string;
  navigate_screen?: string;
  example?: string[];
}

interface CarouselCard {
  id: string;
  imageUrl: string;
  bodyText: string;
  buttons: ButtonComponent[];
  uploadedFile?: File;
  uploadProgress?: number;
  uploadedHash?: string;
}

interface UploadState {
  uploading: boolean;
  progress: number;
  error: string | null;
}

const STEPS = ['Set up template', 'Edit template', 'Submit for review'];

const CreateMetaTemplate = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [activeStep, setActiveStep] = useState(0);
  const [showPreview, setShowPreview] = useState(true);

  // File upload refs
  const headerFileInputRef = useRef<HTMLInputElement>(null);
  const carouselFileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  // ── Step 1: Set up ──
  const [category, setCategory] = useState<'MARKETING' | 'UTILITY' | 'AUTHENTICATION'>('MARKETING');
  const [templateType, setTemplateType] = useState('STANDARD');
  const [templateName, setTemplateName] = useState('');
  const [language, setLanguage] = useState('en_US');

  // ── Step 2: Edit — Header ──
  const [hasHeader, setHasHeader] = useState(false);
  const [headerFormat, setHeaderFormat] = useState<'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT'>('IMAGE');
  const [headerText, setHeaderText] = useState('');
  const [headerMediaUrl, setHeaderMediaUrl] = useState('');
  const [headerMediaHash, setHeaderMediaHash] = useState('');
  const [headerVariables, setHeaderVariables] = useState<string[]>([]);
  const [headerInputMode, setHeaderInputMode] = useState<'upload' | 'url'>('upload');
  const [headerUploadState, setHeaderUploadState] = useState<UploadState>({ uploading: false, progress: 0, error: null });
  const [headerUploadedFile, setHeaderUploadedFile] = useState<File | null>(null);

  // ── Step 2: Edit — Body ──
  const [bodyText, setBodyText] = useState('');
  const [bodyVariables, setBodyVariables] = useState<string[]>([]);

  // ── Step 2: Edit — Footer ──
  const [hasFooter, setHasFooter] = useState(false);
  const [footerText, setFooterText] = useState('');

  // ── Step 2: Edit — Buttons ──
  const [buttons, setButtons] = useState<ButtonComponent[]>([]);
  const [addButtonAnchor, setAddButtonAnchor] = useState<null | HTMLElement>(null);

  // ── CAROUSEL fields ──
  const [carouselCards, setCarouselCards] = useState<CarouselCard[]>([
    { id: '1', imageUrl: '', bodyText: '', buttons: [] },
    { id: '2', imageUrl: '', bodyText: '', buttons: [] },
  ]);

  // ── CATALOG fields ──
  const [catalogThumbnailId, setCatalogThumbnailId] = useState('');

  // ── FLOWS fields ──
  const [flowsBodyText, setFlowsBodyText] = useState('');
  const [flowsButtonText, setFlowsButtonText] = useState('View Flow');
  const [selectedFlowId, setSelectedFlowId] = useState('');
  const [selectedFlowName, setSelectedFlowName] = useState('');
  const [showFlowPicker, setShowFlowPicker] = useState(false);
  const [openButtonFlowPicker, setOpenButtonFlowPicker] = useState<number | null>(null);

  // ── WA Forms query ──
  const { data: waFormsData, isLoading: waFormsLoading, refetch: refetchWaForms } = useQuery({
    queryKey: ['wa-forms'],
    queryFn: async () => { const res = await broadcastAPI.getWaForms(); return res.data; },
    enabled: templateType === 'FLOWS' || templateType === 'STANDARD',
  });
  const waForms: Array<{ id: number; name: string; flow_id: string; flow_status: string }> = waFormsData?.data || [];

  // Variable extraction
  useEffect(() => {
    const matches = bodyText.match(/\{\{\d+\}\}/g) || [];
    setBodyVariables(Array.from(new Set(matches)));
  }, [bodyText]);

  useEffect(() => {
    if (hasHeader && headerFormat === 'TEXT') {
      const matches = headerText.match(/\{\{\d+\}\}/g) || [];
      setHeaderVariables(Array.from(new Set(matches)));
    }
  }, [headerText, hasHeader, headerFormat]);

  // Reset on type/category change
  useEffect(() => {
    setActiveStep(0);
    setHasHeader(false);
    setBodyText('');
    setButtons([]);
    setFlowsBodyText('');
    setFlowsButtonText('View Flow');
    setSelectedFlowId('');
    setSelectedFlowName('');
  }, [templateType, category]);

  // Ensure templateType is valid for selected category
  useEffect(() => {
    const available = TEMPLATE_TYPE_OPTIONS.filter(t => t.categories.includes(category));
    if (!available.find(t => t.value === templateType)) {
      setTemplateType(available[0]?.value || 'STANDARD');
    }
  }, [category]);

  // ── Mutations ──
  const createTemplateMutation = useMutation({
    mutationFn: (payload: any) => {
      if (templateType === 'CAROUSEL') {
        return broadcastAPI.createCarouselTemplate({
          templateName: payload.name,
          language: payload.language,
          category: payload.category,
          cards: carouselCards.map((card) => {
            const vars = (card.bodyText.match(/\{\{\d+\}\}/g) || []);
            return {
              imageUrl: card.uploadedHash || card.imageUrl,
              bodyText: card.bodyText,
              exampleValues: vars.length > 0 ? vars.map((v) => `Example for ${v}`) : undefined,
              buttons: card.buttons.map((btn) => ({
                type: btn.type, text: btn.text,
                ...(btn.type === 'PHONE_NUMBER' && btn.phone_number ? { phone_number: btn.phone_number } : {}),
                ...(btn.type === 'URL' ? { url: btn.url || '' } : {}),
              })),
            };
          }),
        });
      } else if (templateType === 'CATALOG') {
        return broadcastAPI.createCatalogTemplate({
          templateName: payload.name, bodyText, language: payload.language, category: payload.category,
        });
      } else {
        return broadcastAPI.createMetaTemplate(payload);
      }
    },
    onSuccess: (response) => {
      if (response.data?.success) {
        toast.success(response.data.msg || 'Template submitted for review');
        navigate('/user/broadcast/send-campaign');
      } else {
        toast.error(response.data?.msg || response.data?.error?.error_user_msg || response.data?.error?.message || 'Failed to create template');
      }
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.msg || error?.message || 'Failed to create template');
    },
  });

  // ── Navigation ──
  const handleNext = () => {
    if (!validateStep()) return;
    if (activeStep === STEPS.length - 1) handleSubmit();
    else setActiveStep((prev) => prev + 1);
  };
  const handleBack = () => setActiveStep((prev) => prev - 1);

  const validateStep = (): boolean => {
    if (activeStep === 0) {
      if (!templateName.trim()) { toast.error('Template name is required'); return false; }
      if (!/^[a-z0-9_]+$/.test(templateName)) { toast.error('Only lowercase letters, numbers and underscores'); return false; }
      return true;
    }
    if (activeStep === 1) {
      if (templateType === 'FLOWS') {
        if (!flowsBodyText.trim()) { toast.error('Body text is required'); return false; }
        if (!flowsButtonText.trim()) { toast.error('Button text is required'); return false; }
        if (!selectedFlowId) { toast.error('Please select a WhatsApp Flow'); return false; }
        return true;
      }
      if (templateType === 'CAROUSEL') {
        if (carouselCards.length < 2) { toast.error('Minimum 2 cards required'); return false; }
        for (let i = 0; i < carouselCards.length; i++) {
          if (!carouselCards[i].imageUrl.trim()) { toast.error(`Card ${i + 1}: Image is required`); return false; }
          if (!carouselCards[i].bodyText.trim()) { toast.error(`Card ${i + 1}: Body text is required`); return false; }
        }
        return true;
      }
      if (!bodyText.trim()) { toast.error('Body text is required'); return false; }
      for (let i = 0; i < buttons.length; i++) {
        if (!buttons[i].text.trim()) { toast.error(`Button ${i + 1}: Text is required`); return false; }
        if (buttons[i].type === 'PHONE_NUMBER' && !buttons[i].phone_number?.trim()) { toast.error(`Button ${i + 1}: Phone number is required`); return false; }
        if (buttons[i].type === 'URL' && !buttons[i].url?.trim()) { toast.error(`Button ${i + 1}: URL is required`); return false; }
        if (buttons[i].type === 'FLOW' && !buttons[i].flow_id?.trim()) { toast.error(`Button ${i + 1}: Please select a Flow`); return false; }
      }
      return true;
    }
    return true;
  };

  const handleSubmit = async () => {
    const components: any[] = [];

    if (templateType === 'STANDARD') {
      if (hasHeader) {
        const hc: any = { type: 'HEADER', format: headerFormat };
        if (headerFormat === 'TEXT') {
          hc.text = headerText;
          if (headerVariables.length > 0) hc.example = { header_text: headerVariables.map((v) => `Example for ${v}`) };
        } else {
          hc.example = { header_handle: [headerMediaHash] };
        }
        components.push(hc);
      }
      const bc: any = { type: 'BODY', text: bodyText };
      if (bodyVariables.length > 0) bc.example = { body_text: [bodyVariables.map((v) => `Example for ${v}`)] };
      components.push(bc);
      if (hasFooter && footerText.trim()) components.push({ type: 'FOOTER', text: footerText });
      if (buttons.length > 0) {
        components.push({
          type: 'BUTTONS',
          buttons: buttons.map((btn) => {
            const b: any = { type: btn.type, text: btn.text };
            if (btn.type === 'PHONE_NUMBER' && btn.phone_number) b.phone_number = btn.phone_number;
            if (btn.type === 'URL') { b.url = btn.url || ''; if (btn.example?.length) b.example = btn.example; }
            if (btn.type === 'FLOW') {
              b.flow_id = btn.flow_id || '';
              b.flow_action = btn.flow_action || 'navigate';
              b.navigate_screen = btn.navigate_screen || 'FIRST_ENTRY_SCREEN';
            }
            return b;
          }),
        });
      }
    } else if (templateType === 'FLOWS') {
      components.push({ type: 'BODY', text: flowsBodyText });
      components.push({
        type: 'BUTTONS',
        buttons: [{ type: 'FLOW', text: flowsButtonText, flow_id: selectedFlowId, flow_action: 'navigate', navigate_screen: 'FORM_SCREEN' }],
      });
    } else if (templateType === 'CATALOG') {
      const bc: any = { type: 'BODY', text: bodyText };
      if (bodyVariables.length > 0) bc.example = { body_text: [bodyVariables.map((v) => `Example for ${v}`)] };
      components.push(bc);
      components.push({ type: 'BUTTONS', buttons: [{ type: 'CATALOG', text: 'View Catalog' }] });
    }

    createTemplateMutation.mutate({ name: templateName, language, category, components } as any);
  };

  // ── Button helpers ──
  const addButton = (type: ButtonComponent['type']) => {
    if (buttons.length >= 3) { toast.error('Maximum 3 buttons'); return; }
    setButtons([...buttons, { type, text: '' }]);
    setAddButtonAnchor(null);
  };
  const removeButton = (i: number) => setButtons(buttons.filter((_, idx) => idx !== i));
  const updateButton = (i: number, updates: Partial<ButtonComponent>) => {
    const upd = [...buttons];
    upd[i] = { ...upd[i], ...updates };
    setButtons(upd);
  };

  // ── Carousel helpers ──
  const addCarouselCard = () => {
    if (carouselCards.length >= 10) { toast.error('Maximum 10 cards'); return; }
    setCarouselCards([...carouselCards, { id: Date.now().toString(), imageUrl: '', bodyText: '', buttons: [] }]);
  };
  const removeCarouselCard = (i: number) => {
    if (carouselCards.length <= 2) { toast.error('Minimum 2 cards required'); return; }
    setCarouselCards(carouselCards.filter((_, idx) => idx !== i));
  };
  const updateCarouselCard = (i: number, updates: Partial<CarouselCard>) => {
    const upd = [...carouselCards];
    upd[i] = { ...upd[i], ...updates };
    setCarouselCards(upd);
  };
  const addCardButton = (ci: number) => {
    if (carouselCards[ci].buttons.length >= 2) { toast.error('Max 2 buttons per card'); return; }
    const upd = [...carouselCards];
    upd[ci].buttons.push({ type: 'QUICK_REPLY', text: '' });
    setCarouselCards(upd);
  };
  const removeCardButton = (ci: number, bi: number) => {
    const upd = [...carouselCards];
    upd[ci].buttons = upd[ci].buttons.filter((_, i) => i !== bi);
    setCarouselCards(upd);
  };
  const updateCardButton = (ci: number, bi: number, updates: Partial<ButtonComponent>) => {
    const upd = [...carouselCards];
    upd[ci].buttons[bi] = { ...upd[ci].buttons[bi], ...updates };
    setCarouselCards(upd);
  };

  // ── File uploads ──
  const handleHeaderFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!templateName.trim()) { toast.error('Enter template name first'); return; }
    const validTypes: Record<string, string[]> = {
      IMAGE: ['image/jpeg', 'image/png', 'image/webp'],
      VIDEO: ['video/mp4', 'video/3gpp'],
      DOCUMENT: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    };
    if (!validTypes[headerFormat]?.includes(file.type)) { toast.error(`Invalid file type for ${headerFormat}`); return; }
    const maxSize = headerFormat === 'VIDEO' ? 100 * 1024 * 1024 : 16 * 1024 * 1024;
    if (file.size > maxSize) { toast.error(`File exceeds size limit`); return; }
    setHeaderUploadState({ uploading: true, progress: 0, error: null });
    setHeaderUploadedFile(file);
    try {
      const res = await broadcastAPI.uploadMetaMedia(file, templateName);
      if (res.data?.success) {
        setHeaderMediaUrl(res.data.url);
        setHeaderMediaHash(res.data.hash);
        setHeaderUploadState({ uploading: false, progress: 100, error: null });
        toast.success('File uploaded successfully');
      } else throw new Error(res.data?.msg || 'Upload failed');
    } catch (err: any) {
      const msg = err?.response?.data?.msg || err.message || 'Upload failed';
      setHeaderUploadState({ uploading: false, progress: 0, error: msg });
      setHeaderUploadedFile(null);
      toast.error(msg);
    }
  };
  const handleRemoveHeaderUpload = () => {
    setHeaderUploadedFile(null);
    setHeaderMediaUrl('');
    setHeaderMediaHash('');
    setHeaderUploadState({ uploading: false, progress: 0, error: null });
    if (headerFileInputRef.current) headerFileInputRef.current.value = '';
  };
  const handleCarouselImageUpload = async (ci: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!templateName.trim()) { toast.error('Enter template name first'); return; }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast.error('Use JPEG, PNG or WebP'); return; }
    if (file.size > 16 * 1024 * 1024) { toast.error('Image exceeds 16MB limit'); return; }
    const upd = [...carouselCards]; upd[ci].uploadProgress = 0; upd[ci].uploadedFile = file; setCarouselCards(upd);
    try {
      const res = await broadcastAPI.uploadMetaMedia(file, `${templateName}_card_${ci + 1}`);
      if (res.data?.success) {
        const u = [...carouselCards];
        u[ci].imageUrl = res.data.url; u[ci].uploadedHash = res.data.hash; u[ci].uploadProgress = 100;
        setCarouselCards(u);
        toast.success(`Card ${ci + 1} uploaded`);
      } else throw new Error(res.data?.msg || 'Upload failed');
    } catch (err: any) {
      const u = [...carouselCards]; u[ci].uploadedFile = undefined; u[ci].uploadProgress = undefined; setCarouselCards(u);
      toast.error(err?.response?.data?.msg || err.message || 'Upload failed');
    }
  };
  const handleRemoveCarouselImage = (ci: number) => {
    const upd = [...carouselCards];
    upd[ci].imageUrl = ''; upd[ci].uploadedFile = undefined; upd[ci].uploadedHash = undefined; upd[ci].uploadProgress = undefined;
    setCarouselCards(upd);
    if (carouselFileInputRefs.current[ci]) carouselFileInputRefs.current[ci]!.value = '';
  };

  // ─────────────────────────────────────────
  // RENDER: Step 1 — Set up template
  // ─────────────────────────────────────────
  const renderSetup = () => {
    const availableTypes = TEMPLATE_TYPE_OPTIONS.filter(t => t.categories.includes(category));

    return (
      <Box>
        <Typography sx={{ fontSize: '16px', fontWeight: 600, mb: 0.5, color: 'text.primary' }}>Set up your template</Typography>
        <Typography sx={{ fontSize: '13px', color: 'text.secondary', mb: 2.5 }}>
          Choose the category that best describes your message template. Then select the type of message you want to send.
        </Typography>

        {/* Category tabs */}
        <Tabs
          value={category}
          onChange={(_, v) => setCategory(v)}
          sx={{
            mb: 2.5,
            borderBottom: '1px solid', borderColor: 'divider',
            '& .MuiTab-root': { textTransform: 'none', fontSize: '14px', fontWeight: 500, minHeight: 44 },
            '& .Mui-selected': { fontWeight: 600 },
            '& .MuiTabs-indicator': { bgcolor: '#1877f2' },
          }}
        >
          <Tab value="MARKETING" label="📣 Marketing" />
          <Tab value="UTILITY" label="🔔 Utility" />
          <Tab value="AUTHENTICATION" label="🔐 Authentication" />
        </Tabs>

        {/* Template type radio list */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 3 }}>
          {availableTypes.map((t) => {
            const selected = templateType === t.value;
            return (
              <Paper
                key={t.value}
                onClick={() => setTemplateType(t.value)}
                variant="outlined"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  px: 2,
                  py: 1.5,
                  cursor: 'pointer',
                  borderRadius: 1.5,
                  border: selected ? '2px solid #1877f2' : '1.5px solid',
                  borderColor: selected ? '#1877f2' : 'divider',
                  bgcolor: selected ? (isDark ? 'rgba(24,119,242,0.16)' : '#f0f5ff') : 'background.paper',
                  transition: 'all 0.15s',
                  '&:hover': { borderColor: '#1877f2', bgcolor: selected ? (isDark ? 'rgba(24,119,242,0.22)' : '#e8f0ff') : 'action.hover' },
                }}
              >
                <Box
                  sx={{
                    width: 18, height: 18, borderRadius: '50%',
                    border: selected ? '5px solid #1877f2' : '2px solid',
                    borderColor: selected ? '#1877f2' : 'text.disabled',
                    flexShrink: 0,
                    transition: 'all 0.15s',
                  }}
                />
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontSize: '14px', fontWeight: 600, color: 'text.primary', mb: 0.25 }}>{t.label}</Typography>
                  <Typography sx={{ fontSize: '12px', color: 'text.secondary' }}>{t.description}</Typography>
                </Box>
              </Paper>
            );
          })}
        </Box>

        {/* Name & Language */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
          <Box>
            <Typography sx={{ fontSize: '13px', fontWeight: 600, mb: 0.75, color: 'text.primary' }}>
              Template name <Typography component="span" sx={{ color: '#e41e3f' }}>*</Typography>
            </Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="e.g. order_confirmation"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              helperText={`Lowercase letters, numbers, underscores only • ${templateName.length}/512`}
              sx={{ '& .MuiInputBase-root': { fontSize: '13px' }, '& .MuiFormHelperText-root': { fontSize: '11px' } }}
            />
          </Box>
          <Box>
            <Typography sx={{ fontSize: '13px', fontWeight: 600, mb: 0.75, color: 'text.primary' }}>Language</Typography>
            <FormControl fullWidth size="small">
              <Select value={language} onChange={(e) => setLanguage(e.target.value)} sx={{ fontSize: '13px' }}>
                {LANGUAGES.map((l) => <MenuItem key={l.code} value={l.code} sx={{ fontSize: '13px' }}>{l.label}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>
        </Box>
      </Box>
    );
  };

  // ─────────────────────────────────────────
  // RENDER: Step 2 — Edit template (STANDARD)
  // ─────────────────────────────────────────
  const renderEditStandard = () => (
    <Stack spacing={0} divider={<Divider />}>
      {/* Header section */}
      <Box sx={{ py: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: hasHeader ? 2 : 0 }}>
          <Box>
            <Typography sx={{ fontSize: '14px', fontWeight: 600, color: 'text.primary' }}>
              Header <Typography component="span" sx={{ fontWeight: 400, color: 'text.secondary', fontSize: '13px' }}>· Optional</Typography>
            </Typography>
            <Typography sx={{ fontSize: '12px', color: 'text.secondary' }}>Add a title or choose which type of media you'll use for this header.</Typography>
          </Box>
          <Button
            size="small"
            variant={hasHeader ? 'outlined' : 'text'}
            onClick={() => setHasHeader(!hasHeader)}
            sx={{ textTransform: 'none', fontSize: '12px', color: hasHeader ? '#c62828' : '#1877f2', borderColor: hasHeader ? '#c62828' : undefined }}
          >
            {hasHeader ? 'Remove' : '+ Add header'}
          </Button>
        </Box>

        {hasHeader && (
          <Stack spacing={2}>
            {/* Format chips */}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {HEADER_FORMATS.map((fmt) => (
                <Chip
                  key={fmt}
                  label={fmt}
                  size="small"
                  onClick={() => { setHeaderFormat(fmt as any); setHeaderMediaUrl(''); setHeaderUploadedFile(null); }}
                  sx={{
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: 600,
                    bgcolor: headerFormat === fmt ? '#e3f0ff' : 'action.hover',
                    color: headerFormat === fmt ? '#1877f2' : 'text.secondary',
                    border: headerFormat === fmt ? '1.5px solid #1877f2' : '1.5px solid transparent',
                  }}
                />
              ))}
            </Box>

            {headerFormat === 'TEXT' ? (
              <TextField
                fullWidth
                size="small"
                label="Header text"
                placeholder="Your header text ({{1}} for variable)"
                value={headerText}
                onChange={(e) => setHeaderText(e.target.value)}
                helperText={`${headerText.length}/60 characters`}
                inputProps={{ maxLength: 60 }}
                sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }}
              />
            ) : (
              <Box>
                <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
                  <Button size="small" variant={headerInputMode === 'upload' ? 'contained' : 'outlined'} onClick={() => setHeaderInputMode('upload')} sx={{ textTransform: 'none', fontSize: '12px' }}>Upload file</Button>
                  <Button size="small" variant={headerInputMode === 'url' ? 'contained' : 'outlined'} onClick={() => setHeaderInputMode('url')} sx={{ textTransform: 'none', fontSize: '12px' }}>Enter URL</Button>
                </Box>
                {headerInputMode === 'upload' ? (
                  <Box>
                    <input ref={headerFileInputRef} type="file"
                      accept={headerFormat === 'IMAGE' ? 'image/jpeg,image/png,image/webp' : headerFormat === 'VIDEO' ? 'video/mp4,video/3gpp' : '.pdf,.doc,.docx'}
                      onChange={handleHeaderFileUpload} style={{ display: 'none' }} />
                    {!headerUploadedFile && !headerMediaUrl ? (
                      <Button variant="outlined" startIcon={<CloudUploadIcon />} onClick={() => headerFileInputRef.current?.click()}
                        disabled={headerUploadState.uploading} fullWidth
                        sx={{ py: 2, textTransform: 'none', borderStyle: 'dashed', borderWidth: 2, fontSize: '13px' }}>
                        {headerUploadState.uploading ? 'Uploading…' : `Click to upload ${headerFormat.toLowerCase()}`}
                      </Button>
                    ) : (
                      <Paper sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: 1.5 }}>
                        {headerMediaUrl && headerFormat === 'IMAGE' && (
                          <Box component="img" src={headerMediaUrl} sx={{ width: '100%', maxHeight: 160, objectFit: 'contain', borderRadius: 1, mb: 1 }} />
                        )}
                        {headerUploadedFile && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <ImageIcon sx={{ color: 'text.secondary', fontSize: 18 }} />
                            <Typography sx={{ flex: 1, fontSize: '12px' }}>{headerUploadedFile.name}</Typography>
                            <IconButton size="small" onClick={handleRemoveHeaderUpload}><CloseIcon sx={{ fontSize: 16 }} /></IconButton>
                          </Box>
                        )}
                        {headerUploadState.uploading && <LinearProgress sx={{ mt: 1 }} />}
                        {headerMediaUrl && !headerUploadState.uploading && (
                          <Alert severity="success" sx={{ fontSize: '11px', mt: 1, py: 0.25 }}>Uploaded ✓</Alert>
                        )}
                      </Paper>
                    )}
                    <Typography sx={{ fontSize: '11px', color: 'text.secondary', mt: 0.5 }}>
                      {headerFormat === 'IMAGE' && 'JPEG, PNG, WebP · max 16 MB'}
                      {headerFormat === 'VIDEO' && 'MP4, 3GPP · max 100 MB'}
                      {headerFormat === 'DOCUMENT' && 'PDF, DOC, DOCX · max 16 MB'}
                    </Typography>
                  </Box>
                ) : (
                  <TextField fullWidth size="small" label="Media URL" placeholder="https://example.com/image.jpg"
                    value={headerMediaUrl} onChange={(e) => setHeaderMediaUrl(e.target.value)}
                    sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }} />
                )}
              </Box>
            )}
          </Stack>
        )}
      </Box>

      {/* Body section */}
      <Box sx={{ py: 2.5 }}>
        <Typography sx={{ fontSize: '14px', fontWeight: 600, color: 'text.primary', mb: 0.25 }}>
          Body <Typography component="span" sx={{ color: '#e41e3f' }}>*</Typography>
        </Typography>
        <Typography sx={{ fontSize: '12px', color: 'text.secondary', mb: 1.5 }}>Enter the text for your message in the language you've selected.</Typography>
        <TextField
          fullWidth
          multiline
          rows={5}
          placeholder="Hello {{1}}, your appointment is confirmed for {{2}}."
          value={bodyText}
          onChange={(e) => setBodyText(e.target.value)}
          helperText={`Use {{1}}, {{2}} etc. for dynamic variables · ${bodyText.length}/1024`}
          inputProps={{ maxLength: 1024 }}
          sx={{ '& .MuiInputBase-root': { fontSize: '13px' }, '& .MuiFormHelperText-root': { fontSize: '11px' } }}
        />
        {bodyVariables.length > 0 && (
          <Alert severity="info" sx={{ mt: 1, fontSize: '12px', py: 0.5 }}>
            {bodyVariables.length} variable(s) detected: {bodyVariables.join(', ')}
          </Alert>
        )}
      </Box>

      {/* Footer section */}
      <Box sx={{ py: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: hasFooter ? 1.5 : 0 }}>
          <Box>
            <Typography sx={{ fontSize: '14px', fontWeight: 600, color: 'text.primary' }}>
              Footer <Typography component="span" sx={{ fontWeight: 400, color: 'text.secondary', fontSize: '13px' }}>· Optional</Typography>
            </Typography>
            <Typography sx={{ fontSize: '12px', color: 'text.secondary' }}>Add a short line of text to the bottom of your message template.</Typography>
          </Box>
          <Button size="small" variant={hasFooter ? 'outlined' : 'text'} onClick={() => setHasFooter(!hasFooter)}
            sx={{ textTransform: 'none', fontSize: '12px', color: hasFooter ? '#c62828' : '#1877f2', borderColor: hasFooter ? '#c62828' : undefined }}>
            {hasFooter ? 'Remove' : '+ Add footer'}
          </Button>
        </Box>
        {hasFooter && (
          <TextField fullWidth size="small" placeholder="e.g. Not interested? Tap Stop promotions"
            value={footerText} onChange={(e) => setFooterText(e.target.value)}
            inputProps={{ maxLength: 60 }}
            helperText={`${footerText.length}/60 characters`}
            sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }} />
        )}
      </Box>

      {/* Buttons section */}
      <Box sx={{ py: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: buttons.length > 0 ? 2 : 0 }}>
          <Box>
            <Typography sx={{ fontSize: '14px', fontWeight: 600, color: 'text.primary' }}>
              Buttons <Typography component="span" sx={{ fontWeight: 400, color: 'text.secondary', fontSize: '13px' }}>· Optional</Typography>
            </Typography>
            <Typography sx={{ fontSize: '12px', color: 'text.secondary' }}>Create buttons that let customers respond to your message or take action.</Typography>
          </Box>
          {buttons.length < 3 && (
            <>
              <Button
                size="small" variant="outlined" startIcon={<AddIcon />} endIcon={<KeyboardArrowDownIcon />}
                onClick={(e) => setAddButtonAnchor(e.currentTarget)}
                sx={{ textTransform: 'none', fontSize: '12px', borderColor: 'divider', color: 'text.primary', borderRadius: 1.5, '&:hover': { borderColor: '#1877f2', color: '#1877f2' } }}>
                Add button
              </Button>
              <Menu anchorEl={addButtonAnchor} open={!!addButtonAnchor} onClose={() => setAddButtonAnchor(null)}>
                {(['QUICK_REPLY', 'URL', 'PHONE_NUMBER', 'FLOW'] as ButtonComponent['type'][]).map((t) => (
                  <MenuItem key={t} onClick={() => addButton(t)} sx={{ fontSize: '13px' }}>
                    {t === 'QUICK_REPLY' && '💬 Quick Reply'}
                    {t === 'URL' && '🔗 Visit Website (URL)'}
                    {t === 'PHONE_NUMBER' && '📞 Call Phone Number'}
                    {t === 'FLOW' && '📋 WhatsApp Form (Flow)'}
                  </MenuItem>
                ))}
              </Menu>
            </>
          )}
        </Box>

        {buttons.length > 0 && (
          <Stack spacing={1.5}>
            {buttons.map((button, index) => (
              <Paper key={index} variant="outlined" sx={{ p: 2, borderRadius: 1.5, borderColor: 'divider' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                  <Chip label={
                    button.type === 'QUICK_REPLY' ? 'Quick Reply' :
                    button.type === 'URL' ? 'Visit Website' :
                    button.type === 'PHONE_NUMBER' ? 'Call Phone Number' : 'WhatsApp Form (Flow)'
                  } size="small" sx={{ fontSize: '11px', fontWeight: 600, bgcolor: isDark ? 'rgba(24,119,242,0.2)' : '#e3f0ff', color: '#1877f2' }} />
                  <IconButton size="small" onClick={() => removeButton(index)} sx={{ color: '#c62828' }}>
                    <DeleteIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Box>

                <Stack spacing={1.5}>
                  {button.type !== 'FLOW' && (
                    <TextField fullWidth size="small" label="Button text" value={button.text}
                      onChange={(e) => updateButton(index, { text: e.target.value })}
                      inputProps={{ maxLength: button.type === 'QUICK_REPLY' ? 25 : 25 }}
                      helperText={`${button.text.length}/25`}
                      sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }} />
                  )}

                  {button.type === 'PHONE_NUMBER' && (
                    <TextField fullWidth size="small" label="Phone number" placeholder="+91XXXXXXXXXX"
                      value={button.phone_number || ''} onChange={(e) => updateButton(index, { phone_number: e.target.value })}
                      sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }} />
                  )}

                  {button.type === 'URL' && (
                    <TextField fullWidth size="small" label="Website URL" placeholder="https://example.com/{{1}}"
                      value={button.url || ''} onChange={(e) => updateButton(index, { url: e.target.value })}
                      helperText="Use {{1}} for a dynamic parameter"
                      sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }} />
                  )}

                  {button.type === 'FLOW' && (
                    <Stack spacing={1.5}>
                      {/* Button text field for FLOW */}
                      <TextField fullWidth size="small" label="Button text" value={button.text}
                        onChange={(e) => updateButton(index, { text: e.target.value })}
                        inputProps={{ maxLength: 25 }}
                        helperText={`${button.text.length}/25`}
                        sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }} />

                      {button.flow_id ? (
                        <Paper variant="outlined" sx={{ display: 'flex', alignItems: 'center', px: 2, py: 1.25, borderRadius: 1.5, borderColor: '#1877f2', bgcolor: isDark ? 'rgba(24,119,242,0.16)' : '#f0f5ff' }}>
                          <AssignmentIcon sx={{ fontSize: 18, color: '#1877f2', mr: 1 }} />
                          <Box sx={{ flex: 1 }}>
                            <Typography sx={{ fontSize: '13px', fontWeight: 600, color: '#1877f2' }}>{button.navigate_screen || button.flow_id}</Typography>
                            <Typography sx={{ fontSize: '11px', color: 'text.secondary' }}>Flow ID: {button.flow_id}</Typography>
                          </Box>
                          <IconButton size="small" onClick={() => { updateButton(index, { flow_id: '', navigate_screen: '' }); setOpenButtonFlowPicker(null); }}>
                            <CloseIcon sx={{ fontSize: 16, color: '#c62828' }} />
                          </IconButton>
                        </Paper>
                      ) : (
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button size="small" variant="outlined" startIcon={<AddIcon />}
                            onClick={() => navigate('/user/whatsapp-forms')}
                            sx={{ textTransform: 'none', fontSize: '12px', borderColor: 'divider', color: 'text.primary', borderRadius: 1.5 }}>
                            + Create new
                          </Button>
                          <Button size="small" variant="outlined" startIcon={<AssignmentIcon sx={{ fontSize: 15 }} />}
                            onClick={() => setOpenButtonFlowPicker(openButtonFlowPicker === index ? null : index)}
                            sx={{ textTransform: 'none', fontSize: '12px', borderColor: '#1877f2', color: '#1877f2', borderRadius: 1.5 }}>
                            Use existing
                          </Button>
                        </Box>
                      )}

                      {openButtonFlowPicker === index && !button.flow_id && (
                        <Paper variant="outlined" sx={{ borderRadius: 1.5, maxHeight: 220, overflow: 'auto' }}>
                          <Box sx={{ px: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography sx={{ fontSize: '13px', fontWeight: 600 }}>Select a Flow</Typography>
                            <IconButton size="small" onClick={() => setOpenButtonFlowPicker(null)}><CloseIcon sx={{ fontSize: 15 }} /></IconButton>
                          </Box>
                          {waFormsLoading ? (
                            <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress size={22} /></Box>
                          ) : waForms.length === 0 ? (
                            <Box sx={{ p: 2, textAlign: 'center' }}>
                              <Typography sx={{ fontSize: '13px', color: 'text.secondary' }}>No flows found.</Typography>
                              <Button size="small" onClick={() => refetchWaForms()} sx={{ textTransform: 'none', fontSize: '12px' }}>Refresh</Button>
                            </Box>
                          ) : waForms.map((form) => (
                            <Box key={form.id} onClick={() => { updateButton(index, { flow_id: form.flow_id, navigate_screen: 'FORM_SCREEN', flow_action: 'navigate' }); setOpenButtonFlowPicker(null); }}
                              sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1.25, cursor: 'pointer', borderBottom: '1px solid', borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}>
                              <AssignmentIcon sx={{ fontSize: 18, color: '#1877f2' }} />
                              <Box sx={{ flex: 1 }}>
                                <Typography sx={{ fontSize: '13px', fontWeight: 500 }}>{form.name}</Typography>
                                <Typography sx={{ fontSize: '11px', color: 'text.secondary' }}>ID: {form.flow_id}</Typography>
                              </Box>
                              <Chip label={form.flow_status} size="small" sx={{ height: 18, fontSize: '10px', bgcolor: form.flow_status === 'PUBLISHED' ? '#e8f5e9' : '#fff3e0', color: form.flow_status === 'PUBLISHED' ? '#2e7d32' : '#f57c00' }} />
                            </Box>
                          ))}
                        </Paper>
                      )}

                      {button.flow_id && (
                        <FormControl fullWidth size="small">
                          <InputLabel sx={{ fontSize: '13px' }}>Flow Action</InputLabel>
                          <Select value={button.flow_action || 'navigate'} onChange={(e) => updateButton(index, { flow_action: e.target.value })} label="Flow Action" sx={{ fontSize: '13px' }}>
                            <MenuItem value="navigate" sx={{ fontSize: '13px' }}>navigate — open a specific screen</MenuItem>
                            <MenuItem value="data_exchange" sx={{ fontSize: '13px' }}>data_exchange — use endpoint for data</MenuItem>
                          </Select>
                        </FormControl>
                      )}
                    </Stack>
                  )}
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  );

  // ─────────────────────────────────────────
  // RENDER: Step 2 — Edit template (FLOWS)
  // ─────────────────────────────────────────
  const renderEditFlows = () => (
    <Stack spacing={0} divider={<Divider />}>
      {/* Body */}
      <Box sx={{ py: 2.5 }}>
        <Typography sx={{ fontSize: '14px', fontWeight: 600, color: 'text.primary', mb: 0.25 }}>
          Body <Typography component="span" sx={{ color: '#e41e3f' }}>*</Typography>
        </Typography>
        <Typography sx={{ fontSize: '12px', color: 'text.secondary', mb: 1.5 }}>Enter the text for your message. Use {'{{1}}'} for variables.</Typography>
        <TextField fullWidth multiline rows={4} placeholder="Hi {{1}}, please fill in the form below."
          value={flowsBodyText} onChange={(e) => setFlowsBodyText(e.target.value)}
          helperText={`${flowsBodyText.length}/1024`} inputProps={{ maxLength: 1024 }}
          sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }} />
      </Box>

      {/* Call to Action */}
      <Box sx={{ py: 2.5 }}>
        <Typography sx={{ fontSize: '14px', fontWeight: 600, color: 'text.primary', mb: 0.25 }}>
          Call to Action <Typography component="span" sx={{ fontWeight: 400, color: 'text.secondary', fontSize: '13px' }}>· Optional</Typography>
        </Typography>

        <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden', mt: 1.5 }}>
          {/* Column headers */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1.4fr) 40px', sm: '160px 140px 1fr 40px' }, gap: 1.5, px: 2, py: 1, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography sx={{ fontSize: '12px', fontWeight: 600, color: 'text.secondary' }}>Type of Action</Typography>
            <Typography sx={{ fontSize: '12px', fontWeight: 600, color: 'text.secondary' }}>Button Icon</Typography>
            <Typography sx={{ fontSize: '12px', fontWeight: 600, color: 'text.secondary' }}>Button Text</Typography>
            <Box />
          </Box>

          {/* Row */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1.4fr) 40px', sm: '160px 140px 1fr 40px' }, gap: 1.5, px: 2, py: 1.75, alignItems: 'center' }}>
            <Paper variant="outlined" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1.5, py: 0.75, borderRadius: 1, bgcolor: 'action.hover', borderColor: 'divider', cursor: 'default' }}>
              <Typography sx={{ fontSize: '13px', color: 'text.primary' }}>Complete Flow</Typography>
              <KeyboardArrowDownIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
            </Paper>

            <Paper variant="outlined" sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 0.75, borderRadius: 1, borderColor: 'divider', cursor: 'default' }}>
              <AssignmentIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              <Typography sx={{ fontSize: '13px', color: 'text.primary', flex: 1 }}>Default</Typography>
              <KeyboardArrowDownIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
            </Paper>

            <Box sx={{ position: 'relative' }}>
              <TextField fullWidth size="small" value={flowsButtonText} onChange={(e) => setFlowsButtonText(e.target.value.slice(0, 40))}
                inputProps={{ maxLength: 40 }}
                sx={{ '& .MuiInputBase-root': { fontSize: '13px', pr: '46px' } }} />
              <Typography sx={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', fontSize: '11px', color: 'text.secondary', pointerEvents: 'none' }}>
                {flowsButtonText.length}/40
              </Typography>
            </Box>

            <IconButton size="small" disabled sx={{ opacity: 0.3 }}><CloseIcon sx={{ fontSize: 16 }} /></IconButton>
          </Box>

          {/* Flow picker row */}
          <Box sx={{ px: 2, pb: 2, pt: 0 }}>
            {selectedFlowId ? (
              <Paper variant="outlined" sx={{ display: 'flex', alignItems: 'center', px: 2, py: 1.25, borderRadius: 1.5, borderColor: '#1877f2', bgcolor: isDark ? 'rgba(24,119,242,0.16)' : '#f0f5ff' }}>
                <AssignmentIcon sx={{ fontSize: 18, color: '#1877f2', mr: 1 }} />
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontSize: '13px', fontWeight: 600, color: '#1877f2' }}>{selectedFlowName}</Typography>
                  <Typography sx={{ fontSize: '11px', color: 'text.secondary' }}>Flow ID: {selectedFlowId}</Typography>
                </Box>
                <IconButton size="small" onClick={() => { setSelectedFlowId(''); setSelectedFlowName(''); }}><CloseIcon sx={{ fontSize: 16, color: '#c62828' }} /></IconButton>
              </Paper>
            ) : (
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={() => navigate('/user/whatsapp-forms')}
                  sx={{ textTransform: 'none', fontSize: '13px', borderColor: 'divider', color: 'text.primary', borderRadius: 1.5 }}>
                  + Create new
                </Button>
                <Button size="small" variant="outlined" startIcon={<AssignmentIcon sx={{ fontSize: 15 }} />} onClick={() => setShowFlowPicker(!showFlowPicker)}
                  sx={{ textTransform: 'none', fontSize: '13px', borderColor: 'divider', color: 'text.primary', borderRadius: 1.5 }}>
                  Use existing
                </Button>
              </Box>
            )}

            {showFlowPicker && !selectedFlowId && (
              <Paper variant="outlined" sx={{ mt: 1, borderRadius: 1.5, maxHeight: 220, overflow: 'auto' }}>
                <Box sx={{ px: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography sx={{ fontSize: '13px', fontWeight: 600 }}>Select a Flow</Typography>
                  <IconButton size="small" onClick={() => setShowFlowPicker(false)}><CloseIcon sx={{ fontSize: 15 }} /></IconButton>
                </Box>
                {waFormsLoading ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress size={22} /></Box>
                ) : waForms.length === 0 ? (
                  <Box sx={{ p: 2, textAlign: 'center' }}>
                    <Typography sx={{ fontSize: '13px', color: 'text.secondary' }}>No flows found. Create one in WhatsApp Forms.</Typography>
                    <Button size="small" onClick={() => refetchWaForms()} sx={{ textTransform: 'none', fontSize: '12px', mt: 0.5 }}>Refresh</Button>
                  </Box>
                ) : waForms.map((form) => (
                  <Box key={form.id} onClick={() => { setSelectedFlowId(form.flow_id); setSelectedFlowName(form.name); setShowFlowPicker(false); }}
                    sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1.25, cursor: 'pointer', borderBottom: '1px solid', borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}>
                    <AssignmentIcon sx={{ fontSize: 18, color: '#1877f2' }} />
                    <Box sx={{ flex: 1 }}>
                      <Typography sx={{ fontSize: '13px', fontWeight: 500 }}>{form.name}</Typography>
                      <Typography sx={{ fontSize: '11px', color: 'text.secondary' }}>ID: {form.flow_id}</Typography>
                    </Box>
                    <Chip label={form.flow_status} size="small" sx={{ height: 18, fontSize: '10px', bgcolor: form.flow_status === 'PUBLISHED' ? '#e8f5e9' : '#fff3e0', color: form.flow_status === 'PUBLISHED' ? '#2e7d32' : '#f57c00' }} />
                  </Box>
                ))}
              </Paper>
            )}
          </Box>
        </Paper>
      </Box>
    </Stack>
  );

  // ─────────────────────────────────────────
  // RENDER: Step 2 — Edit template (CAROUSEL)
  // ─────────────────────────────────────────
  const renderEditCarousel = () => (
    <Stack spacing={2.5}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box>
          <Typography sx={{ fontSize: '14px', fontWeight: 600, color: 'text.primary' }}>Carousel Cards</Typography>
          <Typography sx={{ fontSize: '12px', color: 'text.secondary' }}>Add 2–10 scrollable image cards, each with body text and up to 2 buttons.</Typography>
        </Box>
        <Chip label={`${carouselCards.length}/10 cards`} size="small" sx={{ bgcolor: carouselCards.length >= 2 ? '#e8f5e9' : '#fff3e0', color: carouselCards.length >= 2 ? '#2e7d32' : '#f57c00', fontWeight: 600, fontSize: '12px' }} />
      </Box>

      {carouselCards.map((card, ci) => (
        <Paper key={card.id} variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <DragIndicatorIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography sx={{ fontSize: '13px', fontWeight: 600 }}>Card {ci + 1}</Typography>
            </Box>
            <IconButton size="small" onClick={() => removeCarouselCard(ci)} disabled={carouselCards.length <= 2} sx={{ color: '#c62828' }}>
              <DeleteIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Box>
          <Stack spacing={1.5}>
            {/* Image */}
            <Box>
              <Typography sx={{ fontSize: '12px', fontWeight: 600, mb: 0.75 }}>Card image *</Typography>
              <input ref={(el) => { carouselFileInputRefs.current[card.id] = el; }} type="file" accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleCarouselImageUpload(ci, e)} style={{ display: 'none' }} />
              {!card.imageUrl ? (
                <Button variant="outlined" startIcon={<CloudUploadIcon />} fullWidth size="small"
                  onClick={() => carouselFileInputRefs.current[card.id]?.click()}
                  disabled={card.uploadProgress !== undefined && card.uploadProgress < 100}
                  sx={{ py: 1.5, textTransform: 'none', fontSize: '12px', borderStyle: 'dashed', borderWidth: 2 }}>
                  {card.uploadProgress !== undefined && card.uploadProgress < 100 ? 'Uploading…' : 'Upload image'}
                </Button>
              ) : (
                <Paper sx={{ p: 1, bgcolor: 'action.hover', borderRadius: 1 }}>
                  <Box component="img" src={card.imageUrl} sx={{ width: '100%', maxHeight: 120, objectFit: 'contain', borderRadius: 0.5 }} />
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.75 }}>
                    {card.uploadedFile && <Typography sx={{ flex: 1, fontSize: '11px', color: 'text.secondary' }}>{card.uploadedFile.name}</Typography>}
                    <IconButton size="small" onClick={() => handleRemoveCarouselImage(ci)}><CloseIcon sx={{ fontSize: 14 }} /></IconButton>
                  </Box>
                </Paper>
              )}
              <TextField fullWidth size="small" label="Or enter image URL" placeholder="https://example.com/image.jpg"
                value={card.imageUrl} onChange={(e) => updateCarouselCard(ci, { imageUrl: e.target.value })}
                disabled={card.uploadProgress !== undefined && card.uploadProgress < 100}
                sx={{ mt: 1, '& .MuiInputBase-root': { fontSize: '12px' } }} />
            </Box>
            <TextField fullWidth size="small" label="Card body text *" multiline rows={2}
              placeholder="Product: {{1}}, Price: {{2}}" value={card.bodyText}
              onChange={(e) => updateCarouselCard(ci, { bodyText: e.target.value })}
              sx={{ '& .MuiInputBase-root': { fontSize: '12px' } }} />
            <Divider />
            <Typography sx={{ fontSize: '12px', fontWeight: 600, color: 'text.secondary' }}>Card buttons (max 2)</Typography>
            {card.buttons.map((btn, bi) => (
              <Paper key={bi} variant="outlined" sx={{ p: 1.5, borderRadius: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography sx={{ fontSize: '12px', fontWeight: 600 }}>Button {bi + 1}</Typography>
                  <IconButton size="small" onClick={() => removeCardButton(ci, bi)}><DeleteIcon sx={{ fontSize: 14 }} /></IconButton>
                </Box>
                <Stack spacing={1}>
                  <FormControl fullWidth size="small">
                    <InputLabel sx={{ fontSize: '12px' }}>Type</InputLabel>
                    <Select value={btn.type} onChange={(e) => updateCardButton(ci, bi, { type: e.target.value as any })} label="Type" sx={{ fontSize: '12px' }}>
                      <MenuItem value="QUICK_REPLY" sx={{ fontSize: '12px' }}>Quick Reply</MenuItem>
                      <MenuItem value="PHONE_NUMBER" sx={{ fontSize: '12px' }}>Phone Number</MenuItem>
                      <MenuItem value="URL" sx={{ fontSize: '12px' }}>URL</MenuItem>
                    </Select>
                  </FormControl>
                  <TextField fullWidth size="small" label="Text" value={btn.text}
                    onChange={(e) => updateCardButton(ci, bi, { text: e.target.value })}
                    inputProps={{ maxLength: 25 }} sx={{ '& .MuiInputBase-root': { fontSize: '12px' } }} />
                  {btn.type === 'PHONE_NUMBER' && <TextField fullWidth size="small" label="Phone" value={btn.phone_number || ''} onChange={(e) => updateCardButton(ci, bi, { phone_number: e.target.value })} sx={{ '& .MuiInputBase-root': { fontSize: '12px' } }} />}
                  {btn.type === 'URL' && <TextField fullWidth size="small" label="URL" value={btn.url || ''} onChange={(e) => updateCardButton(ci, bi, { url: e.target.value })} sx={{ '& .MuiInputBase-root': { fontSize: '12px' } }} />}
                </Stack>
              </Paper>
            ))}
            {card.buttons.length < 2 && (
              <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={() => addCardButton(ci)}
                sx={{ textTransform: 'none', fontSize: '12px' }}>Add button</Button>
            )}
          </Stack>
        </Paper>
      ))}

      {carouselCards.length < 10 && (
        <Button variant="outlined" startIcon={<AddIcon />} onClick={addCarouselCard}
          sx={{ textTransform: 'none', fontSize: '13px' }}>Add card</Button>
      )}
    </Stack>
  );

  // ─────────────────────────────────────────
  // RENDER: Step 2 — Edit template (CATALOG)
  // ─────────────────────────────────────────
  const renderEditCatalog = () => (
    <Stack spacing={2.5}>
      <Box>
        <Typography sx={{ fontSize: '14px', fontWeight: 600, color: 'text.primary', mb: 0.25 }}>
          Body <Typography component="span" sx={{ color: '#e41e3f' }}>*</Typography>
        </Typography>
        <Typography sx={{ fontSize: '12px', color: 'text.secondary', mb: 1.5 }}>Enter the message body. Use {'{{1}}'} for variables.</Typography>
        <TextField fullWidth multiline rows={4} placeholder="Check out our latest products {{1}}"
          value={bodyText} onChange={(e) => setBodyText(e.target.value)}
          helperText={`${bodyText.length}/1024`} inputProps={{ maxLength: 1024 }}
          sx={{ '& .MuiInputBase-root': { fontSize: '13px' } }} />
      </Box>
      <Alert severity="info" sx={{ fontSize: '12px' }}>
        <strong>Catalog Button (auto-added)</strong> — A "View Catalog" button links to your WhatsApp Business catalog automatically.
      </Alert>
    </Stack>
  );

  // ─────────────────────────────────────────
  // RENDER: Step 3 — Review
  // ─────────────────────────────────────────
  const renderReview = () => (
    <Stack spacing={2}>
      <Alert severity="warning" sx={{ fontSize: '12px' }}>
        Once submitted, your template is sent to Meta for review. This usually takes 1–2 business days.
      </Alert>
      <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
        {[
          ['Template name', templateName],
          ['Category', category],
          ['Language', LANGUAGES.find(l => l.code === language)?.label || language],
          ['Type', TEMPLATE_TYPE_OPTIONS.find(t => t.value === templateType)?.label || templateType],
          ...(templateType === 'STANDARD' ? [['Body', bodyText]] : []),
          ...(templateType === 'FLOWS' ? [['Body', flowsBodyText], ['Flow button', flowsButtonText], ['Flow', `${selectedFlowName} (${selectedFlowId})`]] : []),
          ...(templateType === 'CATALOG' ? [['Body', bodyText]] : []),
          ...(buttons.length > 0 ? [['Buttons', buttons.map(b => `${b.text} (${b.type})`).join(', ')]] : []),
        ].map(([label, value], i) => (
          <Box key={i} sx={{ display: 'grid', gridTemplateColumns: { xs: '100px 1fr', sm: '140px 1fr' }, gap: 2, px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'divider', '&:last-child': { borderBottom: 'none' } }}>
            <Typography sx={{ fontSize: '12px', color: 'text.secondary', fontWeight: 600 }}>{label}</Typography>
            <Typography sx={{ fontSize: '13px', color: 'text.primary', wordBreak: 'break-word' }}>{value}</Typography>
          </Box>
        ))}
      </Paper>
    </Stack>
  );

  // ─────────────────────────────────────────
  // WhatsApp Preview
  // ─────────────────────────────────────────
  const WhatsAppPreview = () => {
    const previewBody = templateType === 'FLOWS' ? flowsBodyText : bodyText;
    const previewButtons = templateType === 'FLOWS'
      ? [{ text: flowsButtonText, type: 'FLOW' as const }]
      : templateType === 'CATALOG'
      ? [{ text: 'View Catalog', type: 'QUICK_REPLY' as const }]
      : buttons;

    return (
      <Box sx={{ position: 'sticky', top: 80, width: 300, mx: 'auto' }}>
        <Typography sx={{ fontSize: '12px', fontWeight: 600, color: 'text.secondary', mb: 1, textAlign: 'center' }}>Template Preview</Typography>
        <Box sx={{ border: '10px solid #1c1e21', borderRadius: '32px', overflow: 'hidden', bgcolor: isDark ? '#0b141a' : '#e5ddd5', height: 560, display: 'flex', flexDirection: 'column', boxShadow: '0 12px 32px rgba(0,0,0,0.2)' }}>
          {/* WA header bar */}
          <Box sx={{ bgcolor: '#075e54', px: 1.5, py: 1, display: 'flex', alignItems: 'center', gap: 1, color: 'white' }}>
            <Box sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: '#128c7e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700 }}>B</Box>
            <Box sx={{ flex: 1 }}>
              <Typography sx={{ fontSize: '12px', fontWeight: 600, color: 'white', lineHeight: 1 }}>Business Name</Typography>
              <Typography sx={{ fontSize: '10px', color: 'rgba(255,255,255,0.75)', lineHeight: 1 }}>online</Typography>
            </Box>
          </Box>
          {/* Chat area */}
          <Box sx={{ flex: 1, p: 1.5, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1 }}>
            {/* Media header */}
            {hasHeader && headerFormat !== 'TEXT' && (
              <Box sx={{ bgcolor: isDark ? '#1f2c33' : 'white', borderRadius: '8px 8px 0 0', overflow: 'hidden', maxWidth: '88%' }}>
                {headerMediaUrl && headerFormat === 'IMAGE' ? (
                  <Box component="img" src={headerMediaUrl} sx={{ width: '100%', height: 110, objectFit: 'cover' }} />
                ) : (
                  <Box sx={{ height: 80, bgcolor: isDark ? '#2a3942' : '#f0f2f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography sx={{ fontSize: '11px', color: '#8a8d91' }}>{headerFormat}</Typography>
                  </Box>
                )}
              </Box>
            )}
            {/* Bubble */}
            <Box sx={{ bgcolor: isDark ? '#1f2c33' : 'white', borderRadius: (hasHeader && headerFormat !== 'TEXT') ? '0 8px 8px 8px' : '0 8px 8px 8px', p: 1.25, maxWidth: '88%', boxShadow: '0 1px 0.5px rgba(0,0,0,0.13)' }}>
              {hasHeader && headerFormat === 'TEXT' && headerText && (
                <Typography sx={{ fontSize: '12px', fontWeight: 700, mb: 0.5, color: isDark ? '#e9edef' : 'inherit' }}>{headerText}</Typography>
              )}
              <Typography sx={{ fontSize: '12px', lineHeight: 1.45, color: isDark ? '#e9edef' : '#111b21', whiteSpace: 'pre-wrap' }}>
                {previewBody || 'Your message will appear here…'}
              </Typography>
              {hasFooter && footerText && (
                <Typography sx={{ fontSize: '11px', color: '#8a8d91', mt: 0.5 }}>{footerText}</Typography>
              )}
              <Typography sx={{ fontSize: '10px', color: '#8a8d91', textAlign: 'right', mt: 0.5 }}>12:00 PM ✓✓</Typography>
            </Box>
            {/* Buttons */}
            {previewButtons.length > 0 && (
              <Box sx={{ bgcolor: isDark ? '#1f2c33' : 'white', borderRadius: '8px', maxWidth: '88%', overflow: 'hidden', boxShadow: '0 1px 0.5px rgba(0,0,0,0.1)' }}>
                {previewButtons.map((btn, i) => (
                  <Box key={i} sx={{ px: 1.5, py: 0.9, borderTop: i > 0 ? `1px solid ${isDark ? '#2a3942' : '#e9edef'}` : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                    {btn.type === 'FLOW' && <AssignmentIcon sx={{ fontSize: 13, color: '#1877f2' }} />}
                    {btn.type === 'URL' && <span style={{ fontSize: 12 }}>🔗</span>}
                    {btn.type === 'PHONE_NUMBER' && <span style={{ fontSize: 12 }}>📞</span>}
                    <Typography sx={{ fontSize: '12px', color: '#1877f2', fontWeight: 500 }}>{btn.text || `Button ${i + 1}`}</Typography>
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    );
  };

  // ─────────────────────────────────────────
  // Step 2 dispatcher
  // ─────────────────────────────────────────
  const renderEditStep = () => {
    if (templateType === 'FLOWS') return renderEditFlows();
    if (templateType === 'CAROUSEL') return renderEditCarousel();
    if (templateType === 'CATALOG') return renderEditCatalog();
    return renderEditStandard();
  };

  const renderStepContent = () => {
    if (activeStep === 0) return renderSetup();
    if (activeStep === 1) return renderEditStep();
    return renderReview();
  };

  // ─────────────────────────────────────────
  // MAIN RENDER
  // ─────────────────────────────────────────
  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', pb: 5 }}>
      {/* Header */}
      <Box sx={{ bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider', position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
        <Box sx={{ maxWidth: 1200, mx: 'auto', px: 3, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <IconButton onClick={() => navigate('/user/broadcast')} size="small" sx={{ bgcolor: 'action.hover', '&:hover': { bgcolor: 'action.selected' } }}>
            <ArrowBackIcon sx={{ fontSize: 20 }} />
          </IconButton>
          <Typography sx={{ fontWeight: 700, fontSize: '16px', color: 'text.primary' }}>Create message template</Typography>
          <Box sx={{ flex: 1 }} />
          <Button variant="text" startIcon={<VisibilityOffIcon sx={{ fontSize: 16 }} />}
            onClick={() => setShowPreview(!showPreview)}
            sx={{ textTransform: 'none', fontSize: '12px', color: 'text.secondary', display: { xs: 'none', md: 'inline-flex' } }}>
            {showPreview ? 'Hide preview' : 'Show preview'}
          </Button>
        </Box>

        {/* Step indicator — Meta-style horizontal steps */}
        <Box sx={{ maxWidth: 1200, mx: 'auto', px: 3, pb: 1, display: 'flex', alignItems: 'center', gap: 0 }}>
          {STEPS.map((label, i) => (
            <Box key={i} sx={{ display: 'flex', alignItems: 'center' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Box sx={{
                  width: 22, height: 22, borderRadius: '50%',
                  bgcolor: i < activeStep ? '#1877f2' : i === activeStep ? '#1877f2' : 'action.selected',
                  color: i <= activeStep ? 'white' : 'text.secondary',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '11px', fontWeight: 700, flexShrink: 0,
                }}>
                  {i < activeStep ? '✓' : i + 1}
                </Box>
                <Typography sx={{ fontSize: '13px', fontWeight: i === activeStep ? 600 : 400, color: i === activeStep ? '#1877f2' : i < activeStep ? '#1877f2' : 'text.secondary' }}>
                  {label}
                </Typography>
              </Box>
              {i < STEPS.length - 1 && (
                <Box sx={{ width: 32, height: 2, bgcolor: i < activeStep ? '#1877f2' : 'divider', mx: 1, borderRadius: 1 }} />
              )}
            </Box>
          ))}
        </Box>
      </Box>

      {/* Content */}
      <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 1.5, md: 3 }, py: 3 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: showPreview ? { xs: '1fr', md: '1fr 320px' } : '1fr', gap: 3 }}>
          {/* Left: form */}
          <Paper elevation={0} sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', overflow: 'hidden', bgcolor: 'background.paper', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            <Box sx={{ p: 3 }}>
              {renderStepContent()}
            </Box>
            {/* Navigation */}
            <Box sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: 'action.hover' }}>
              <Button variant="outlined" onClick={handleBack} disabled={activeStep === 0 || createTemplateMutation.isPending}
                sx={{ textTransform: 'none', fontSize: '13px', borderColor: 'divider', color: 'text.primary', '&:hover': { borderColor: '#1877f2' } }}>
                Back
              </Button>
              <Button variant="contained" onClick={handleNext} disabled={createTemplateMutation.isPending}
                disableElevation
                startIcon={createTemplateMutation.isPending ? <CircularProgress size={15} color="inherit" /> : activeStep === STEPS.length - 1 ? <CheckCircleIcon sx={{ fontSize: 16 }} /> : undefined}
                sx={{ textTransform: 'none', fontSize: '13px', fontWeight: 600, bgcolor: '#1877f2', '&:hover': { bgcolor: '#166fe5' }, px: 3 }}>
                {createTemplateMutation.isPending ? 'Submitting…' : activeStep === STEPS.length - 1 ? 'Submit for review' : 'Next'}
              </Button>
            </Box>
          </Paper>

          {/* Right: preview */}
          {showPreview && (
            <Box>
              <WhatsAppPreview />
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default CreateMetaTemplate;
