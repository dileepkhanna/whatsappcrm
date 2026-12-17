import { useState } from 'react';
import {
  Box, Paper, Typography, Button, TextField, MenuItem, IconButton, Chip, Tooltip, Alert, Tabs, Tab,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TablePagination, Checkbox,
  Dialog, DialogTitle, DialogContent, DialogActions, FormControlLabel,
} from '@mui/material';
import {
  Add as AddIcon, Delete as DeleteIcon, UploadFile as UploadIcon, ContactPhone as BookIcon,
  ContentCopy as CopyIcon, Autorenew as RegenIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  voiceCallAPI, type VcCampaign, type VcLead, type VcSource, type VcLang,
} from '../../api/voiceCall.service';
import {
  PageHeader, NotAllowed, StatusChip, LANG_LABEL, OUTCOME_LABEL, fmtDate, EmptyState, ErrorState, TableSkeleton,
  CardSkeletons, ConfirmDialog, VC_COLOR, PAGE_SX, SHOW_EMPTY_OPTION,
} from './shared';

const CONSENT_TEXT = 'These people agreed to be contacted by phone (for example by submitting an ad form).';

// ─── CSV helpers (client-side preview and column mapping) ─────────────────────
const parseCsvText = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
};

const toCsv = (rows: string[][]) =>
  rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');

const FIELDS = [
  { key: 'name', label: 'Name', guess: /name/i },
  { key: 'phone', label: 'Phone', guess: /phone|mobile|number|whatsapp|contact/i },
  { key: 'email', label: 'Email', guess: /e-?mail/i },
  { key: 'language', label: 'Language', guess: /lang/i },
] as const;
type FieldKey = typeof FIELDS[number]['key'];
const MAX_CSV_BYTES = 5 * 1024 * 1024;

