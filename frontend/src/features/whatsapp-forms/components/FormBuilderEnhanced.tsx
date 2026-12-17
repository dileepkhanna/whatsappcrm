import { useState, useEffect } from 'react';
import {
  Dialog, Button, TextField, Box, Typography, CircularProgress,
  IconButton, Chip, Tooltip, Collapse, Divider, useTheme, alpha,
} from '@mui/material';
import {
  Close as CloseIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  ContentCopy as CopyIcon,
  KeyboardArrowUp as UpIcon,
  KeyboardArrowDown as DownIcon,
  Settings as SettingsIcon,
  TextFields as TextIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Tag as NumberIcon,
  Lock as LockIcon,
  Notes as TextAreaIcon,
  Subject as ParagraphIcon,
  ShortText as CaptionIcon,
  ArrowDropDownCircle as DropdownIcon,
  RadioButtonChecked as RadioIcon,
  CheckBox as CheckboxIcon,
  CalendarMonth as DateIcon,
  Description as FormIcon,
} from '@mui/icons-material';
import { waFormsAPI, FormField, WhatsAppForm } from '../../../api/waforms.service';
import toast from 'react-hot-toast';
import WhatsAppPreview from './WhatsAppPreview';

interface FormBuilderProps {
  open: boolean;
  onClose: () => void;
  form: WhatsAppForm | null;
  onSuccess: () => void;
}

// ─── Component palette (matches reference) ──────────────────────────────────
interface PaletteItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  type: FormField['type'];
  inputType?: FormField['inputType'];
  hasOptions?: boolean;
}

const PALETTE: { group: string; items: PaletteItem[] }[] = [
  {
    group: 'Input Fields',
    items: [
      { key: 'text', label: 'Text Input', icon: <TextIcon sx={{ fontSize: 18 }} />, type: 'TextInput', inputType: 'text' },
      { key: 'email', label: 'Email', icon: <EmailIcon sx={{ fontSize: 18 }} />, type: 'TextInput', inputType: 'email' },
      { key: 'phone', label: 'Phone', icon: <PhoneIcon sx={{ fontSize: 18, color: '#e91e63' }} />, type: 'TextInput', inputType: 'phone' },
      { key: 'number', label: 'Number', icon: <NumberIcon sx={{ fontSize: 18 }} />, type: 'TextInput', inputType: 'number' },
      { key: 'password', label: 'Password', icon: <LockIcon sx={{ fontSize: 18, color: '#f57c00' }} />, type: 'TextInput', inputType: 'password' },
    ],
  },
  {
    group: 'Multi-line & Rich',
    items: [
      { key: 'textarea', label: 'Text Area', icon: <TextAreaIcon sx={{ fontSize: 18 }} />, type: 'TextArea' },
      { key: 'paragraph', label: 'Paragraph', icon: <ParagraphIcon sx={{ fontSize: 18 }} />, type: 'TextArea' },
      { key: 'caption', label: 'Caption', icon: <CaptionIcon sx={{ fontSize: 18 }} />, type: 'TextArea' },
    ],
  },
  {
    group: 'Selection',
    items: [
      { key: 'dropdown', label: 'Dropdown', icon: <DropdownIcon sx={{ fontSize: 18 }} />, type: 'Dropdown', hasOptions: true },
      { key: 'single', label: 'Single Choice', icon: <RadioIcon sx={{ fontSize: 18 }} />, type: 'RadioButtonsGroup', hasOptions: true },
      { key: 'multi', label: 'Multiple Choice', icon: <CheckboxIcon sx={{ fontSize: 18 }} />, type: 'CheckboxGroup', hasOptions: true },
      { key: 'date', label: 'Date Picker', icon: <DateIcon sx={{ fontSize: 18 }} />, type: 'DatePicker' },
    ],
  },
];

const slugify = (s: string, i: number) =>
  (s || `field_${i}`).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || `field_${i}`;

const TEAL = '#00bfa5';

