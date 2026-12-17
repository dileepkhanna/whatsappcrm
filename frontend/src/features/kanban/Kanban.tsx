import { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, TextField, InputAdornment, Button, Avatar, Chip, Stack,
  Card, CardContent, Menu, MenuItem, Dialog, DialogTitle, DialogContent,
  DialogActions, IconButton, CircularProgress, Tooltip,
} from '@mui/material';
import {
  Search as SearchIcon, Label as LabelIcon, Add as AddIcon,
  ViewKanban as KanbanIcon, Circle as CircleIcon, Delete as DeleteIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  DndContext, DragOverlay, closestCorners, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import toast from 'react-hot-toast';
import { kanbanAPI } from '../../api/kanban.service';
import type { KanbanChat, KanbanLabel } from '../../api/kanban.service';
import KanbanColumn from './components/KanbanColumn';
import type { KanbanColumnData } from './components/KanbanColumn';

const UNLABELED: KanbanColumnData = { id: 'unlabeled', title: 'Unlabeled', hex: '#9e9e9e' };

const COLOR_SWATCHES = [
  '#1976d2', '#2196f3', '#00bcd4', '#009688', '#4caf50', '#8bc34a',
  '#ff9800', '#ff5722', '#f44336', '#e91e63', '#9c27b0', '#673ab7',
];

const Kanban = () => {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  // Local, optimistic board state so drops feel instant before the server confirms.
  const [board, setBoard] = useState<Record<string, KanbanChat[]>>({});

  const [labelsMenuAnchor, setLabelsMenuAnchor] = useState<null | HTMLElement>(null);
  const [labelDialogOpen, setLabelDialogOpen] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState(COLOR_SWATCHES[0]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  // Debounce search input.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data: boardRes, isLoading, isFetching } = useQuery({
    queryKey: ['kanban-board', debouncedSearch],
    queryFn: () => kanbanAPI.getBoard({ search: debouncedSearch }),
    refetchInterval: 30000,
  });

  const labels: KanbanLabel[] = boardRes?.data?.labels || [];
  const grouped = boardRes?.data?.grouped;

  // Sync server board into local optimistic state whenever it changes.
  useEffect(() => {
    if (grouped) setBoard(grouped);
  }, [grouped]);

  // Columns = every label + the Unlabeled bucket at the end.
  const columns: KanbanColumnData[] = useMemo(
    () => [
      ...labels.map((l) => ({ id: String(l.id), title: l.title || 'Untitled', hex: l.hex || '#6366F1' })),
      UNLABELED,
    ],
    [labels],
  );

  const moveMutation = useMutation({
    mutationFn: ({ chatId, newLabelId }: { chatId: number; newLabelId: number | null }) =>
      kanbanAPI.moveCard(chatId, newLabelId, 0),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kanban-board'] }),
    onError: () => {
      toast.error('Could not move the chat');
      qc.invalidateQueries({ queryKey: ['kanban-board'] });
    },
  });

  const addLabelMutation = useMutation({
    mutationFn: (d: { title: string; hex: string }) => kanbanAPI.addTag(d),
    onSuccess: (res: any) => {
      if (res?.data?.success !== false) {
        toast.success('Label created');
        qc.invalidateQueries({ queryKey: ['kanban-board'] });
        setLabelDialogOpen(false);
        setNewLabelName('');
        setNewLabelColor(COLOR_SWATCHES[0]);
      } else {
        toast.error(res?.data?.msg || 'Failed to create label');
      }
    },
    onError: () => toast.error('Failed to create label'),
  });

  const deleteLabelMutation = useMutation({
    mutationFn: (labelId: number) => kanbanAPI.deleteTag(labelId),
    onSuccess: () => {
      toast.success('Label deleted');
      qc.invalidateQueries({ queryKey: ['kanban-board'] });
    },
    onError: () => toast.error('Failed to delete label'),
  });

  // Find which column a card currently lives in.
  const findColumnOfCard = (cardId: string): string | null => {
    for (const colId of Object.keys(board)) {
      if (board[colId]?.some((c) => String(c.id) === cardId)) return colId;
    }
    return null;
  };

  const handleDragStart = (e: any) => setActiveId(String(e.active.id));

  const handleDragEnd = (e: any) => {
    const { active, over } = e;
    setActiveId(null);
    if (!over) return;

    const cardId = String(active.id);
    const fromCol = findColumnOfCard(cardId);
    if (!fromCol) return;

    // Dropping over a column droppable gives the column id; dropping over another
    // card gives that card's id — resolve it back to its column.
    let toCol = String(over.id);
    if (!board[toCol]) {
      const resolved = findColumnOfCard(String(over.id));
      if (resolved) toCol = resolved;
    }
    if (!board[toCol] || toCol === fromCol) return;

    const card = board[fromCol].find((c) => String(c.id) === cardId);
    if (!card) return;

    // Optimistic move.
    setBoard((prev) => {
      const next = { ...prev };
      next[fromCol] = prev[fromCol].filter((c) => String(c.id) !== cardId);
      next[toCol] = [{ ...card }, ...(prev[toCol] || [])];
      return next;
    });

    const newLabelId = toCol === 'unlabeled' ? null : Number(toCol);
    moveMutation.mutate({ chatId: card.id, newLabelId });
  };

  const activeCard = activeId
    ? Object.values(board).flat().find((c) => String(c.id) === activeId)
    : undefined;

  const totalChats = Object.values(board).reduce((s, arr) => s + arr.length, 0);

  const handleAddLabel = () => {
    const title = newLabelName.trim();
    if (!title) return;
    if (title.length > 12) {
      toast.error('Label name must be 12 characters or fewer');
      return;
    }
    addLabelMutation.mutate({ title, hex: newLabelColor });
  };

  return (
    <Box sx={{ p: 3, height: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ mb: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <KanbanIcon sx={{ color: 'white', fontSize: 28 }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h5" fontWeight={700}>Kanban Board</Typography>
            <Typography variant="body2" color="text.secondary">
              Drag chats between label columns to organize your pipeline
            </Typography>
          </Box>
          {isFetching && <CircularProgress size={18} />}
          <Chip label={`${totalChats} chats`} size="small" sx={{ fontSize: '12px' }} />
        </Box>

        <Stack direction="row" spacing={2}>
          <TextField
            size="small"
            placeholder="Search chats..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 20, color: 'text.disabled' }} />
                </InputAdornment>
              ),
            }}
            sx={{ flex: 1, maxWidth: 400, '& .MuiOutlinedInput-root': { borderRadius: 2, bgcolor: 'background.paper' } }}
          />
          <Button
            variant="outlined"
            startIcon={<LabelIcon />}
            onClick={(e) => setLabelsMenuAnchor(e.currentTarget)}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Manage Labels
          </Button>
        </Stack>
      </Box>

      {/* Board */}
      <Box sx={{ flex: 1, overflow: 'auto' }}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <Box sx={{ display: 'flex', gap: 2, minHeight: '100%', pb: 2 }}>
            {columns.map((col) => (
              <KanbanColumn
                key={col.id}
                column={col}
                chats={board[col.id] || []}
                isLoading={isLoading}
              />
            ))}
          </Box>

          <DragOverlay>
            {activeCard ? (
              <Card sx={{ width: 280, cursor: 'grabbing', transform: 'rotate(3deg)', boxShadow: 6 }}>
                <CardContent sx={{ p: 1.75, '&:last-child': { pb: 1.75 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ width: 38, height: 38, bgcolor: 'primary.main' }}>
                      {activeCard.sender_name?.charAt(0).toUpperCase() || '?'}
                    </Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {activeCard.sender_name || activeCard.sender_mobile}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {activeCard.sender_mobile}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            ) : null}
          </DragOverlay>
        </DndContext>
      </Box>

      {/* Labels menu */}
      <Menu
        anchorEl={labelsMenuAnchor}
        open={Boolean(labelsMenuAnchor)}
        onClose={() => setLabelsMenuAnchor(null)}
        PaperProps={{ sx: { minWidth: 260 } }}
      >
        <MenuItem disabled sx={{ opacity: '1 !important' }}>
          <Typography variant="subtitle2" fontWeight={700}>Labels</Typography>
        </MenuItem>
        {labels.length === 0 && (
          <MenuItem disabled>
            <Typography variant="body2" color="text.secondary">No labels yet</Typography>
          </MenuItem>
        )}
        {labels.map((label) => (
          <MenuItem key={label.id} sx={{ py: 1, display: 'flex', justifyContent: 'space-between' }} disableRipple>
            <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
              <CircleIcon sx={{ fontSize: 12, color: label.hex, mr: 1.5 }} />
              <Typography variant="body2" noWrap>{label.title}</Typography>
            </Box>
            <Tooltip title="Delete label">
              <IconButton
                size="small"
                onClick={() => deleteLabelMutation.mutate(label.id)}
                disabled={deleteLabelMutation.isPending}
              >
                <DeleteIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </MenuItem>
        ))}
        <MenuItem
          onClick={() => { setLabelsMenuAnchor(null); setLabelDialogOpen(true); }}
          sx={{ borderTop: 1, borderColor: 'divider', mt: 1 }}
        >
          <AddIcon sx={{ fontSize: 18, mr: 1.5 }} />
          <Typography variant="body2" fontWeight={600}>Create New Label</Typography>
        </MenuItem>
      </Menu>

      {/* Create label dialog */}
      <Dialog open={labelDialogOpen} onClose={() => setLabelDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={700}>Create New Label</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              fullWidth
              label="Label Name"
              value={newLabelName}
              onChange={(e) => setNewLabelName(e.target.value)}
              placeholder="e.g. Lead, Won"
              helperText={`${newLabelName.length}/12`}
              inputProps={{ maxLength: 12 }}
            />
            <Box>
              <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>Label Color</Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {COLOR_SWATCHES.map((color) => (
                  <Box
                    key={color}
                    onClick={() => setNewLabelColor(color)}
                    sx={{
                      width: 40, height: 40, borderRadius: 1, bgcolor: color, cursor: 'pointer',
                      border: newLabelColor === color ? '3px solid' : '2px solid',
                      borderColor: newLabelColor === color ? 'text.primary' : 'transparent',
                      '&:hover': { transform: 'scale(1.1)' }, transition: 'all 0.2s',
                    }}
                  />
                ))}
              </Box>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLabelDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleAddLabel}
            disabled={!newLabelName.trim() || addLabelMutation.isPending}
          >
            {addLabelMutation.isPending ? 'Creating...' : 'Create Label'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Kanban;