// ─── Leads tab ────────────────────────────────────────────────────────────────
const LeadsTab = ({ campaigns }: { campaigns: VcCampaign[] }) => {
  const qc = useQueryClient();
  const [campaignId, setCampaignId] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(25);
  const [selected, setSelected] = useState<number[]>([]);
  const [dlg, setDlg] = useState<'add' | 'csv' | 'book' | null>(null);
  const [consent, setConsent] = useState(false);
  const [target, setTarget] = useState('');
  const [lead, setLead] = useState({ name: '', phone: '', email: '', language: '' });
  const [file, setFile] = useState<File | null>(null);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<FieldKey, number>>({ name: -1, phone: -1, email: -1, language: -1 });
  const [dragging, setDragging] = useState(false);
  const [bookId, setBookId] = useState('');
  const [report, setReport] = useState<any>(null);
  const [confirmDel, setConfirmDel] = useState(false);

  const loadFile = async (f: File | null | undefined) => {
    if (!f) return;
    if (!/\.csv$/i.test(f.name) && f.type !== 'text/csv') { toast.error('Please choose a .csv file'); return; }
    if (f.size > MAX_CSV_BYTES) { toast.error('File is too large (max 5 MB)'); return; }
    const rows = parseCsvText(await f.text());
    if (rows.length < 2) { toast.error('The file has no data rows'); return; }
    const head = rows[0];
    const m = { name: -1, phone: -1, email: -1, language: -1 } as Record<FieldKey, number>;
    FIELDS.forEach((fd) => { m[fd.key] = head.findIndex((h) => fd.guess.test(h)); });
    setFile(f);
    setCsvRows(rows);
    setMapping(m);
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['vc-leads', campaignId, q, page, limit],
    queryFn: () => voiceCallAPI.getLeads({ campaign_id: campaignId || undefined, q: q || undefined, page: page + 1, limit }),
  });
  const { data: bookData } = useQuery({ queryKey: ['vc-phonebooks'], queryFn: voiceCallAPI.getPhonebooks, enabled: dlg === 'book' });

  const rows: VcLead[] = data?.data?.data || [];
  const total: number = data?.data?.total || 0;
  const books: { id: number; name: string; contactCount: number }[] = bookData?.data?.data || [];

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['vc-leads'] });
    qc.invalidateQueries({ queryKey: ['vc-campaigns'] });
  };
  const open = (d: 'add' | 'csv' | 'book') => {
    setConsent(false);
    setReport(null);
    setFile(null);
    setCsvRows([]);
    setTarget(campaignId || campaigns[0]?.campaign_id || '');
    setDlg(d);
  };

  const finish = (res: any) => {
    if (res.data?.success) {
      toast.success(res.data.msg);
      refresh();
      if (res.data.data) setReport(res.data.data);
      else setDlg(null);
    } else toast.error(res.data?.msg || 'Failed');
  };

  const addM = useMutation({
    mutationFn: () => voiceCallAPI.addLead({ campaign_id: target, ...lead, consent }),
    onSuccess: (r) => { finish(r); if (r.data?.success) setLead({ name: '', phone: '', email: '', language: '' }); },
  });
  const csvM = useMutation({
    mutationFn: () => {
      const f = new FormData();
      const out = [['name', 'phone', 'email', 'language'], ...csvRows.slice(1).map((r) => FIELDS.map((fd) => (mapping[fd.key] >= 0 ? r[mapping[fd.key]] ?? '' : '')))];
      f.append('file', new Blob([toCsv(out)], { type: 'text/csv' }), file?.name || 'leads.csv');
      f.append('campaign_id', target);
      f.append('consent', String(consent));
      return voiceCallAPI.importCsv(f);
    },
    onSuccess: finish,
    onError: () => toast.error('Upload failed'),
  });
  const bookM = useMutation({
    mutationFn: () => voiceCallAPI.importPhonebook({ campaign_id: target, phonebook_id: bookId, consent }),
    onSuccess: finish,
  });
  const delM = useMutation({
    mutationFn: () => voiceCallAPI.deleteLeads(selected),
    onSuccess: (r) => { if (r.data?.success) { setSelected([]); refresh(); } else toast.error(r.data?.msg || 'Failed'); },
  });

  const toggle = (id: number) => setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const campaignTitle = (id: string) => campaigns.find((c) => c.campaign_id === id)?.title || '—';

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 1.5, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField select size="small" label="Campaign" value={campaignId} sx={{ minWidth: 220 }}
          onChange={(e) => { setCampaignId(e.target.value); setPage(0); }}>
          <MenuItem value="">All campaigns</MenuItem>
          {campaigns.map((c) => <MenuItem key={c.campaign_id} value={c.campaign_id}>{c.title}</MenuItem>)}
        </TextField>
        <TextField size="small" label="Search name or phone" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
        <Box sx={{ flex: 1 }} />
        {selected.length > 0 && (
          <Button color="error" startIcon={<DeleteIcon />} onClick={() => setConfirmDel(true)}>
            Delete ({selected.length})
          </Button>
        )}
        <Button startIcon={<BookIcon />} onClick={() => open('book')} disabled={!campaigns.length}>From phonebook</Button>
        <Button startIcon={<UploadIcon />} onClick={() => open('csv')} disabled={!campaigns.length}>Import CSV</Button>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => open('add')} disabled={!campaigns.length}>Add lead</Button>
      </Box>
      {!campaigns.length && <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>Create a campaign first. Every lead belongs to one campaign.</Alert>}

      <ConfirmDialog open={confirmDel} title="Delete leads?" color="error" confirmLabel="Delete" busy={delM.isPending}
        text={`${selected.length} selected leads will be permanently deleted.`}
        onClose={() => setConfirmDel(false)}
        onConfirm={() => { delM.mutate(); setConfirmDel(false); }} />

      <Paper variant="outlined" sx={{ borderRadius: 3 }}>
        {isLoading ? <TableSkeleton rows={6} cols={6} />
          : isError ? <ErrorState onRetry={() => refetch()} />
          : rows.length === 0 ? (
            <EmptyState icon={<UploadIcon />} title="No leads yet"
              text="Import a CSV, pull contacts from a phonebook, add one by hand, or connect your ad forms in Lead sources."
              actionLabel={campaigns.length ? 'Import a CSV' : undefined} onAction={() => open('csv')} />
          ) : (
        <TableContainer>
          <Table size="small" aria-label="Leads">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox"><Checkbox size="small" slotProps={{ input: { 'aria-label': 'Select all leads' } }} checked={rows.length > 0 && selected.length === rows.length}
                  onChange={() => setSelected(selected.length === rows.length ? [] : rows.map((r) => r.id))} /></TableCell>
                <TableCell>Name</TableCell><TableCell>Phone</TableCell><TableCell>Campaign</TableCell>
                <TableCell>Source</TableCell><TableCell>Language</TableCell><TableCell>Status</TableCell>
                <TableCell>Outcome</TableCell><TableCell>Tries</TableCell><TableCell>Added</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id} hover selected={selected.includes(r.id)}>
                  <TableCell padding="checkbox"><Checkbox size="small" slotProps={{ input: { 'aria-label': `Select ${r.name || r.phone_e164}` } }} checked={selected.includes(r.id)} onChange={() => toggle(r.id)} /></TableCell>
                  <TableCell>{r.name || '—'}</TableCell>
                  <TableCell>{r.phone_e164}</TableCell>
                  <TableCell>{campaignTitle(r.campaign_id)}</TableCell>
                  <TableCell><Chip size="small" label={r.source} variant="outlined" /></TableCell>
                  <TableCell>{r.language ? LANG_LABEL[r.language] : 'Ask on call'}</TableCell>
                  <TableCell><StatusChip value={r.status} /></TableCell>
                  <TableCell>{r.outcome ? OUTCOME_LABEL[r.outcome] || r.outcome : '—'}</TableCell>
                  <TableCell>{r.attempts}</TableCell>
                  <TableCell>{fmtDate(r.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
          )}
        {rows.length > 0 && (
          <TablePagination component="div" count={total} page={page} rowsPerPage={limit}
            onPageChange={(_, p) => setPage(p)} rowsPerPageOptions={[25, 50, 100]}
            onRowsPerPageChange={(e) => { setLimit(Number(e.target.value)); setPage(0); }} />
        )}
      </Paper>

      {/* shared dialog */}
      <Dialog open={!!dlg} onClose={() => setDlg(null)} fullWidth maxWidth="sm">
        <DialogTitle>{dlg === 'add' ? 'Add a lead' : dlg === 'csv' ? 'Import leads from CSV' : 'Import from phonebook'}</DialogTitle>
        <DialogContent dividers sx={{ display: 'grid', gap: 2 }}>
          {report ? (
            <Alert severity="success" sx={{ borderRadius: 2 }}>
              Imported {report.imported}. Duplicates {report.duplicates}. On do-not-call list {report.dnc}.
              Invalid {report.invalid?.length || 0}.
              {report.invalid?.slice(0, 5).map((i: any) => <div key={i.row}>Row {i.row}: {i.reason}</div>)}
            </Alert>
          ) : (
            <>
              <TextField select size="small" label="Campaign" value={target} onChange={(e) => setTarget(e.target.value)}>
                {campaigns.map((c) => <MenuItem key={c.campaign_id} value={c.campaign_id}>{c.title}</MenuItem>)}
              </TextField>
              {dlg === 'add' && (
                <>
                  <TextField size="small" label="Name" value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} />
                  <TextField size="small" label="Phone (with country code if not local)" value={lead.phone} onChange={(e) => setLead({ ...lead, phone: e.target.value })} required />
                  <TextField size="small" label="Email" value={lead.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} />
                  <TextField select size="small" label="Language" value={lead.language} slotProps={SHOW_EMPTY_OPTION} onChange={(e) => setLead({ ...lead, language: e.target.value })}>
                    <MenuItem value="">Ask the customer on the call</MenuItem>
                    <MenuItem value="en">English</MenuItem>
                    <MenuItem value="te">Telugu</MenuItem>
                  </TextField>
                </>
              )}
              {dlg === 'csv' && (
                <>
                  <Box
                    component="label"
                    onDragOver={(e: React.DragEvent) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e: React.DragEvent) => { e.preventDefault(); setDragging(false); loadFile(e.dataTransfer.files?.[0]); }}
                    sx={{
                      display: 'block', textAlign: 'center', p: 3, borderRadius: 2, cursor: 'pointer',
                      border: '2px dashed', borderColor: dragging ? VC_COLOR : 'divider',
                      bgcolor: dragging ? 'action.hover' : 'transparent', transition: 'all .2s',
                      '&:focus-within': { borderColor: VC_COLOR },
                    }}
                  >
                    <UploadIcon sx={{ color: VC_COLOR }} />
                    <Typography sx={{ fontWeight: 600 }}>{file ? file.name : 'Drag a CSV file here, or click to choose'}</Typography>
                    <Typography variant="caption" color="text.secondary">Up to 5000 rows, 5 MB. First row must be the column names.</Typography>
                    <input hidden type="file" accept=".csv,text/csv" aria-label="Choose CSV file"
                      onChange={(e) => loadFile(e.target.files?.[0])} />
                  </Box>
                  {csvRows.length > 1 && (
                    <Box sx={{ display: 'grid', gap: 1.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        Match your columns ({csvRows.length - 1} rows found)
                      </Typography>
                      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                        {FIELDS.map((fd) => (
                          <TextField key={fd.key} select size="small" label={fd.label + (fd.key === 'phone' ? ' *' : '')}
                            value={mapping[fd.key]} onChange={(e) => setMapping((p) => ({ ...p, [fd.key]: Number(e.target.value) }))}>
                            <MenuItem value={-1}>{fd.key === 'phone' ? 'Choose a column' : 'Not in file'}</MenuItem>
                            {csvRows[0].map((h, i) => <MenuItem key={i} value={i}>{h || `Column ${i + 1}`}</MenuItem>)}
                          </TextField>
                        ))}
                      </Box>
                      <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}>
                        <Table size="small" aria-label="Import preview">
                          <TableHead><TableRow>{FIELDS.map((fd) => <TableCell key={fd.key}>{fd.label}</TableCell>)}</TableRow></TableHead>
                          <TableBody>
                            {csvRows.slice(1, 4).map((r, i) => (
                              <TableRow key={i}>
                                {FIELDS.map((fd) => <TableCell key={fd.key}>{mapping[fd.key] >= 0 ? r[mapping[fd.key]] || '—' : '—'}</TableCell>)}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Box>
                  )}
                </>
              )}
              {dlg === 'book' && (
                <TextField select size="small" label="Phonebook" value={bookId} onChange={(e) => setBookId(e.target.value)}>
                  {books.map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.name} ({b.contactCount})</MenuItem>)}
                </TextField>
              )}
              <FormControlLabel control={<Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} />} label={CONSENT_TEXT} />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDlg(null)}>{report ? 'Close' : 'Cancel'}</Button>
          {!report && (
            <Button variant="contained" disabled={!consent || !target || addM.isPending || csvM.isPending || bookM.isPending ||
              (dlg === 'add' && !lead.phone) || (dlg === 'csv' && (!file || mapping.phone < 0)) || (dlg === 'book' && !bookId)}
              onClick={() => (dlg === 'add' ? addM.mutate() : dlg === 'csv' ? csvM.mutate() : bookM.mutate())}>
              Import
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

// ─── Sources tab ──────────────────────────────────────────────────────────────
const SOURCE_INFO: Record<string, { title: string; help: string }> = {
  meta: {
    title: 'Meta (Facebook / Instagram) Lead Ads',
    help: 'In your Meta app, add a Webhooks subscription for the Page object, field "leadgen". Paste the URL and verify token below, and add a Page access token so we can read the lead details. If you use Zapier or Make, send each lead to the Custom Webhook URL instead.',
  },
  google: {
    title: 'Google Ads lead form',
    help: 'In Google Ads, open the lead form extension, choose "Webhook integration", paste the URL and your key. The key must match the one set here.',
  },
  webhook: {
    title: 'Custom webhook',
    help: 'POST JSON with name, phone (or mobile), email and optional language (en / te). Works with Zapier, Make, your website forms or any CRM.',
  },
};

const SourceCard = ({ s, campaigns }: { s: VcSource; campaigns: VcCampaign[] }) => {
  const qc = useQueryClient();
  const [campaign, setCampaign] = useState(s.campaign_id || '');
  const [lang, setLang] = useState<VcLang | ''>(s.default_language || '');
  const [gkey, setGkey] = useState(s.google_key || '');
  const [ptoken, setPtoken] = useState('');
  const info = SOURCE_INFO[s.source];

  const save = useMutation({
    mutationFn: () => voiceCallAPI.updateSource({
      source: s.source, campaign_id: campaign, default_language: lang, google_key: gkey, meta_page_token: ptoken,
    }),
    onSuccess: (r) => {
      if (r.data?.success) { toast.success('Saved'); setPtoken(''); qc.invalidateQueries({ queryKey: ['vc-sources'] }); }
      else toast.error(r.data?.msg || 'Failed');
    },
  });
  const regen = useMutation({
    mutationFn: () => voiceCallAPI.regenSource(s.source),
    onSuccess: (r) => { if (r.data?.success) { toast.success(r.data.msg); qc.invalidateQueries({ queryKey: ['vc-sources'] }); } },
  });
  const [confirmRegen, setConfirmRegen] = useState(false);
  const copy = (v: string) =>
    navigator.clipboard.writeText(v).then(() => toast.success('Copied to clipboard'), () => toast.error('Could not copy'));

  return (
    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
      <Typography sx={{ fontWeight: 700 }}>{info.title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{info.help}</Typography>
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        <TextField size="small" label="Webhook URL" value={s.url} slotProps={{ input: { readOnly: true, endAdornment: (
          <Tooltip title="Copy"><IconButton size="small" aria-label="Copy webhook URL" onClick={() => copy(s.url)}><CopyIcon fontSize="small" /></IconButton></Tooltip>) } }} />
        {s.source === 'meta' && s.verify_token && (
          <TextField size="small" label="Verify token" value={s.verify_token} slotProps={{ input: { readOnly: true, endAdornment: (
            <Tooltip title="Copy"><IconButton size="small" aria-label="Copy verify token" onClick={() => copy(s.verify_token!)}><CopyIcon fontSize="small" /></IconButton></Tooltip>) } }} />
        )}
        {s.source === 'google' && <TextField size="small" label="Google key (you choose it)" value={gkey} onChange={(e) => setGkey(e.target.value)} />}
        {s.source === 'meta' && (
          <TextField size="small" label={s.meta_page_token_set ? 'Page access token (saved, type to replace)' : 'Page access token'}
            value={ptoken} onChange={(e) => setPtoken(e.target.value)} type="password" />
        )}
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <TextField select size="small" label="Add new leads to campaign" value={campaign} slotProps={SHOW_EMPTY_OPTION} onChange={(e) => setCampaign(e.target.value)}>
            <MenuItem value="">None (leads are rejected)</MenuItem>
            {campaigns.map((c) => <MenuItem key={c.campaign_id} value={c.campaign_id}>{c.title}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Language when the form has none" value={lang} slotProps={SHOW_EMPTY_OPTION} onChange={(e) => setLang(e.target.value as VcLang | '')}>
            <MenuItem value="">Ask the customer on the call</MenuItem>
            <MenuItem value="en">English</MenuItem>
            <MenuItem value="te">Telugu</MenuItem>
          </TextField>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="contained" onClick={() => save.mutate()} disabled={save.isPending}>Save</Button>
          <Button startIcon={<RegenIcon />} onClick={() => setConfirmRegen(true)}>
            Regenerate token
          </Button>
        </Box>
        <ConfirmDialog open={confirmRegen} title="Regenerate token?" color="warning" confirmLabel="Regenerate" busy={regen.isPending}
          text="The current URL stops working immediately. Update it in your ad platform or automation tool afterwards."
          onClose={() => setConfirmRegen(false)} onConfirm={() => { regen.mutate(); setConfirmRegen(false); }} />
      </Box>
    </Paper>
  );
};

const SourcesTab = ({ campaigns }: { campaigns: VcCampaign[] }) => {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['vc-sources'], queryFn: voiceCallAPI.getSources });
  const sources: VcSource[] = data?.data?.data || [];
  if (isLoading) return <CardSkeletons count={3} height={280} />;
  if (isError) return <Paper variant="outlined" sx={{ borderRadius: 3 }}><ErrorState onRetry={() => refetch()} /></Paper>;
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Alert severity="info" sx={{ borderRadius: 2 }}>
        Leads from ad forms count as consent. They are called automatically when their campaign is running with
        "Auto-call" on, inside the calling hours.
      </Alert>
      {sources.map((s) => <SourceCard key={`${s.source}-${s.url}-${s.campaign_id}`} s={s} campaigns={campaigns} />)}
    </Box>
  );
};

// ─── page ─────────────────────────────────────────────────────────────────────
const VoiceLeads = () => {
  const [tab, setTab] = useState(0);
  const { data, isLoading } = useQuery({ queryKey: ['vc-campaigns'], queryFn: voiceCallAPI.getCampaigns });
  const campaigns: VcCampaign[] = data?.data?.data || [];
  const blocked = data?.data && data.data.success === false ? data.data.msg : null;

  if (isLoading) return <CardSkeletons count={2} height={140} />;
  if (blocked) return <NotAllowed msg={blocked} />;

  return (
    <Box sx={PAGE_SX}>
      <PageHeader title="Leads & Sources" subtitle="Bring in leads from ads, files and your phonebook" />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }} variant="scrollable" allowScrollButtonsMobile aria-label="Leads and sources">
        <Tab label="Leads" />
        <Tab label="Lead sources (ads / webhooks)" />
      </Tabs>
      {tab === 0 ? <LeadsTab campaigns={campaigns} /> : <SourcesTab campaigns={campaigns} />}
    </Box>
  );
};

export default VoiceLeads;