const FormBuilderEnhanced = ({ open, onClose, form, onSuccess }: FormBuilderProps) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [loading, setLoading] = useState(false);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [fields, setFields] = useState<FormField[]>([]);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (form) {
      setFormName(form.name);
      setFormDesc(form.description || '');
      setFields(form.fields || []);
    } else {
      setFormName(''); setFormDesc(''); setFields([]);
    }
    setExpandedIdx(null);
  }, [form, open]);

  const addField = (item: PaletteItem) => {
    const idx = fields.length;
    const newField: FormField = {
      name: slugify(item.label, idx + 1),
      label: item.label,
      type: item.type,
      required: true,
      inputType: item.inputType,
      options: item.hasOptions ? ['Option 1', 'Option 2'] : undefined,
    };
    setFields([...fields, newField]);
    setExpandedIdx(idx);
    toast.success(`${item.label} added`);
  };

  const updateField = (i: number, updates: Partial<FormField>) => {
    const next = [...fields];
    next[i] = { ...next[i], ...updates };
    setFields(next);
  };

  const deleteField = (i: number) => {
    setFields(fields.filter((_, idx) => idx !== i));
    if (expandedIdx === i) setExpandedIdx(null);
  };

  const duplicateField = (i: number) => {
    const dup = { ...fields[i], name: `${fields[i].name}_copy`, label: `${fields[i].label} (Copy)` };
    if (dup.options) dup.options = [...dup.options];
    const next = [...fields];
    next.splice(i + 1, 0, dup);
    setFields(next);
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= fields.length) return;
    const next = [...fields];
    [next[i], next[j]] = [next[j], next[i]];
    setFields(next);
  };

  const handleSubmit = async () => {
    if (!formName.trim()) { toast('Please enter a form name', { icon: '⚠️' }); return; }
    if (fields.length === 0) { toast('Add at least one field', { icon: '⚠️' }); return; }

    // Ensure valid snake_case names & no duplicates
    const names = fields.map((f, i) => slugify(f.name || f.label, i + 1));
    const dup = names.filter((n, i) => names.indexOf(n) !== i);
    if (dup.length) { toast(`Duplicate field names: ${dup.join(', ')}`, { icon: '⚠️' }); return; }

    const optionFields = fields.filter(f => ['Dropdown','RadioButtonsGroup','CheckboxGroup'].includes(f.type));
    const missing = optionFields.filter(f => !f.options || f.options.length === 0);
    if (missing.length) { toast(`Add options for: ${missing.map(f => f.label).join(', ')}`, { icon: '⚠️' }); return; }

    const payload = {
      name: formName,
      description: formDesc,
      fields: fields.map((f, i) => ({ ...f, name: names[i] })),
    };

    try {
      setLoading(true);
      const res = form?.id
        ? await waFormsAPI.updateForm({ id: form.id, ...payload })
        : await waFormsAPI.createForm(payload);
      if (res.data.success) { toast.success(res.data.msg); onSuccess(); }
      else toast(res.data.msg, { icon: '❌' });
    } catch (e: any) {
      toast(e?.response?.data?.msg || 'Failed to save form', { icon: '❌' });
    } finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth={false} fullScreen PaperProps={{ sx: { bgcolor: 'background.default' } }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: { xs: 1.5, sm: 3 }, py: 2, bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: 2, bgcolor: TEAL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FormIcon sx={{ color: '#fff', fontSize: 22 }} />
        </Box>
        <Typography variant="h6" fontWeight={700} noWrap sx={{ flex: 1, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
          {form ? 'Edit WhatsApp Form' : 'Add WhatsApp Form'}
        </Typography>
        {form?.flow_id && <Chip label={`ID: ${form.flow_id.slice(-8)}`} size="small" sx={{ display: { xs: 'none', sm: 'inline-flex' }, fontFamily: 'monospace' }} />}
        <IconButton onClick={onClose} disabled={loading} sx={{ bgcolor: 'action.hover', '&:hover': { bgcolor: 'action.selected' } }}>
          <CloseIcon />
        </IconButton>
      </Box>

      {/* 3-column body — stacks vertically on small screens */}
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, height: { xs: 'auto', md: 'calc(100vh - 73px)' }, minHeight: { xs: 'calc(100vh - 73px)', md: 'auto' }, overflow: { xs: 'auto', md: 'hidden' } }}>

        {/* ── LEFT: Components palette ── */}
        <Box sx={{ width: { xs: '100%', md: 220 }, flexShrink: 0, bgcolor: 'background.paper', borderRight: { md: '1px solid' }, borderBottom: { xs: '1px solid', md: 'none' }, borderColor: 'divider', overflowY: { xs: 'visible', md: 'auto' }, p: 2 }}>
          <Typography variant="overline" fontWeight={700} sx={{ color: TEAL, letterSpacing: 1 }}>Components</Typography>
          <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mb: 2 }}>Click to add a field</Typography>
          {PALETTE.map(grp => (
            <Box key={grp.group} sx={{ mb: 2 }}>
              <Typography variant="caption" fontWeight={700} sx={{ color: 'text.disabled', textTransform: 'uppercase', fontSize: 10, letterSpacing: 0.5, display: 'block', mb: 1 }}>
                {grp.group}
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: { xs: 'row', md: 'column' }, flexWrap: { xs: 'wrap', md: 'nowrap' }, gap: 0.75 }}>
                {grp.items.map(item => (
                  <Box key={item.key} onClick={() => addField(item)}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 1.25, px: 1.5, py: 1,
                      border: '1px solid', borderColor: 'divider', borderRadius: 1.5, cursor: 'pointer',
                      transition: 'all 0.15s',
                      '&:hover': { borderColor: TEAL, bgcolor: isDark ? alpha(TEAL, 0.15) : '#e6f7f5' },
                    }}>
                    {item.icon}
                    <Typography variant="body2" sx={{ fontSize: 13, fontWeight: 500 }}>{item.label}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          ))}
        </Box>

        {/* ── CENTER: Form canvas ── */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {/* Scrollable content */}
          <Box sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
          <TextField
            value={formName} onChange={e => setFormName(e.target.value)}
            placeholder="Form Name" fullWidth
            sx={{ mb: 1.5, '& .MuiOutlinedInput-root': { bgcolor: 'background.paper', fontSize: 16, fontWeight: 600 } }}
          />
          <TextField
            value={formDesc} onChange={e => setFormDesc(e.target.value)}
            placeholder="Description (optional)" fullWidth
            sx={{ mb: 2.5, '& .MuiOutlinedInput-root': { bgcolor: 'background.paper', fontSize: 14 } }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.25 }}>
            <Typography fontWeight={700}>Form Canvas</Typography>
            <Chip label={`${fields.length} field${fields.length !== 1 ? 's' : ''}`} size="small"
              sx={{ bgcolor: fields.length ? (isDark ? alpha(TEAL, 0.15) : '#e6f7f5') : 'action.hover', color: fields.length ? (isDark ? '#4db6ac' : '#00796b') : 'text.disabled', fontWeight: 700 }} />
          </Box>

          {/* Canvas */}
          <Box sx={{ flex: 1, borderRadius: 3, bgcolor: fields.length ? 'transparent' : (isDark ? alpha(TEAL, 0.08) : '#d5f5ee'), minHeight: 200,
            border: fields.length ? 'none' : '2px dashed', borderColor: fields.length ? 'transparent' : (isDark ? alpha(TEAL, 0.4) : '#a5e8dd'), p: fields.length ? 0 : 3,
            display: 'flex', flexDirection: 'column' }}>
            {fields.length === 0 ? (
              <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: isDark ? '#4db6ac' : '#00796b' }}>
                <Box sx={{ width: 48, height: 48, borderRadius: '50%', bgcolor: 'background.paper', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 1.5, boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                  <AddIcon sx={{ color: TEAL, fontSize: 26 }} />
                </Box>
                <Typography variant="body2" sx={{ color: isDark ? '#4db6ac' : '#00897b', fontWeight: 500 }}>
                  Click a component on the left to add fields
                </Typography>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                {fields.map((field, i) => {
                  const expanded = expandedIdx === i;
                  const hasOptions = ['Dropdown','RadioButtonsGroup','CheckboxGroup'].includes(field.type);
                  return (
                    <Box key={i} sx={{ bgcolor: 'background.paper', border: '1px solid', borderRadius: 2, overflow: 'hidden',
                      borderColor: expanded ? TEAL : 'divider', transition: 'border-color 0.15s' }}>
                      {/* Field header row */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.75, py: 1.25 }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={600} noWrap>
                            {field.label} {field.required && <span style={{ color: '#ef4444' }}>*</span>}
                          </Typography>
                          <Typography variant="caption" color="text.disabled">
                            {field.type}{field.inputType ? ` · ${field.inputType}` : ''}
                          </Typography>
                        </Box>
                        <Tooltip title="Settings"><IconButton size="small" onClick={() => setExpandedIdx(expanded ? null : i)} sx={{ color: expanded ? TEAL : 'text.disabled' }}><SettingsIcon fontSize="small" /></IconButton></Tooltip>
                        <Tooltip title="Move up"><span><IconButton size="small" onClick={() => move(i, -1)} disabled={i === 0}><UpIcon fontSize="small" /></IconButton></span></Tooltip>
                        <Tooltip title="Move down"><span><IconButton size="small" onClick={() => move(i, 1)} disabled={i === fields.length - 1}><DownIcon fontSize="small" /></IconButton></span></Tooltip>
                        <Tooltip title="Duplicate"><IconButton size="small" onClick={() => duplicateField(i)}><CopyIcon fontSize="small" /></IconButton></Tooltip>
                        <Tooltip title="Delete"><IconButton size="small" onClick={() => deleteField(i)} sx={{ color: '#ef5350' }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                      </Box>

                      {/* Settings */}
                      <Collapse in={expanded}>
                        <Divider />
                        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.75, bgcolor: 'action.hover' }}>
                          <TextField label="Field Label" size="small" value={field.label}
                            onChange={e => updateField(i, { label: e.target.value })} fullWidth />
                          <TextField label="Field Name (snake_case)" size="small" value={field.name}
                            onChange={e => updateField(i, { name: e.target.value })} fullWidth
                            helperText="Auto-formatted on save" />
                          <TextField label="Placeholder / Helper text" size="small" value={field.placeholder || ''}
                            onChange={e => updateField(i, { placeholder: e.target.value })} fullWidth />
                          {/* Options editor */}
                          {hasOptions && (
                            <Box>
                              <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>OPTIONS</Typography>
                              {(field.options || []).map((opt, oi) => (
                                <Box key={oi} sx={{ display: 'flex', gap: 1, mb: 0.75 }}>
                                  <TextField size="small" value={opt} fullWidth
                                    onChange={e => {
                                      const opts = [...(field.options || [])]; opts[oi] = e.target.value;
                                      updateField(i, { options: opts });
                                    }} />
                                  <IconButton size="small" onClick={() => updateField(i, { options: (field.options || []).filter((_, x) => x !== oi) })} sx={{ color: '#ef5350' }}>
                                    <DeleteIcon fontSize="small" />
                                  </IconButton>
                                </Box>
                              ))}
                              <Button size="small" startIcon={<AddIcon />} onClick={() => updateField(i, { options: [...(field.options || []), `Option ${(field.options?.length || 0) + 1}`] })}
                                sx={{ textTransform: 'none', color: TEAL }}>
                                Add Option
                              </Button>
                            </Box>
                          )}
                          {/* Required toggle */}
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Chip
                              label={field.required ? 'Required' : 'Optional'}
                              size="small"
                              onClick={() => updateField(i, { required: !field.required })}
                              sx={{ cursor: 'pointer', bgcolor: field.required ? (isDark ? alpha(TEAL, 0.15) : '#e6f7f5') : 'action.hover', color: field.required ? (isDark ? '#4db6ac' : '#00796b') : 'text.secondary', fontWeight: 700 }}
                            />
                            <Typography variant="caption" color="text.disabled">Click to toggle</Typography>
                          </Box>
                        </Box>
                      </Collapse>
                    </Box>
                  );
                })}
              </Box>
            )}
          </Box>
          </Box>
          {/* End scrollable content */}

          {/* Fixed footer with Create/Update button */}
          <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', flexShrink: 0 }}>
            <Button
              fullWidth variant="contained" onClick={handleSubmit} disabled={loading || !formName.trim() || fields.length === 0}
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <AddIcon />}
              sx={{ py: 1.5, borderRadius: 2, bgcolor: TEAL, textTransform: 'none', fontWeight: 700, fontSize: 15,
                boxShadow: 'none', '&:hover': { bgcolor: '#00a894', boxShadow: 'none' },
                '&.Mui-disabled': { bgcolor: 'action.disabledBackground', color: 'text.disabled' } }}
            >
              {loading ? 'Saving…' : form ? 'Update Form' : 'Create Form'}
            </Button>
          </Box>
        </Box>

        {/* ── RIGHT: Live preview ── */}
        <Box sx={{ width: { xs: '100%', md: 400 }, flexShrink: 0, bgcolor: isDark ? '#111b21' : '#f0f2f5', borderLeft: { md: '1px solid' }, borderTop: { xs: '1px solid', md: 'none' }, borderColor: 'divider', overflowY: 'auto' }}>
          <WhatsAppPreview formName={formName} formDescription={formDesc} fields={fields} />
        </Box>
      </Box>
    </Dialog>
  );
};

export default FormBuilderEnhanced;
