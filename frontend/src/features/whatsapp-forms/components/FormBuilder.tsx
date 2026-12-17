import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  Button,
  TextField,
  Box,
  Typography,
  CircularProgress,
  AppBar,
  Toolbar,
  IconButton,
  Menu,
  MenuItem as MenuOption,
  Tooltip,
  Fab,
} from '@mui/material';
import {
  Close as CloseIcon,
  Add as AddIcon,
  Save as SaveIcon,
  Smartphone as PhoneIcon,
  ViewModule as GridIcon,
} from '@mui/icons-material';
import { waFormsAPI, FormField, WhatsAppForm } from '../../../api/waforms.service';
import toast from 'react-hot-toast';
import WhatsAppPreview from './WhatsAppPreview';
import FieldCard from './FieldCard';

interface FormBuilderProps {
  open: boolean;
  onClose: () => void;
  form: WhatsAppForm | null;
  onSuccess: () => void;
}

const fieldTypeTemplates = [
  { value: 'TextInput', label: 'Text Input', icon: '📝', color: '#2196f3' },
  { value: 'TextArea', label: 'Text Area', icon: '📄', color: '#00bcd4' },
  { value: 'Dropdown', label: 'Dropdown', icon: '📋', color: '#9c27b0' },
  { value: 'RadioButtonsGroup', label: 'Radio Buttons', icon: '🔘', color: '#ff9800' },
  { value: 'CheckboxGroup', label: 'Checkboxes', icon: '☑️', color: '#4caf50' },
  { value: 'DatePicker', label: 'Date Picker', icon: '📅', color: '#f44336' },
];

