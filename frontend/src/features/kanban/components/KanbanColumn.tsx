import { Box, Typography, Paper, CircularProgress, Chip } from '@mui/material';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import KanbanCard from './KanbanCard';
import type { KanbanChat } from '../../../api/kanban.service';

export interface KanbanColumnData {
  id: string;   // label id as string, or "unlabeled"
  title: string;
  hex: string;
}

interface KanbanColumnProps {
  column: KanbanColumnData;
  chats: KanbanChat[];
  isLoading: boolean;
}

const KanbanColumn = ({ column, chats, isLoading }: KanbanColumnProps) => {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  return (
    <Paper
      ref={setNodeRef}
      elevation={0}
      sx={{
        minWidth: 300,
        maxWidth: 300,
        bgcolor: isOver ? 'action.hover' : 'background.default',
        border: 1,
        borderColor: isOver ? 'primary.main' : 'divider',
        borderRadius: 2,
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.2s',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 1.75,
          borderBottom: 1,
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: column.hex, flexShrink: 0 }} />
          <Typography variant="subtitle2" fontWeight={700} noWrap sx={{ fontSize: '14px' }}>
            {column.title}
          </Typography>
        </Box>
        <Chip
          label={chats.length}
          size="small"
          sx={{ height: 20, minWidth: 24, fontSize: '11px', fontWeight: 700, bgcolor: 'action.selected' }}
        />
      </Box>

      {/* Content */}
      <Box sx={{ flex: 1, p: 1.5, overflow: 'auto', minHeight: 400, maxHeight: 'calc(100vh - 260px)' }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : chats.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4, color: 'text.disabled' }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: 2,
                bgcolor: 'action.hover',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
                fontSize: 26,
              }}
            >
              📭
            </Box>
            <Typography variant="caption" display="block">
              Drop chats here
            </Typography>
          </Box>
        ) : (
          <SortableContext items={chats.map((c) => String(c.id))} strategy={verticalListSortingStrategy}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
              {chats.map((chat) => (
                <KanbanCard key={chat.id} chat={chat} />
              ))}
            </Box>
          </SortableContext>
        )}
      </Box>
    </Paper>
  );
};

export default KanbanColumn;
