import { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  IconButton,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Switch,
  FormControlLabel,
  Button,
  Collapse,
  Chip,
  Typography,
} from '@mui/material';
import {
  DragIndicator as DragIcon,
  Delete as DeleteIcon,
  ExpandMore as ExpandIcon,
  ExpandLess as CollapseIcon,
  ContentCopy as DuplicateIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { FormField } from '../../../api/waforms.service';

interface FieldCardProps {
  field: FormField;
  index: number;
  onUpdate: (index: number, updates: Partial<FormField>) => void;
  onDelete: (index: number) => void;
  onDuplicate: (index: number) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  isFirst: boolean;
  isLast: boolean;
}

const fieldTypes = [
  { value: 'TextInput', label: 'Text Input', icon: '📝' },
  { value: 'TextArea', label: 'Text Area', icon: '📄' },
  { value: 'Dropdown', label: 'Dropdown', icon: '📋' },
  { value: 'RadioButtonsGroup', label: 'Radio Buttons', icon: '🔘' },
  { value: 'CheckboxGroup', label: 'Checkboxes', icon: '☑️' },
  { value: 'DatePicker', label: 'Date Picker', icon: '📅' },
];

const inputTypes = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'password', label: 'Password' },
];

const FieldCard = ({
  field,
  index,
  onUpdate,
  onDelete,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: FieldCardProps) => {
  const [expanded, setExpanded] = useState(true);
  const [newOption, setNewOption] = useState('');

  const fieldTypeInfo = fieldTypes.find(t => t.value === field.type);
  const needsOptions = ['Dropdown', 'RadioButtonsGroup', 'CheckboxGroup'].includes(field.type);

  const handleAddOption = () => {
    if (!newOption.trim()) return;
    const currentOptions = field.options || [];
    onUpdate(index, { options: [...currentOptions, newOption.trim()] });
    setNewOption('');
  };

  const handleDeleteOption = (optionIndex: number) => {
    const newOptions = (field.options || []).filter((_, i) => i !== optionIndex);
    onUpdate(index, { options: newOptions });
  };

  const handleUpdateOption = (optionIndex: number, value: string) => {
    const newOptions = [...(field.options || [])];
    newOptions[optionIndex] = value;
    onUpdate(index, { options: newOptions });
  };

  return (
    <Card
      sx={{
        mb: 2,
        border: '2px solid',
        borderColor: expanded ? 'primary.main' : 'divider',
        transition: 'all 0.2s',
        '&:hover': {
          boxShadow: 4,
          borderColor: 'primary.light',
        },
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          p: 1.5,
          bgcolor: expanded ? 'primary.50' : 'grey.50',
          borderBottom: expanded ? '1px solid' : 'none',
          borderColor: 'divider',
          cursor: 'pointer',
        }}
        onClick={() => setExpanded(!expanded)}
      >
        {/* Drag Handle */}
        <DragIcon sx={{ color: 'text.secondary', cursor: 'grab' }} />

        {/* Field Icon & Type */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flex: 1,
          }}
        >
          <Typography sx={{ fontSize: '20px' }}>{fieldTypeInfo?.icon}</Typography>
          <Box>
            <Typography variant="subtitle2" fontWeight={600}>
              {field.label || 'Unnamed Field'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {fieldTypeInfo?.label}
              {field.required && ' • Required'}
            </Typography>
          </Box>
        </Box>

        {/* Field Name Badge */}
        <Chip
          label={field.name}
          size="small"
          sx={{
            fontFamily: 'monospace',
            fontSize: '11px',
            bgcolor: 'background.paper',
          }}
        />

        {/* Actions */}
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate(index);
            }}
            title="Duplicate field"
          >
            <DuplicateIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(index);
            }}
            color="error"
            title="Delete field"
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
          <IconButton size="small">
            {expanded ? <CollapseIcon /> : <ExpandIcon />}
          </IconButton>
        </Box>
      </Box>

      {/* Expanded Content */}
      <Collapse in={expanded}>
        <CardContent sx={{ pt: 2 }}>
          <Box display="flex" flexDirection="column" gap={2.5}>
            {/* Row 1: Field Name & Label */}
            <Box display="flex" gap={2}>
              <TextField
                label="Field Name (ID)"
                size="small"
                fullWidth
                value={field.name}
                onChange={(e) =>
                  onUpdate(index, { name: e.target.value.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') })
                }
                placeholder="e.g., full_name"
                helperText="Use snake_case (letters, numbers, underscores only)"
                InputProps={{
                  style: { fontFamily: 'monospace' },
                }}
              />
              <TextField
                label="Label (Display Text)"
                size="small"
                fullWidth
                value={field.label}
                onChange={(e) => onUpdate(index, { label: e.target.value })}
                placeholder="e.g., Full Name"
                helperText="What users see"
              />
            </Box>

            {/* Row 2: Type & Input Type / Required */}
            <Box display="flex" gap={2} alignItems="flex-start" flexWrap="wrap">
              <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 200 }, flex: { sm: 1 } }}>
                <InputLabel>Field Type</InputLabel>
                <Select
                  value={field.type}
                  onChange={(e) =>
                    onUpdate(index, { type: e.target.value as any })
                  }
                  label="Field Type"
                >
                  {fieldTypes.map((type) => (
                    <MenuItem key={type.value} value={type.value}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <span>{type.icon}</span>
                        <span>{type.label}</span>
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {field.type === 'TextInput' && (
                <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 150 }, flex: { sm: 1 } }}>
                  <InputLabel>Input Type</InputLabel>
                  <Select
                    value={field.inputType || 'text'}
                    onChange={(e) =>
                      onUpdate(index, { inputType: e.target.value as any })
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

              <FormControlLabel
                control={
                  <Switch
                    checked={field.required !== false}
                    onChange={(e) =>
                      onUpdate(index, { required: e.target.checked })
                    }
                    color="primary"
                  />
                }
                label="Required"
                sx={{ ml: 'auto' }}
              />
            </Box>

            {/* Placeholder (for TextInput and TextArea) */}
            {(field.type === 'TextInput' || field.type === 'TextArea') && (
              <TextField
                label="Placeholder Text (Optional)"
                size="small"
                fullWidth
                value={field.placeholder || ''}
                onChange={(e) =>
                  onUpdate(index, { placeholder: e.target.value })
                }
                placeholder="e.g., Enter your full name"
                helperText="Hint text shown in empty field"
              />
            )}

            {/* Options (for Dropdown, Radio, Checkbox) */}
            {needsOptions && (
              <Box>
                <Typography variant="subtitle2" gutterBottom fontWeight={600}>
                  Options {field.options && field.options.length > 0 && `(${field.options.length})`}
                </Typography>

                {/* Existing Options */}
                <Box display="flex" flexDirection="column" gap={1} mb={1.5}>
                  {(field.options || []).map((option, optIndex) => (
                    <Box key={optIndex} display="flex" gap={1}>
                      <Chip
                        label={`${optIndex + 1}.`}
                        size="small"
                        sx={{ width: 35, bgcolor: 'primary.100' }}
                      />
                      <TextField
                        size="small"
                        fullWidth
                        value={option}
                        onChange={(e) =>
                          handleUpdateOption(optIndex, e.target.value)
                        }
                        placeholder={`Option ${optIndex + 1}`}
                      />
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteOption(optIndex)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                </Box>

                {/* Add New Option */}
                <Box display="flex" gap={1}>
                  <TextField
                    size="small"
                    fullWidth
                    value={newOption}
                    onChange={(e) => setNewOption(e.target.value)}
                    placeholder="Type new option..."
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddOption();
                      }
                    }}
                  />
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={handleAddOption}
                    disabled={!newOption.trim()}
                  >
                    Add
                  </Button>
                </Box>

                {(!field.options || field.options.length === 0) && (
                  <Typography variant="caption" color="error" sx={{ mt: 0.5, display: 'block' }}>
                    ⚠️ At least one option is required for this field type
                  </Typography>
                )}
              </Box>
            )}

            {/* Move Buttons */}
            <Box display="flex" gap={1} justifyContent="flex-end" pt={1} borderTop="1px solid" borderColor="divider">
              <Button
                size="small"
                variant="outlined"
                onClick={() => onMoveUp(index)}
                disabled={isFirst}
              >
                ↑ Move Up
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => onMoveDown(index)}
                disabled={isLast}
              >
                Move Down ↓
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Collapse>
    </Card>
  );
};

export default FieldCard;
