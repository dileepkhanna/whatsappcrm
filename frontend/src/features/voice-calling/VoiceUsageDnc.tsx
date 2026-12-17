import { useState } from 'react';
import {
  Box, Paper, Typography, Button, TextField, IconButton, Alert, Skeleton,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon, Block as BlockIcon } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { voiceCallAPI } from '../../api/voiceCall.service';
import {
  PageHeader, NotAllowed, fmtDate, ProgressRing, EmptyState, ErrorState, TableSkeleton, ConfirmDialog, PAGE_SX,
} from './shared';

const VoiceUsageDnc = () => {
  const qc = useQueryClient();
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [removeId, setRemoveId] = useState<number | null>(null);

  const { data: usageData, isLoading, isError, refetch } = useQuery({ queryKey: ['vc-usage'], queryFn: voiceCallAPI.getUsage });
  const { data: dncData, isLoading: dncLoading, isError: dncError, refetch: refetchDnc } =
    useQuery({ queryKey: ['vc-dnc'], queryFn: voiceCallAPI.getDnc });

  const usage = usageData?.data?.data;
  const blocked = usageData?.data && usageData.data.success === false ? usageData.data.msg : null;
  const dnc: { id: number; phone_e164: string; reason: string | null; createdAt: string }[] = dncData?.data?.data || [];

  const add = useMutation({
    mutationFn: () => voiceCallAPI.addDnc({ phone, reason }),
    onSuccess: (r) => {
      if (r.data?.success) { toast.success(r.data.msg); setPhone(''); setReason(''); qc.invalidateQueries({ queryKey: ['vc-dnc'] }); }
      else toast.error(r.data?.msg || 'Failed');
    },
    onError: () => toast.error('Something went wrong'),
  });
  const remove = useMutation({
    mutationFn: (id: number) => voiceCallAPI.removeDnc(id),
    onSuccess: () => { toast.success('Removed from the list'); setRemoveId(null); qc.invalidateQueries({ queryKey: ['vc-dnc'] }); },
    onError: () => { toast.error('Something went wrong'); setRemoveId(null); },
  });

  if (blocked) return <NotAllowed msg={blocked} />;

  const cap: number = usage?.cap || 0;
  const used: number = usage?.used || 0;
  const pct = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0;

  return (
    <Box sx={PAGE_SX}>
      <PageHeader title="Usage & Do-Not-Call" subtitle="Your monthly call minutes and numbers that must never be called" />

      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, mb: 3 }}>
        {isError ? <ErrorState onRetry={() => refetch()} /> : (
          <Box sx={{ display: 'flex', gap: 3, alignItems: 'center', flexWrap: 'wrap' }}>
            {isLoading ? <Skeleton variant="circular" width={120} height={120} /> : (
              <ProgressRing size={120} value={pct} label={cap > 0 ? `${pct}%` : used} sub={cap > 0 ? 'used' : 'min'} />
            )}
            <Box sx={{ flex: 1, minWidth: 220 }}>
              <Typography sx={{ fontWeight: 700 }}>Minutes this month {usage?.month ? `(${usage.month})` : ''}</Typography>
              {isLoading ? <Skeleton width={160} height={44} /> : (
                <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5 }}>
                  {used} <Typography component="span" color="text.secondary">/ {cap} min</Typography>
                </Typography>
              )}
              {!isLoading && cap > 0 && <Typography variant="body2" color={pct >= 90 ? 'error' : 'text.secondary'}>{usage?.remaining ?? 0} minutes left</Typography>}
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                Each call is rounded up to the next full minute. Campaigns pause automatically when the limit is reached.
              </Typography>
            </Box>
          </Box>
        )}
      </Paper>

      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
        <Typography sx={{ fontWeight: 700, mb: 1 }}>Do-Not-Call list</Typography>
        <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
          People who ask the AI to stop calling are added here automatically. Numbers on this list are never dialled.
        </Alert>
        <Box component="form" onSubmit={(e: React.FormEvent) => { e.preventDefault(); if (phone) add.mutate(); }}
          sx={{ display: 'flex', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
          <TextField size="small" label="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} sx={{ flex: '1 1 200px' }} />
          <TextField size="small" label="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} sx={{ flex: '1 1 200px' }} />
          <Button type="submit" variant="contained" startIcon={<AddIcon />} disabled={!phone || add.isPending}>Add</Button>
        </Box>
        {dncLoading ? <TableSkeleton rows={3} cols={3} />
          : dncError ? <ErrorState onRetry={() => refetchDnc()} />
          : dnc.length === 0 ? (
            <EmptyState icon={<BlockIcon />} title="Your Do-Not-Call list is empty"
              text="Add numbers above, or let the AI add people who ask not to be called again." />
          ) : (
            <TableContainer>
              <Table size="small" aria-label="Do-Not-Call list">
                <TableHead><TableRow><TableCell>Phone</TableCell><TableCell>Reason</TableCell><TableCell>Added</TableCell><TableCell align="right" /></TableRow></TableHead>
                <TableBody>
                  {dnc.map((d) => (
                    <TableRow key={d.id} hover>
                      <TableCell>{d.phone_e164}</TableCell>
                      <TableCell>{d.reason || '—'}</TableCell>
                      <TableCell>{fmtDate(d.createdAt)}</TableCell>
                      <TableCell align="right">
                        <IconButton size="small" color="error" aria-label={`Remove ${d.phone_e164}`} onClick={() => setRemoveId(d.id)}><DeleteIcon /></IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
      </Paper>

      <ConfirmDialog open={removeId !== null} title="Remove from Do-Not-Call?" color="error" confirmLabel="Remove" busy={remove.isPending}
        text="This number can be called again by your campaigns. Only do this if the person gave new consent."
        onClose={() => setRemoveId(null)} onConfirm={() => removeId !== null && remove.mutate(removeId)} />
    </Box>
  );
};

export default VoiceUsageDnc;
