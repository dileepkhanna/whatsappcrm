import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Box,
  Chip,
  IconButton,
  InputAdornment,
  Popover,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Close as CloseIcon,
  ContentCopy as DuplicateIcon,
  DeleteOutlined as DeleteIcon,
  Edit as EditIcon,
  Search as SearchIcon,
  ChevronLeft as CollapseIcon,
  DragIndicator as DragIcon,
} from '@mui/icons-material';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  NodeToolbar,
  Position,
  useNodeId,
  useReactFlow,
  useStore,
} from 'reactflow';
import type { EdgeProps } from 'reactflow';
import { handleLabel } from './flowUtils';

// ── Builder actions shared with node cards ──────────────────────────────────
export type BuilderActions = {
  editNode: (id: string) => void;
  duplicateNode: (id: string) => void;
  deleteNode: (id: string) => void;
};
export const BuilderActionsContext = createContext<BuilderActions | null>(null);

// Floating toolbar above the selected node (edit / duplicate / delete).
export const NodeQuickBar = ({ deletable = true }: { deletable?: boolean }) => {
  const id = useNodeId();
  const actions = useContext(BuilderActionsContext);
  if (!id || !actions) return null;
  const btn = { width: 28, height: 28, color: 'text.secondary' } as const;
  return (
    <NodeToolbar position={Position.Top} offset={8}>
      <Box
        sx={{
          display: 'flex',
          gap: 0.25,
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '10px',
          boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
          p: 0.25,
        }}
      >
        <Tooltip title="Edit (double-click)">
          <IconButton size="small" sx={btn} onClick={() => actions.editNode(id)}>
            <EditIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        {deletable && (
          <>
            <Tooltip title="Duplicate (Ctrl+D)">
              <IconButton size="small" sx={btn} onClick={() => actions.duplicateNode(id)}>
                <DuplicateIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete (Del)">
              <IconButton size="small" sx={{ ...btn, '&:hover': { color: '#dc2626', bgcolor: '#fee2e2' } }} onClick={() => actions.deleteNode(id)}>
                <DeleteIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </>
        )}
      </Box>
    </NodeToolbar>
  );
};

// ── Edge with arrow, branch label and delete button ─────────────────────────
export const EDGE_COLOR = '#94a3b8';
export const EDGE_ACTIVE = '#008069';

export const FlowEdge = ({
  id,
  source,
  sourceHandleId,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  selected,
  animated,
}: EdgeProps) => {
  const { setEdges } = useReactFlow();
  const sourceNode = useStore((s) => s.nodeInternals.get(source));
  const label = handleLabel(sourceNode, sourceHandleId);
  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 14,
  });
  const color = selected || animated ? EDGE_ACTIVE : EDGE_COLOR;

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        interactionWidth={24}
        style={{
          stroke: color,
          strokeWidth: selected ? 2.75 : 2,
          strokeDasharray: animated ? '6 4' : undefined,
          animation: animated ? 'wacrm-dash 0.6s linear infinite' : undefined,
        }}
      />
      {(label || selected) && (
        <EdgeLabelRenderer>
          <Box
            className="nodrag nopan"
            sx={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
              display: 'flex',
              alignItems: 'center',
              gap: 0.25,
            }}
          >
            {label && (
              <Box
                sx={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  px: 0.9,
                  py: 0.2,
                  borderRadius: '999px',
                  bgcolor: 'background.paper',
                  border: '1px solid',
                  borderColor: selected ? EDGE_ACTIVE : 'divider',
                  color: selected ? EDGE_ACTIVE : 'text.secondary',
                  maxWidth: 140,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {label}
              </Box>
            )}
            {selected && (
              <Tooltip title="Remove connection">
                <IconButton
                  size="small"
                  onClick={() => setEdges((eds) => eds.filter((e) => e.id !== id))}
                  sx={{
                    width: 20,
                    height: 20,
                    bgcolor: '#dc2626',
                    color: '#fff',
                    '&:hover': { bgcolor: '#b91c1c' },
                  }}
                >
                  <CloseIcon sx={{ fontSize: 13 }} />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        </EdgeLabelRenderer>
      )}
    </>
  );
};

export const edgeTypes = { flow: FlowEdge };

// ── Palette data ─────────────────────────────────────────────────────────────
export type PaletteItem = { type: string; name: string; description: string; icon: ReactNode; color: string; category: string };
export type PaletteCategory = { id: string; label: string };

export const DND_MIME = 'application/wacrm-node';

const matchesQuery = (n: PaletteItem, q: string) =>
  !q || n.name.toLowerCase().includes(q) || n.description.toLowerCase().includes(q) || n.type.toLowerCase().includes(q);

