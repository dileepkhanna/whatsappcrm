import { useEffect, type ReactNode } from 'react';
import {
  Box, Typography, Chip, Button, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  DialogContentText, CircularProgress, Skeleton, alpha, useTheme, type Theme,
} from '@mui/material';
import {
  Phone as PhoneIcon, LockOutlined as LockIcon, ErrorOutlined as ErrorIcon,
} from '@mui/icons-material';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../../hooks/useSocket';

export const VC_COLOR = '#0ea5e9';

/**
 * index.css centres all text under #root (`text-align: center`). The voice pages are laid out
 * left-aligned, like their dialogs and drawers, which render outside #root.
 */
export const PAGE_SX = { textAlign: 'left' } as const;

/** TextField select slotProps that show the label of the "" option (e.g. "Ask the customer on the call"). */
export const SHOW_EMPTY_OPTION = { select: { displayEmpty: true }, inputLabel: { shrink: true } };

export const LANG_LABEL: Record<string, string> = { en: 'English', te: 'Telugu' };

export const OUTCOME_LABEL: Record<string, string> = {
  interested: 'Interested',
  not_interested: 'Not interested',
  callback_requested: 'Callback requested',
  wrong_number: 'Wrong number',
  do_not_call: 'Do not call',
  no_answer: 'No answer',
  failed: 'Failed',
};

type ChipColor = 'default' | 'success' | 'error' | 'warning' | 'info' | 'primary';

// MUI's default warning (#ed6c02) and info (#0288d1) are below 4.5:1 against white.
const AA_SHADE: Partial<Record<ChipColor, string>> = { warning: '#b45309', info: '#0369a1' };

/** Keeps coloured chip text at WCAG AA contrast in light mode (dark mode palettes already pass). */
export const chipContrastSx = (color: ChipColor, variant: 'filled' | 'outlined' = 'filled') => (theme: Theme) => {
  const shade = AA_SHADE[color];
  if (!shade || theme.palette.mode !== 'light') return {};
  return variant === 'outlined' ? { color: shade, borderColor: shade } : { bgcolor: shade, color: '#fff' };
};

export const outcomeColor = (o?: string | null): ChipColor => {
  switch (o) {
    case 'interested': return 'success';
    case 'callback_requested': return 'info';
    case 'not_interested': return 'default';
    case 'do_not_call':
    case 'wrong_number':
    case 'failed': return 'error';
    case 'no_answer': return 'warning';
    default: return 'default';
  }
};

export const statusColor = (s?: string | null): ChipColor => {
  switch (s) {
    case 'completed':
    case 'done':
    case 'running': return 'success';
    case 'in-progress':
    case 'ringing':
    case 'initiated':
    case 'calling': return 'info';
    case 'paused':
    case 'retry':
    case 'busy':
    case 'no-answer': return 'warning';
    case 'failed':
    case 'canceled':
    case 'dnc': return 'error';
    default: return 'default';
  }
};

export const fmtDuration = (sec?: number | null) => {
  if (!sec) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
};

export const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleString() : '—');

/** Colour-coded status pill (works in light and dark mode). */
export const StatusChip = ({ value }: { value?: string | null }) => (
  <Chip
    size="small"
    label={value || '—'}
    color={statusColor(value)}
    variant="outlined"
    sx={[{ textTransform: 'capitalize', fontWeight: 600 }, chipContrastSx(statusColor(value), 'outlined')]}
  />
);

export const PageHeader = ({
  title, subtitle, actions,
}: { title: string; subtitle?: string; actions?: ReactNode }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, gap: 2, flexWrap: 'wrap' }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
      <Box
        aria-hidden
        sx={{
          width: 42, height: 42, borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center',
          bgcolor: alpha(VC_COLOR, 0.14),
        }}
      >
        <PhoneIcon sx={{ color: VC_COLOR, fontSize: 24 }} />
      </Box>
      <Box>
        <Typography variant="h6" component="h1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>{title}</Typography>
        {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
      </Box>
    </Box>
    {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
  </Box>
);

/** Plan-locked upsell screen (shown when the server says AI voice is not part of the plan). */
export const NotAllowed = ({ msg }: { msg: string }) => {
  const navigate = useNavigate();
  return (
    <Paper
      variant="outlined"
      role="status"
      sx={{ p: { xs: 3, sm: 6 }, borderRadius: 3, textAlign: 'center', maxWidth: 560, mx: 'auto', mt: 4 }}
    >
      <Box
        aria-hidden
        sx={{
          width: 64, height: 64, mx: 'auto', mb: 2, borderRadius: '50%', display: 'flex',
          alignItems: 'center', justifyContent: 'center', bgcolor: alpha(VC_COLOR, 0.14),
        }}
      >
        <LockIcon sx={{ color: VC_COLOR, fontSize: 32 }} />
      </Box>
      <Typography variant="h6" sx={{ fontWeight: 700 }}>AI Phone Calling is not in your plan</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 3 }}>{msg}</Typography>
      <Button variant="contained" onClick={() => navigate('/user/subscription')}>View plans and upgrade</Button>
    </Paper>
  );
};

