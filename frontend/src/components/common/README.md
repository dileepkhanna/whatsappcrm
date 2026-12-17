# Common Components

This directory contains reusable UI components used throughout the application.

## Components

### LoadingButton
Button component with loading state indicator.

```tsx
import { LoadingButton } from '@/components/common';

<LoadingButton
  loading={isLoading}
  loadingText="Saving..."
  onClick={handleSave}
>
  Save
</LoadingButton>
```

### SkeletonLoader
Content placeholder during loading with multiple variants.

```tsx
import { SkeletonLoader } from '@/components/common';

<SkeletonLoader variant="card" count={3} />
<SkeletonLoader variant="table" count={5} />
<SkeletonLoader variant="list" count={3} />
```

### ErrorBoundary
Catches and displays component errors gracefully.

```tsx
import { ErrorBoundary } from '@/components/common';

<ErrorBoundary>
  <YourComponent />
</ErrorBoundary>
```

### Toast
Notification toast wrapper for react-hot-toast.

```tsx
import { showToast, ToastProvider } from '@/components/common';

// In your root component
<ToastProvider />

// In your components
showToast.success('Operation completed!');
showToast.error('Something went wrong');
showToast.info({ title: 'Info', message: 'Details here' });
showToast.warning('Please review');
```

### ConfirmDialog
Confirmation dialog for user actions.

```tsx
import { ConfirmDialog } from '@/components/common';

<ConfirmDialog
  open={isOpen}
  title="Delete Item"
  message="Are you sure you want to delete this item?"
  confirmText="Delete"
  confirmColor="error"
  onConfirm={handleDelete}
  onCancel={handleCancel}
  showWarningIcon
/>
```

### EmptyState
Empty state illustration for no data scenarios.

```tsx
import { EmptyState } from '@/components/common';
import AddIcon from '@mui/icons-material/Add';

<EmptyState
  icon={<AddIcon />}
  title="No items found"
  description="Create your first item to get started"
  actionLabel="Create Item"
  onAction={handleCreate}
/>
```

### SearchBar
Reusable search input with debounce.

```tsx
import { SearchBar } from '@/components/common';

<SearchBar
  onSearch={handleSearch}
  debounceMs={300}
  placeholder="Search contacts..."
/>
```

### FilterMenu
Dropdown filter menu with multi-select support.

```tsx
import { FilterMenu } from '@/components/common';

<FilterMenu
  label="Status"
  options={[
    { id: '1', label: 'Active', value: 'active' },
    { id: '2', label: 'Inactive', value: 'inactive' },
  ]}
  selectedValues={selectedFilters}
  onChange={setSelectedFilters}
  multiSelect
/>
```

### DataTable
Enhanced MUI DataGrid wrapper.

```tsx
import { DataTable } from '@/components/common';
import { GridColDef } from '@mui/x-data-grid';

const columns: GridColDef[] = [
  { field: 'id', headerName: 'ID', width: 90 },
  { field: 'name', headerName: 'Name', width: 150 },
];

<DataTable
  rows={data}
  columns={columns}
  loading={isLoading}
  pageSize={10}
  showToolbar
/>
```

### ResponsiveDialog
Full-screen on mobile, modal on desktop.

```tsx
import { ResponsiveDialog } from '@/components/common';
import { Button } from '@mui/material';

<ResponsiveDialog
  open={isOpen}
  onClose={handleClose}
  title="Dialog Title"
  actions={
    <>
      <Button onClick={handleClose}>Cancel</Button>
      <Button variant="contained" onClick={handleSave}>
        Save
      </Button>
    </>
  }
>
  <p>Dialog content goes here</p>
</ResponsiveDialog>
```

## Design Guidelines

- All components follow Material-UI design system
- Components are responsive across mobile, tablet, and desktop
- TypeScript strict mode compliant
- Consistent spacing and styling using MUI theme
- Accessibility features included (ARIA labels, keyboard navigation)

## Requirements Mapping

These components support the following requirements:
- **FR-8.1**: User Settings (LoadingButton, Toast, ResponsiveDialog)
- **FR-8.2**: WhatsApp Connection Settings (All components for settings UI)
- **NFR-4**: Maintainability (Reusable, well-documented components)
