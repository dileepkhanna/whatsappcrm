import React, { useState, useEffect } from 'react';
import { TextField, TextFieldProps, InputAdornment, IconButton } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';

interface SearchBarProps extends Omit<TextFieldProps, 'onChange'> {
  onSearch: (value: string) => void;
  debounceMs?: number;
  showClearButton?: boolean;
}

/**
 * Reusable search input component with debounce
 * Optimizes search performance by delaying API calls
 */
export const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  debounceMs = 300,
  showClearButton = true,
  placeholder = 'Search...',
  ...textFieldProps
}) => {
  const [value, setValue] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(value);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [value, debounceMs, onSearch]);

  const handleClear = () => {
    setValue('');
    onSearch('');
  };

  return (
    <TextField
      {...textFieldProps}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      placeholder={placeholder}
      size="small"
      fullWidth
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon color="action" />
            </InputAdornment>
          ),
          endAdornment: showClearButton && value ? (
            <InputAdornment position="end">
              <IconButton
                size="small"
                onClick={handleClear}
                edge="end"
                aria-label="clear search"
              >
                <ClearIcon />
              </IconButton>
            </InputAdornment>
          ) : null,
        },
      }}
    />
  );
};
