import React, { useState } from 'react';
import {
  Button,
  Menu,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Box,
  Typography,
  Divider,
  Badge,
} from '@mui/material';
import FilterListIcon from '@mui/icons-material/FilterList';

export interface FilterOption {
  id: string;
  label: string;
  value: string | number;
}

interface FilterMenuProps {
  label?: string;
  options: FilterOption[];
  selectedValues: (string | number)[];
  onChange: (selectedValues: (string | number)[]) => void;
  multiSelect?: boolean;
}

/**
 * Dropdown filter menu component for filtering data
 * Supports single and multi-select modes
 */
export const FilterMenu: React.FC<FilterMenuProps> = ({
  label = 'Filter',
  options,
  selectedValues,
  onChange,
  multiSelect = true,
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleToggle = (value: string | number) => {
    if (multiSelect) {
      const newValues = selectedValues.includes(value)
        ? selectedValues.filter((v) => v !== value)
        : [...selectedValues, value];
      onChange(newValues);
    } else {
      onChange([value]);
      handleClose();
    }
  };

  const handleClearAll = () => {
    onChange([]);
  };

  const activeFilterCount = selectedValues.length;

  return (
    <>
      <Badge badgeContent={activeFilterCount} color="primary">
        <Button
          variant="outlined"
          startIcon={<FilterListIcon />}
          onClick={handleClick}
          size="small"
        >
          {label}
        </Button>
      </Badge>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        PaperProps={{
          elevation: 0,
          sx: {
            border: '1px solid',
            borderColor: 'divider',
            minWidth: 200,
            maxHeight: 400,
          },
        }}
      >
        <Box sx={{ px: 2, py: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle2" fontWeight={600}>
            {label}
          </Typography>
          {activeFilterCount > 0 && (
            <Button size="small" onClick={handleClearAll}>
              Clear
            </Button>
          )}
        </Box>
        <Divider />

        {options.map((option) => (
          <MenuItem
            key={option.id}
            onClick={() => handleToggle(option.value)}
            sx={{ py: 0.5 }}
          >
            {multiSelect ? (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={selectedValues.includes(option.value)}
                    size="small"
                  />
                }
                label={option.label}
                sx={{ width: '100%', m: 0 }}
              />
            ) : (
              <Typography variant="body2">{option.label}</Typography>
            )}
          </MenuItem>
        ))}

        {options.length === 0 && (
          <MenuItem disabled>
            <Typography variant="body2" color="text.secondary">
              No options available
            </Typography>
          </MenuItem>
        )}
      </Menu>
    </>
  );
};