const FormBuilder = ({ open, onClose, form, onSuccess }: FormBuilderProps) => {
  const [loading, setLoading] = useState(false);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [fields, setFields] = useState<FormField[]>([]);
  const [showPreview, setShowPreview] = useState(true);
  const [addMenuAnchor, setAddMenuAnchor] = useState<null | HTMLElement>(null);

  // Load form data when editing
  useEffect(() => {
    if (form) {
      setFormName(form.name);
      setFormDescription(form.description || '');
      setFields(form.fields || []);
    } else {
      // Reset for new form
      setFormName('');
      setFormDescription('');
      setFields([]);
    }
  }, [form, open]);

  // Add new field from template
  const handleAddFieldFromTemplate = (type: string) => {
    const newField: FormField = {
      name: `field_${fields.length + 1}`,
      label: `New ${type}`,
      type: type as any,
      required: true,
      inputType: type === 'TextInput' ? 'text' : undefined,
      options: ['Dropdown', 'RadioButtonsGroup', 'CheckboxGroup'].includes(type) ? ['Option 1', 'Option 2'] : undefined,
    };
    setFields([...fields, newField]);
    setAddMenuAnchor(null);
    toast.success('Field added! Configure it below.');
  };

  // Update field
  const handleUpdateField = (index: number, updates: Partial<FormField>) => {
    const newFields = [...fields];
    newFields[index] = { ...newFields[index], ...updates };
    setFields(newFields);
  };

  // Delete field
  const handleDeleteField = (index: number) => {
    if (confirm('Delete this field?')) {
      setFields(fields.filter((_, i) => i !== index));
      toast.success('Field deleted');
    }
  };

  // Duplicate field
  const handleDuplicateField = (index: number) => {
    const fieldToDuplicate = { ...fields[index] };
    fieldToDuplicate.name = `${fieldToDuplicate.name}_copy`;
    fieldToDuplicate.label = `${fieldToDuplicate.label} (Copy)`;
    const newFields = [...fields];
    newFields.splice(index + 1, 0, fieldToDuplicate);
    setFields(newFields);
    toast.success('Field duplicated');
  };

  // Move field up
  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newFields = [...fields];
    [newFields[index - 1], newFields[index]] = [newFields[index], newFields[index - 1]];
    setFields(newFields);
  };

  // Move field down
  const handleMoveDown = (index: number) => {
    if (index === fields.length - 1) return;
    const newFields = [...fields];
    [newFields[index], newFields[index + 1]] = [newFields[index + 1], newFields[index]];
    setFields(newFields);
  };

  // Submit form
  const handleSubmit = async () => {
    // Validation
    if (!formName.trim()) {
      toast('Please enter a form name', { icon: '⚠️' });
      return;
    }

    if (fields.length === 0) {
      toast('Please add at least one field', { icon: '⚠️' });
      return;
    }

    // Validate field names (should be snake_case)
    const invalidFields = fields.filter(f => !f.name.match(/^[a-z_][a-z0-9_]*$/));
    if (invalidFields.length > 0) {
      toast('Field names should be in snake_case format (e.g., full_name, email_address)', { icon: '⚠️' });
      return;
    }

    // Validate fields with options
    const optionFields = fields.filter(f => 
      ['Dropdown', 'RadioButtonsGroup', 'CheckboxGroup'].includes(f.type)
    );
    const missingOptions = optionFields.filter(f => !f.options || f.options.length === 0);
    if (missingOptions.length > 0) {
      toast(`Please add options for: ${missingOptions.map(f => f.label).join(', ')}`, { icon: '⚠️' });
      return;
    }

    try {
      setLoading(true);

      const payload = {
        name: formName,
        description: formDescription,
        fields,
      };

      let response;
      if (form?.id) {
        // Update existing form
        response = await waFormsAPI.updateForm({ id: form.id, ...payload });
      } else {
        // Create new form
        response = await waFormsAPI.createForm(payload);
      }

      if (response.data.success) {
        toast.success(response.data.msg);
        onSuccess();
      } else {
        toast(response.data.msg, { icon: '❌' });
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.msg || 'Failed to save form';
      toast(errorMsg, { icon: '❌' });
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {form ? 'Edit Form' : 'Create New Form'}
      </DialogTitle>

      <DialogContent dividers>
        <Box display="flex" flexDirection="column" gap={3}>
          {/* Form Name */}
          <TextField
            label="Form Name"
            fullWidth
            required
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            placeholder="e.g., Contact Form, Lead Form"
          />

          {/* Form Description */}
          <TextField
            label="Description"
            fullWidth
            multiline
            rows={2}
            value={formDescription}
            onChange={(e) => setFormDescription(e.target.value)}
            placeholder="A brief description shown to users"
          />

          <Divider />

          {/* Fields Section */}
          <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6">Form Fields</Typography>
              <Button
                size="small"
                startIcon={<AddIcon />}
                onClick={handleAddField}
                variant="outlined"
              >
                Add Field
              </Button>
            </Box>

            {fields.length === 0 ? (
              <Box
                sx={{
                  border: '2px dashed',
                  borderColor: 'divider',
                  borderRadius: 2,
                  p: 4,
                  textAlign: 'center',
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  No fields yet. Click "Add Field" to create your first field.
                </Typography>
              </Box>
            ) : (
              <Box display="flex" flexDirection="column" gap={2}>
                {fields.map((field, index) => (
                  <Box
                    key={index}
                    sx={{
                      border: 1,
                      borderColor: 'divider',
                      borderRadius: 2,
                      p: 2,
                    }}
                  >
                    <Box display="flex" gap={2} mb={2} alignItems="start">
                      {/* Field Name */}
                      <TextField
                        label="Field Name (snake_case)"
                        size="small"
                        fullWidth
                        value={field.name}
                        onChange={(e) =>
                          handleUpdateField(index, { name: e.target.value.toLowerCase().replace(/\s+/g, '_') })
                        }
                        placeholder="e.g., full_name"
                      />

                      {/* Field Label */}
                      <TextField
                        label="Label"
                        size="small"
                        fullWidth
                        value={field.label}
                        onChange={(e) => handleUpdateField(index, { label: e.target.value })}
                        placeholder="e.g., Full Name"
                      />

                      {/* Field Type */}
                      <FormControl size="small" sx={{ minWidth: 150 }}>
                        <InputLabel>Type</InputLabel>
                        <Select
                          value={field.type}
                          onChange={(e) =>
                            handleUpdateField(index, { type: e.target.value as any })
                          }
                          label="Type"
                        >
                          {fieldTypes.map((type) => (
                            <MenuItem key={type.value} value={type.value}>
                              {type.label}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      {/* Delete Button */}
                      <IconButton
                        color="error"
                        onClick={() => handleDeleteField(index)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Box>

                    <Box display="flex" gap={2} flexWrap="wrap">
                      {/* Input Type (for TextInput only) */}
                      {field.type === 'TextInput' && (
                        <FormControl size="small" sx={{ minWidth: 120 }}>
                          <InputLabel>Input Type</InputLabel>
                          <Select
                            value={field.inputType || 'text'}
                            onChange={(e) =>
                              handleUpdateField(index, { inputType: e.target.value as any })
                            }
                            label="Input Type"
                          >
                            {inputTypes.map((type) => (
                              <MenuItem key={type.value} value={type.value}>
                                {type.label}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}

                      {/* Placeholder */}
                      {(field.type === 'TextInput' || field.type === 'TextArea') && (
                        <TextField
                          label="Placeholder"
                          size="small"
                          value={field.placeholder || ''}
                          onChange={(e) =>
                            handleUpdateField(index, { placeholder: e.target.value })
                          }
                          sx={{ flex: 1, minWidth: 200 }}
                        />
                      )}

                      {/* Required Toggle */}
                      <FormControlLabel
                        control={
                          <Switch
                            checked={field.required !== false}
                            onChange={(e) =>
                              handleUpdateField(index, { required: e.target.checked })
                            }
                          />
                        }
                        label="Required"
                      />
                    </Box>

                    {/* Options (for Dropdown, Radio, Checkbox) */}
                    {['Dropdown', 'RadioButtonsGroup', 'CheckboxGroup'].includes(field.type) && (
                      <Box mt={2}>
                        <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                          <Typography variant="body2" fontWeight="bold">
                            Options
                          </Typography>
                          <Button
                            size="small"
                            onClick={() => handleAddOption(index)}
                          >
                            + Add Option
                          </Button>
                        </Box>
                        <Box display="flex" flexDirection="column" gap={1}>
                          {(field.options || []).map((option, optIndex) => (
                            <Box key={optIndex} display="flex" gap={1}>
                              <TextField
                                size="small"
                                fullWidth
                                value={option}
                                onChange={(e) =>
                                  handleUpdateOption(index, optIndex, e.target.value)
                                }
                                placeholder={`Option ${optIndex + 1}`}
                              />
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => handleDeleteOption(index, optIndex)}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Box>
                          ))}
                        </Box>
                      </Box>
                    )}
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading}
          startIcon={loading && <CircularProgress size={20} />}
        >
          {loading ? 'Saving...' : form ? 'Update Form' : 'Create Form'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FormBuilder;
