import React from 'react';
import {
  DataGrid,
  DataGridProps,
  GridToolbar,
  GridColDef,
  GridPaginationModel,
} from '@mui/x-data-grid';
import { Box, Paper } from '@mui/material';

interface DataTableProps extends Omit<DataGridProps, 'rows' | 'columns'> {
  rows: any[];
  columns: GridColDef[];
  loading?: boolean;
  pageSize?: number;
  showToolbar?: boolean;
  onPaginationChange?: (model: GridPaginationModel) => void;
}

/**
 * Enhanced DataGrid wrapper with consistent styling and configuration
 * Provides a standardized table component across the application
 */
export const DataTable: React.FC<DataTableProps> = ({
  rows,
  columns,
  loading = false,
  pageSize = 10,
  showToolbar = true,
  onPaginationChange,
  ...dataGridProps
}) => {
  return (
    <Paper
      elevation={0}
      sx={{
        height: 600,
        width: '100%',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <DataGrid
        rows={rows}
        columns={columns}
        loading={loading}
        initialState={{
          pagination: {
            paginationModel: {
              pageSize: pageSize,
            },
          },
        }}
        pageSizeOptions={[5, 10, 25, 50, 100]}
        checkboxSelection={dataGridProps.checkboxSelection !== undefined ? dataGridProps.checkboxSelection : true}
        disableRowSelectionOnClick
        slots={{
          toolbar: showToolbar ? GridToolbar : undefined,
          ...dataGridProps.slots,
        }}
        slotProps={{
          toolbar: {
            showQuickFilter: true,
            quickFilterProps: { debounceMs: 500 },
          },
          ...dataGridProps.slotProps,
        }}
        onPaginationModelChange={onPaginationChange}
        sx={{
          border: 'none',
          '& .MuiDataGrid-cell': {
            borderColor: 'divider',
          },
          '& .MuiDataGrid-columnHeaders': {
            backgroundColor: 'action.hover',
            borderBottom: '2px solid',
            borderColor: 'divider',
          },
          '& .MuiDataGrid-footerContainer': {
            borderTop: '2px solid',
            borderColor: 'divider',
          },
          ...dataGridProps.sx,
        }}
        {...dataGridProps}
      />
    </Paper>
  );
};