const PaletteRow = ({ item, onPick, draggable }: { item: PaletteItem; onPick: (type: string) => void; draggable?: boolean }) => (
  <Box
    draggable={draggable}
    onDragStart={(e) => {
      e.dataTransfer.setData(DND_MIME, item.type);
      e.dataTransfer.effectAllowed = 'move';
    }}
    onClick={() => onPick(item.type)}
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      px: 1,
      py: 0.75,
      borderRadius: '9px',
      cursor: draggable ? 'grab' : 'pointer',
      border: '1px solid transparent',
      '&:hover': { bgcolor: 'action.hover', borderColor: 'divider' },
      '&:hover .drag-hint': { opacity: 1 },
      '&:active': { cursor: draggable ? 'grabbing' : 'pointer' },
    }}
  >
    <Box
      sx={{
        width: 28,
        height: 28,
        borderRadius: '8px',
        bgcolor: `${item.color}1f`,
        color: item.color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        '& svg': { fontSize: 17 },
      }}
    >
      {item.icon}
    </Box>
    <Box sx={{ minWidth: 0, flex: 1 }}>
      <Typography sx={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.25 }} noWrap>
        {item.name}
      </Typography>
      <Typography sx={{ fontSize: 10.5, color: 'text.secondary', lineHeight: 1.3 }} noWrap>
        {item.description}
      </Typography>
    </Box>
    {draggable && <DragIcon className="drag-hint" sx={{ fontSize: 16, color: 'text.disabled', opacity: 0, transition: 'opacity .15s' }} />}
  </Box>
);

const GroupedList = ({
  items,
  categories,
  query,
  onPick,
  draggable,
}: {
  items: PaletteItem[];
  categories: PaletteCategory[];
  query: string;
  onPick: (type: string) => void;
  draggable?: boolean;
}) => {
  const q = query.trim().toLowerCase();
  const groups = categories
    .map((c) => ({ ...c, items: items.filter((i) => i.category === c.id && matchesQuery(i, q)) }))
    .filter((g) => g.items.length);
  if (!groups.length) {
    return <Typography sx={{ fontSize: 12.5, color: 'text.secondary', textAlign: 'center', py: 4 }}>No steps match “{query}”</Typography>;
  }
  return (
    <>
      {groups.map((g) => (
        <Box key={g.id} sx={{ mb: 1.25 }}>
          <Typography sx={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.6px', textTransform: 'uppercase', color: 'text.secondary', px: 1, mb: 0.25 }}>
            {g.label}
          </Typography>
          {g.items.map((i) => (
            <PaletteRow key={i.type} item={i} onPick={onPick} draggable={draggable} />
          ))}
        </Box>
      ))}
    </>
  );
};

const SearchBox = ({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) => (
  <TextField
    fullWidth
    size="small"
    autoFocus={autoFocus}
    placeholder="Search steps…"
    value={value}
    onChange={(e) => onChange(e.target.value)}
    slotProps={{
      input: {
        startAdornment: (
          <InputAdornment position="start">
            <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
          </InputAdornment>
        ),
      },
    }}
    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: 'action.hover', fontSize: 13 } }}
  />
);

// Left sidebar: drag a step onto the canvas, or click to add it in view.
export const NodePalette = ({
  items,
  categories,
  onPick,
  onCollapse,
}: {
  items: PaletteItem[];
  categories: PaletteCategory[];
  onPick: (type: string) => void;
  onCollapse: () => void;
}) => {
  const [query, setQuery] = useState('');
  return (
    <Box
      sx={{
        position: 'absolute',
        top: 12,
        left: 12,
        bottom: 12,
        width: 252,
        zIndex: 15,
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '14px',
        boxShadow: '0 4px 18px rgba(0,0,0,0.08)',
        overflow: 'hidden',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1.5, pt: 1.25, pb: 0.5 }}>
        <Box>
          <Typography sx={{ fontWeight: 700, fontSize: 14 }}>Steps</Typography>
          <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Drag onto the canvas or click</Typography>
        </Box>
        <Tooltip title="Hide steps panel">
          <IconButton size="small" onClick={onCollapse}>
            <CollapseIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Tooltip>
      </Box>
      <Box sx={{ px: 1.5, py: 1 }}>
        <SearchBox value={query} onChange={setQuery} />
      </Box>
      <Box sx={{ flex: 1, overflowY: 'auto', px: 0.75, pb: 1 }}>
        <GroupedList items={items} categories={categories} query={query} onPick={onPick} draggable />
      </Box>
    </Box>
  );
};

// Popover picker: used when dragging a connection into empty space, on
// right-click, and from the "Add step" button / Ctrl+K.
export const QuickAddMenu = ({
  anchor,
  items,
  categories,
  title,
  onPick,
  onClose,
}: {
  anchor: { x: number; y: number } | null;
  items: PaletteItem[];
  categories: PaletteCategory[];
  title?: string;
  onPick: (type: string) => void;
  onClose: () => void;
}) => {
  const [query, setQuery] = useState('');
  const open = !!anchor;
  const pos = useMemo(() => (anchor ? { top: anchor.y, left: anchor.x } : undefined), [anchor]);
  return (
    <Popover
      open={open}
      onClose={() => {
        setQuery('');
        onClose();
      }}
      anchorReference="anchorPosition"
      anchorPosition={pos}
      slotProps={{ paper: { sx: { width: 300, maxHeight: 440, borderRadius: '14px', display: 'flex', flexDirection: 'column' } } }}
    >
      <Box sx={{ p: 1.25, pb: 0.75 }}>
        {title && (
          <Chip label={title} size="small" sx={{ mb: 1, height: 22, fontSize: 11, fontWeight: 600, bgcolor: '#e7f7ee', color: '#087f5b' }} />
        )}
        <SearchBox value={query} onChange={setQuery} autoFocus />
      </Box>
      <Box sx={{ overflowY: 'auto', px: 0.75, pb: 1 }}>
        <GroupedList
          items={items}
          categories={categories}
          query={query}
          onPick={(t) => {
            setQuery('');
            onPick(t);
          }}
        />
      </Box>
    </Popover>
  );
};
