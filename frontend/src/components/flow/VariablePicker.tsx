import { useState } from 'react';
import {
  Box,
  Button,
  Menu,
  MenuItem,
  ListSubheader,
  Chip,
  Tooltip,
  TextField,
  InputAdornment,
  IconButton,
} from '@mui/material';
import {
  Code as CodeIcon,
  Search as SearchIcon,
  Close as CloseIcon,
} from '@mui/icons-material';

interface Variable {
  name: string;
  description: string;
  category: string;
}

interface VariablePickerProps {
  onSelect: (variable: string) => void;
  buttonText?: string;
  size?: 'small' | 'medium' | 'large';
}

// Available variables from automation engine
const SYSTEM_VARIABLES: Variable[] = [
  // Sender Information
  { name: 'senderName', description: 'Sender\'s name', category: 'Sender Info' },
  { name: 'senderMobile', description: 'Sender\'s phone number', category: 'Sender Info' },
  { name: 'senderMessage', description: 'Original message text', category: 'Sender Info' },
  { name: 'senderEmail', description: 'Sender\'s email', category: 'Sender Info' },
  
  // Chat Information
  { name: 'chatId', description: 'Chat/Conversation ID', category: 'Chat Info' },
  { name: 'messageId', description: 'Message ID', category: 'Chat Info' },
  { name: 'chatLabel', description: 'Current chat label/tag', category: 'Chat Info' },
  
  // Flow Information
  { name: 'flowId', description: 'Current flow ID', category: 'Flow Info' },
  { name: 'flowName', description: 'Current flow name', category: 'Flow Info' },
  { name: 'currentNodeId', description: 'Current node ID', category: 'Flow Info' },
  
  // Date & Time
  { name: 'currentDate', description: 'Current date (YYYY-MM-DD)', category: 'Date & Time' },
  { name: 'currentTime', description: 'Current time (HH:MM:SS)', category: 'Date & Time' },
  { name: 'timestamp', description: 'Unix timestamp', category: 'Date & Time' },
  
  // User Session
  { name: 'sessionId', description: 'Session ID', category: 'Session' },
  { name: 'sessionData', description: 'Session data object', category: 'Session' },
  { name: 'previousResponse', description: 'Previous user response', category: 'Session' },
  
  // System
  { name: 'userName', description: 'User account name', category: 'System' },
  { name: 'userEmail', description: 'User account email', category: 'System' },
  { name: 'uid', description: 'User ID', category: 'System' },
];

export const VariablePicker = ({ onSelect, buttonText = 'Insert Variable', size = 'small' }: VariablePickerProps) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
    setSearchQuery('');
  };

  const handleSelect = (variableName: string) => {
    onSelect(variableName);
    handleClose();
  };

  // Filter variables based on search query
  const filteredVariables = searchQuery
    ? SYSTEM_VARIABLES.filter(v =>
        v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : SYSTEM_VARIABLES;

  // Group variables by category
  const groupedVariables = filteredVariables.reduce((acc, variable) => {
    if (!acc[variable.category]) {
      acc[variable.category] = [];
    }
    acc[variable.category].push(variable);
    return acc;
  }, {} as Record<string, Variable[]>);

  return (
    <>
      <Button
        size={size}
        startIcon={<CodeIcon />}
        onClick={handleClick}
        sx={{
          textTransform: 'none',
          fontSize: '11px',
          fontWeight: 500,
          color: 'text.secondary',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '4px',
          bgcolor: 'background.paper',
          '&:hover': {
            bgcolor: 'action.hover',
            borderColor: 'divider'
          }
        }}
      >
        {buttonText}
      </Button>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        sx={{
          '& .MuiPaper-root': {
            maxHeight: 500,
            width: 350,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            border: '1px solid',
            borderColor: 'divider',
          }
        }}
      >
        {/* Search Box */}
        <Box sx={{ p: 1.5, borderBottom: '1px solid', borderColor: 'divider', position: 'sticky', top: 0, bgcolor: 'background.paper', zIndex: 1 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search variables..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                </InputAdornment>
              ),
              endAdornment: searchQuery && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setSearchQuery('')}>
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </InputAdornment>
              ),
              sx: {
                fontSize: '12px',
                '& fieldset': { borderColor: 'divider' }
              }
            }}
          />
        </Box>

        {/* Info Box */}
        <Box sx={{ px: 1.5, py: 1, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="caption" sx={{ fontSize: '10px', color: 'text.secondary', display: 'block' }}>
            Variables will be replaced with actual values when the flow runs
          </Typography>
        </Box>

        {/* Variable Groups */}
        {Object.keys(groupedVariables).length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography sx={{ fontSize: '12px', color: 'text.secondary' }}>
              No variables found matching "{searchQuery}"
            </Typography>
          </Box>
        ) : (
          Object.entries(groupedVariables).map(([category, variables]) => [
            <ListSubheader
              key={`header-${category}`}
              sx={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'text.primary',
                bgcolor: 'action.hover',
                py: 0.75,
                lineHeight: '24px',
                borderBottom: '1px solid',
                borderColor: 'divider'
              }}
            >
              {category}
            </ListSubheader>,
            ...variables.map((variable) => (
              <MenuItem
                key={variable.name}
                onClick={() => handleSelect(variable.name)}
                sx={{
                  py: 1,
                  px: 1.5,
                  fontSize: '12px',
                  '&:hover': {
                    bgcolor: 'action.hover'
                  }
                }}
              >
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25 }}>
                    <Chip
                      label={`{{{${variable.name}}}}`}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '10px',
                        fontFamily: 'monospace',
                        bgcolor: '#e3f2fd',
                        color: '#1976d2',
                        fontWeight: 500,
                        '& .MuiChip-label': { px: 0.75 }
                      }}
                    />
                  </Box>
                  <Typography variant="caption" sx={{ fontSize: '10px', color: '#757575' }}>
                    {variable.description}
                  </Typography>
                </Box>
              </MenuItem>
            ))
          ])
        )}

        {/* Footer with Custom Variable Option */}
        <Box sx={{ p: 1.5, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }}>
          <Tooltip title="Type variable name manually in the format {{{variableName}}}">
            <Typography
              variant="caption"
              sx={{
                fontSize: '10px',
                color: '#1976d2',
                cursor: 'help',
                display: 'block',
                textAlign: 'center'
              }}
            >
              💡 Tip: You can also type custom variables manually
            </Typography>
          </Tooltip>
        </Box>
      </Menu>
    </>
  );
};

export default VariablePicker;