export const EmptyState = ({
  icon, title, text, actionLabel, onAction,
}: { icon?: ReactNode; title: string; text?: string; actionLabel?: string; onAction?: () => void }) => (
  <Box sx={{ textAlign: 'center', py: 6, px: 2 }}>
    <Box
      aria-hidden
      sx={{
        width: 56, height: 56, mx: 'auto', mb: 1.5, borderRadius: '50%', display: 'flex',
        alignItems: 'center', justifyContent: 'center', bgcolor: alpha(VC_COLOR, 0.12), color: VC_COLOR,
      }}
    >
      {icon || <PhoneIcon />}
    </Box>
    <Typography sx={{ fontWeight: 700 }}>{title}</Typography>
    {text && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 420, mx: 'auto' }}>{text}</Typography>}
    {actionLabel && onAction && (
      <Button variant="contained" size="small" sx={{ mt: 2 }} onClick={onAction}>{actionLabel}</Button>
    )}
  </Box>
);

export const ErrorState = ({ onRetry, text }: { onRetry: () => void; text?: string }) => (
  <Box role="alert" sx={{ textAlign: 'center', py: 6, px: 2 }}>
    <ErrorIcon color="error" sx={{ fontSize: 40 }} />
    <Typography sx={{ fontWeight: 700, mt: 1 }}>Could not load this page</Typography>
    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
      {text || 'Check your connection and try again.'}
    </Typography>
    <Button variant="outlined" size="small" sx={{ mt: 2 }} onClick={onRetry}>Retry</Button>
  </Box>
);

export const TableSkeleton = ({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) => (
  <Box aria-busy="true" aria-label="Loading" sx={{ p: 2, display: 'grid', gap: 1.25 }}>
    {Array.from({ length: rows }).map((_, r) => (
      <Box key={r} sx={{ display: 'grid', gap: 2, gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: cols }).map((__, c) => <Skeleton key={c} variant="rounded" height={22} />)}
      </Box>
    ))}
  </Box>
);

export const CardSkeletons = ({ count = 3, height = 170 }: { count?: number; height?: number }) => (
  <Box
    aria-busy="true"
    aria-label="Loading"
    sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' } }}
  >
    {Array.from({ length: count }).map((_, i) => <Skeleton key={i} variant="rounded" height={height} />)}
  </Box>
);

/** Confirmation dialog used before destructive or billing-relevant actions. */
export const ConfirmDialog = ({
  open, title, text, confirmLabel = 'Confirm', color = 'primary', busy, onClose, onConfirm,
}: {
  open: boolean; title: string; text: ReactNode; confirmLabel?: string;
  color?: 'primary' | 'error' | 'warning' | 'success'; busy?: boolean;
  onClose: () => void; onConfirm: () => void;
}) => (
  <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="vc-confirm-title">
    <DialogTitle id="vc-confirm-title">{title}</DialogTitle>
    <DialogContent><DialogContentText component="div">{text}</DialogContentText></DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Cancel</Button>
      <Button variant="contained" color={color} onClick={onConfirm} disabled={busy} autoFocus>
        {busy ? 'Working…' : confirmLabel}
      </Button>
    </DialogActions>
  </Dialog>
);

/** Circular progress with a centred label (used for minutes used vs plan cap). */
export const ProgressRing = ({
  value, size = 96, label, sub,
}: { value: number; size?: number; label: ReactNode; sub?: ReactNode }) => {
  const theme = useTheme();
  const pct = Math.max(0, Math.min(100, value));
  const color = pct >= 90 ? theme.palette.error.main : pct >= 70 ? theme.palette.warning.main : VC_COLOR;
  return (
    <Box
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Minutes used of plan limit"
      sx={{ position: 'relative', width: size, height: size, display: 'inline-flex', flexShrink: 0 }}
    >
      {/* decorative: the wrapper above is the labelled progressbar */}
      <CircularProgress aria-hidden variant="determinate" value={100} size={size} thickness={4}
        sx={{ position: 'absolute', color: alpha(color, 0.18) }} />
      <CircularProgress aria-hidden variant="determinate" value={pct} size={size} thickness={4}
        sx={{ position: 'absolute', color, '& .MuiCircularProgress-circle': { transition: 'stroke-dashoffset .6s ease' } }} />
      <Box sx={{ m: 'auto', textAlign: 'center', lineHeight: 1.1 }}>
        <Typography sx={{ fontWeight: 800, fontSize: size / 5 }}>{label}</Typography>
        {sub && <Typography variant="caption" color="text.secondary">{sub}</Typography>}
      </Box>
    </Box>
  );
};

/** Refresh the given query keys whenever the server pushes a live call update. */
export const useVcLiveRefresh = (keys: string[][]) => {
  const { listen } = useSocket();
  const qc = useQueryClient();
  const joined = JSON.stringify(keys);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const off = listen('vc_call', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        (JSON.parse(joined) as string[][]).forEach((k) => qc.invalidateQueries({ queryKey: k }));
      }, 800);
    });
    return () => {
      clearTimeout(t);
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joined]);
};

/** Unwrap an axios response of the voice API; show a message when success=false. */
export const apiOk = (res: any): boolean => !!res?.data?.success;
