import { useMemo, useState } from 'react';
import {
  Box, Paper, Typography, Button, CircularProgress, Alert,
  TextField, Dialog, DialogTitle, DialogContent, DialogActions,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Chip, Select, MenuItem, FormControl, InputLabel,
  Tooltip, Switch, FormControlLabel,
} from '@mui/material';
import {
  Add as AddIcon, Delete as DeleteIcon, ContentCopy as CopyIcon,
  Widgets as WidgetIcon, Code as CodeIcon, Edit as EditIcon,
  WhatsApp as WhatsAppIcon, Forum as LiveIcon, Send as SendIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';

interface Widget {
  id: number;
  unique_id: string;
  title: string;
  whatsapp_number: string;
  logo: string;
  place: string;
  size: string;
  mode?: string;
  flow_id?: string | null;
  theme_color?: string | null;
  welcome_msg?: string | null;
  bot_name?: string | null;
  start_text?: string | null;
  ask_details?: number;
  createdAt: string;
}

interface WidgetForm {
  id?: number;
  mode: 'whatsapp' | 'live';
  title: string;
  whatsapp_number: string;
  place: string;
  size: string;
  flow_id: string;
  theme_color: string;
  welcome_msg: string;
  bot_name: string;
  start_text: string;
  ask_details: boolean;
}

const EMPTY: WidgetForm = {
  mode: 'live',
  title: 'Chat with us',
  whatsapp_number: '',
  place: 'bottom-right',
  size: 'medium',
  flow_id: '',
  theme_color: '#008069',
  welcome_msg: 'Hi there! 👋 How can we help you today?',
  bot_name: '',
  start_text: 'Hi',
  ask_details: false,
};

const COLORS = ['#008069', '#25D366', '#2563eb', '#6366f1', '#db2777', '#ea580c', '#111827'];

const widgetAPI = {
  getAll: () => client.get('/api/user/get_my_widget'),
  add: (data: WidgetForm) => client.post('/api/user/add_widget', data),
  update: (data: WidgetForm) => client.post('/api/user/update_widget', data),
  del: (id: number) => client.post('/api/user/del_widget', { id }),
  flows: () => client.get('/api/chat_flow/get_flows_beta?type=wa_chatbot'),
};

const genEmbedCode = (uid: string) => `<script src="${window.location.origin}/widget.js?id=${uid}" async></script>`;
const isTunnel = /ngrok|localhost|127\.0\.0\.1/i.test(window.location.host);

const toForm = (w: Widget): WidgetForm => ({
  id: w.id,
  mode: w.mode === 'live' ? 'live' : 'whatsapp',
  title: w.title || '',
  whatsapp_number: w.whatsapp_number || '',
  place: String(w.place || 'bottom-right').toLowerCase().replace(/_/g, '-'),
  size: ['small', 'medium', 'large'].includes(w.size) ? w.size : 'medium',
  flow_id: w.flow_id || '',
  theme_color: w.theme_color || '#008069',
  welcome_msg: w.welcome_msg || '',
  bot_name: w.bot_name || '',
  start_text: w.start_text || 'Hi',
  ask_details: !!w.ask_details,
});

// Small mock of the website chat window.
const LivePreview = ({ f }: { f: WidgetForm }) => (
  <Box sx={{ width: 300, borderRadius: '16px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,.18)', bgcolor: '#fff', flexShrink: 0 }}>
    <Box sx={{ bgcolor: f.theme_color, color: '#fff', px: 1.75, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.25 }}>
      <Box sx={{ width: 34, height: 34, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.22)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
        {(f.bot_name || f.title || 'S').charAt(0).toUpperCase()}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontWeight: 700, fontSize: 14 }} noWrap>{f.title || 'Chat with us'}</Typography>
        <Typography sx={{ fontSize: 11.5, opacity: 0.9 }}>● We reply in a few minutes</Typography>
      </Box>
      {f.whatsapp_number && <WhatsAppIcon sx={{ fontSize: 20, opacity: 0.9 }} />}
    </Box>
    <Box sx={{ bgcolor: '#f4f6f8', p: 1.5, minHeight: 210, display: 'flex', flexDirection: 'column', gap: 1 }}>
      {f.ask_details ? (
        <Box sx={{ bgcolor: '#fff', borderRadius: 2, p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Typography sx={{ fontSize: 12.5 }}>Please share your details so we can help you better.</Typography>
          <Box sx={{ border: '1px solid #d1d5db', borderRadius: 1.5, px: 1, py: 0.6, fontSize: 12, color: '#9ca3af' }}>Your name</Box>
          <Box sx={{ border: '1px solid #d1d5db', borderRadius: 1.5, px: 1, py: 0.6, fontSize: 12, color: '#9ca3af' }}>Mobile number</Box>
          <Box sx={{ bgcolor: f.theme_color, color: '#fff', borderRadius: 1.5, py: 0.75, textAlign: 'center', fontSize: 12.5, fontWeight: 700 }}>Start chat</Box>
        </Box>
      ) : (
        <>
          {f.welcome_msg && (
            <Box sx={{ alignSelf: 'flex-start', maxWidth: '85%', bgcolor: '#fff', borderRadius: '12px 12px 12px 4px', px: 1.25, py: 0.9, fontSize: 13, whiteSpace: 'pre-wrap', boxShadow: '0 1px 2px rgba(0,0,0,.08)' }}>
              {f.welcome_msg}
            </Box>
          )}
          <Box sx={{ alignSelf: 'flex-end', bgcolor: f.theme_color, color: '#fff', borderRadius: '12px 12px 4px 12px', px: 1.25, py: 0.9, fontSize: 13 }}>
            {f.start_text || 'Hi'}
          </Box>
          <Box sx={{ alignSelf: 'flex-start', maxWidth: '85%', bgcolor: '#fff', borderRadius: '12px 12px 12px 4px', px: 1.25, py: 0.9, fontSize: 13, boxShadow: '0 1px 2px rgba(0,0,0,.08)' }}>
            {f.flow_id ? 'Your chatbot replies here, with tappable options:' : 'Your team replies here from the Inbox.'}
            {f.flow_id && (
              <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mt: 1 }}>
                {['Personal Loan', 'Business Loan'].map((o) => (
                  <Box key={o} sx={{ border: `1.5px solid ${f.theme_color}`, color: f.theme_color, borderRadius: '16px', px: 1.25, py: 0.4, fontSize: 12, fontWeight: 600 }}>{o}</Box>
                ))}
              </Box>
            )}
          </Box>
        </>
      )}
    </Box>
    <Box sx={{ display: 'flex', gap: 1, p: 1, borderTop: '1px solid #e5e7eb' }}>
      <Box sx={{ flex: 1, border: '1px solid #d1d5db', borderRadius: '18px', px: 1.5, py: 0.75, fontSize: 12.5, color: '#9ca3af' }}>Type a message…</Box>
      <Box sx={{ width: 34, height: 34, borderRadius: '50%', bgcolor: f.theme_color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <SendIcon sx={{ color: '#fff', fontSize: 17 }} />
      </Box>
    </Box>
  </Box>
);

const ChatWidget = () => {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [embedWidget, setEmbedWidget] = useState<Widget | null>(null);
  const [form, setForm] = useState<WidgetForm>(EMPTY);
  const set = (patch: Partial<WidgetForm>) => setForm((p) => ({ ...p, ...patch }));

  const { data, isLoading } = useQuery({ queryKey: ['chatWidgets'], queryFn: widgetAPI.getAll });
  const widgets: Widget[] = data?.data?.data || [];
  const planBlocked = data?.data && data.data.success === false ? data.data.msg : '';

  const { data: flowsRes } = useQuery({ queryKey: ['widgetFlows'], queryFn: widgetAPI.flows, enabled: open });
  const flows: any[] = flowsRes?.data?.data || [];
  const flowName = useMemo(() => Object.fromEntries(flows.map((f: any) => [f.flow_id, f.name])), [flows]);

  const saveMutation = useMutation({
    mutationFn: (f: WidgetForm) => (f.id ? widgetAPI.update(f) : widgetAPI.add(f)),
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success(form.id ? 'Widget updated' : 'Widget created');
        qc.invalidateQueries({ queryKey: ['chatWidgets'] });
        setOpen(false);
      } else {
        toast.error(res.data?.msg || 'Failed');
      }
    },
    onError: () => toast.error('Something went wrong'),
  });

  const delMutation = useMutation({
    mutationFn: widgetAPI.del,
    onSuccess: (res) => {
      if (res.data?.success) {
        toast.success('Deleted');
        qc.invalidateQueries({ queryKey: ['chatWidgets'] });
      } else toast.error(res.data?.msg || 'Failed to delete');
    },
  });

  const copyEmbed = (w: Widget) => {
    navigator.clipboard.writeText(genEmbedCode(w.unique_id));
    toast.success('Embed code copied!');
  };

  const canSave = form.title.trim() && (form.mode === 'live' || form.whatsapp_number.trim());

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, gap: 2, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ width: 42, height: 42, borderRadius: 2, bgcolor: '#e8f5e9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <WidgetIcon sx={{ color: '#25D366', fontSize: 24 }} />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>Chat Widget</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>Chat with website visitors: live chat with your chatbot, or a WhatsApp button</Typography>
          </Box>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setForm(EMPTY); setOpen(true); }}
          sx={{ bgcolor: '#25D366', '&:hover': { bgcolor: '#1ea952' }, textTransform: 'none', fontWeight: 600 }}>
          New Widget
        </Button>
      </Box>

      {planBlocked && <Alert severity="warning" sx={{ mb: 2 }}>{planBlocked}</Alert>}

      <Paper variant="outlined" sx={{ p: 2.5, mb: 3, borderRadius: 3, bgcolor: '#f0fdf4', borderColor: '#86efac' }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#15803d', mb: 1 }}>How it works</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          <b>Live chat</b>: visitors chat inside your website. Your chatbot flow answers automatically, and every conversation appears in the <b>Inbox</b> (channel “WEBCHAT”) where your team can reply.{' '}
          <b>WhatsApp button</b>: opens WhatsApp with your number. Copy the embed code and paste it before <code>&lt;/body&gt;</code> on your website.
        </Typography>
      </Paper>

      {isLoading ? (
        <PageLoader inline subtitle="Loading widgets…" />
      ) : widgets.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 6, textAlign: 'center', borderRadius: 3, borderStyle: 'dashed' }}>
          <WidgetIcon sx={{ fontSize: 56, color: '#a5f3c7', mb: 2 }} />
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>No widgets yet</Typography>
          <Typography sx={{ color: "text.secondary", mb: 3 }}>Create your first chat widget to embed on your website</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setForm(EMPTY); setOpen(true); }}
            sx={{ bgcolor: '#25D366', '&:hover': { bgcolor: '#1ea952' }, textTransform: 'none' }}>
            Create Widget
          </Button>
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                {['Title', 'Type', 'Replies by', 'Position', 'Created', 'Actions'].map((h) => (
                  <TableCell key={h} sx={{ fontWeight: 600, fontSize: 13 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {widgets.map((w) => {
                const live = w.mode === 'live';
                return (
                  <TableRow key={w.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: live ? w.theme_color || '#008069' : '#25D366' }} />
                        <Typography sx={{ fontWeight: 600 }}>{w.title}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip size="small" icon={live ? <LiveIcon /> : <WhatsAppIcon />} label={live ? 'Live chat' : 'WhatsApp button'}
                        sx={{ bgcolor: live ? '#e0f2fe' : '#dcfce7', color: live ? '#0369a1' : '#15803d', fontWeight: 600, '& .MuiChip-icon': { color: 'inherit' } }} />
                    </TableCell>
                    <TableCell sx={{ fontSize: 13 }}>
                      {live ? (w.flow_id ? `🤖 ${flowName[w.flow_id] || 'Chatbot flow'} + team` : '👤 Team (Inbox)') : `wa.me/${w.whatsapp_number}`}
                    </TableCell>
                    <TableCell><Chip label={String(w.place).toLowerCase().replace(/_/g, '-')} size="small" variant="outlined" /></TableCell>
                    <TableCell sx={{ color: 'text.secondary', fontSize: 13 }}>{new Date(w.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => { setForm(toForm(w)); setOpen(true); }}><EditIcon fontSize="small" /></IconButton>
                        </Tooltip>
                        <Tooltip title="Copy embed code">
                          <IconButton size="small" onClick={() => copyEmbed(w)} sx={{ color: '#25D366' }}><CopyIcon fontSize="small" /></IconButton>
                        </Tooltip>
                        <Tooltip title="View embed code">
                          <IconButton size="small" onClick={() => setEmbedWidget(w)} sx={{ color: '#0084FF' }}><CodeIcon fontSize="small" /></IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" onClick={() => window.confirm(`Delete “${w.title}”? Websites using it will stop showing the widget.`) && delMutation.mutate(w.id)} sx={{ color: '#ef5350' }}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Create / edit dialog */}
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth slotProps={{ paper: { sx: { borderRadius: 3 } } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>{form.id ? 'Edit Chat Widget' : 'Create Chat Widget'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', md: 'row' }, pt: 1 }}>
            <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Mode */}
              <Box sx={{ display: 'flex', gap: 1.5 }}>
                {[
                  { v: 'live', icon: <LiveIcon />, t: 'Live chat on website', d: 'Visitors chat in a window on your site. Chatbot + team reply.' },
                  { v: 'whatsapp', icon: <WhatsAppIcon />, t: 'WhatsApp button', d: 'Opens WhatsApp with your number.' },
                ].map((m) => (
                  <Box key={m.v} onClick={() => set({ mode: m.v as any })}
                    sx={{ flex: 1, cursor: 'pointer', p: 1.5, borderRadius: 2, border: '2px solid', borderColor: form.mode === m.v ? '#008069' : 'divider', bgcolor: form.mode === m.v ? '#f0fdf4' : 'transparent' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: form.mode === m.v ? '#008069' : 'text.secondary', mb: 0.5 }}>
                      {m.icon}<Typography sx={{ fontWeight: 700, fontSize: 14 }}>{m.t}</Typography>
                    </Box>
                    <Typography sx={{ fontSize: 12, color: "text.secondary" }}>{m.d}</Typography>
                  </Box>
                ))}
              </Box>

              <TextField label={form.mode === 'live' ? 'Chat window title' : 'Widget title (pre-filled WhatsApp message)'} value={form.title}
                onChange={(e) => set({ title: e.target.value })} fullWidth size="small"
                placeholder={form.mode === 'live' ? 'Eswari Capital Support' : 'Hi, I want a loan'} />
              <TextField label={form.mode === 'live' ? 'WhatsApp number (optional, adds a “Continue on WhatsApp” button)' : 'WhatsApp number (with country code)'}
                value={form.whatsapp_number} onChange={(e) => set({ whatsapp_number: e.target.value })} fullWidth size="small" placeholder="919392362758" />

              {form.mode === 'live' && (
                <>
                  <FormControl fullWidth size="small">
                    <InputLabel>Chatbot flow (answers automatically)</InputLabel>
                    <Select value={form.flow_id} label="Chatbot flow (answers automatically)" onChange={(e) => set({ flow_id: e.target.value })}>
                      <MenuItem value=""><em>No chatbot: only my team replies from the Inbox</em></MenuItem>
                      {flows.map((f: any) => <MenuItem key={f.flow_id} value={f.flow_id}>{f.name}</MenuItem>)}
                    </Select>
                  </FormControl>
                  {flows.length === 0 && (
                    <Typography sx={{ fontSize: 12, color: "text.secondary", mt: -1 }}>
                      No flows yet. <Button size="small" onClick={() => navigate('/user/automation-flows')} sx={{ textTransform: 'none', p: 0, minWidth: 0 }}>Build one</Button>
                    </Typography>
                  )}
                  <TextField label="Welcome message" value={form.welcome_msg} onChange={(e) => set({ welcome_msg: e.target.value })}
                    fullWidth size="small" multiline minRows={2} slotProps={{ htmlInput: { maxLength: 1000 } }} />
                  <Box sx={{ display: 'flex', gap: 1.5 }}>
                    <TextField label="Name shown in the chat" value={form.bot_name} onChange={(e) => set({ bot_name: e.target.value })} size="small" fullWidth placeholder="Eswari Capital" />
                    <TextField label="First message sent after the form" value={form.start_text} onChange={(e) => set({ start_text: e.target.value })} size="small" fullWidth
                      helperText="Use a start keyword of your flow" />
                  </Box>
                  <FormControlLabel
                    control={<Switch checked={form.ask_details} onChange={(e) => set({ ask_details: e.target.checked })} color="success" />}
                    label={<Typography sx={{ fontSize: 14 }}>Ask name & mobile number before the chat (lead capture)</Typography>}
                  />
                  <Box>
                    <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: "text.secondary", mb: 0.75 }}>Colour</Typography>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      {COLORS.map((c) => (
                        <Box key={c} onClick={() => set({ theme_color: c })}
                          sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: c, cursor: 'pointer', outline: form.theme_color === c ? '3px solid #94a3b8' : 'none', outlineOffset: 2 }} />
                      ))}
                      <TextField size="small" value={form.theme_color} onChange={(e) => set({ theme_color: e.target.value })} sx={{ width: 110 }} />
                    </Box>
                  </Box>
                </>
              )}

              <Box sx={{ display: 'flex', gap: 1.5 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Position</InputLabel>
                  <Select value={form.place} label="Position" onChange={(e) => set({ place: e.target.value })}>
                    <MenuItem value="bottom-right">Bottom Right</MenuItem>
                    <MenuItem value="bottom-left">Bottom Left</MenuItem>
                    <MenuItem value="top-right">Top Right</MenuItem>
                    <MenuItem value="top-left">Top Left</MenuItem>
                  </Select>
                </FormControl>
                <FormControl fullWidth size="small">
                  <InputLabel>Button size</InputLabel>
                  <Select value={form.size} label="Button size" onChange={(e) => set({ size: e.target.value })}>
                    <MenuItem value="small">Small</MenuItem>
                    <MenuItem value="medium">Medium</MenuItem>
                    <MenuItem value="large">Large</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Box>

            {form.mode === 'live' && (
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                <Typography sx={{ fontSize: 12, fontWeight: 700, color: "text.secondary", textTransform: 'uppercase', letterSpacing: '.5px' }}>Preview</Typography>
                <LivePreview f={form} />
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={() => setOpen(false)} variant="outlined" sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button onClick={() => saveMutation.mutate(form)} variant="contained" disabled={saveMutation.isPending || !canSave}
            sx={{ bgcolor: '#25D366', '&:hover': { bgcolor: '#1ea952' }, textTransform: 'none', fontWeight: 600 }}>
            {saveMutation.isPending ? <CircularProgress size={18} color="inherit" /> : form.id ? 'Save changes' : 'Create Widget'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Embed code dialog */}
      <Dialog open={!!embedWidget} onClose={() => setEmbedWidget(null)} maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 3 } } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Embed Code — {embedWidget?.title}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
            Paste this code just before the <code>&lt;/body&gt;</code> closing tag on your website.
          </Typography>
          {isTunnel && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              You opened the CRM from <b>{window.location.host}</b>. Websites can't load the widget from a localhost or free ngrok address.
              Open the CRM from your real domain (for example https://aseconnects.in) and copy the code from there.
            </Alert>
          )}
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: '#1e1e1e', position: 'relative' }}>
            <Tooltip title="Copy">
              <IconButton size="small" onClick={() => embedWidget && copyEmbed(embedWidget)} sx={{ position: 'absolute', top: 8, right: 8, color: '#fff' }}>
                <CopyIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Typography sx={{ fontFamily: "monospace", fontSize: 13, color: '#a5f3c7', wordBreak: 'break-all', pr: 4 }}>
              {embedWidget ? genEmbedCode(embedWidget.unique_id) : ''}
            </Typography>
          </Paper>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => embedWidget && copyEmbed(embedWidget)} variant="contained" startIcon={<CopyIcon />}
            sx={{ bgcolor: '#25D366', '&:hover': { bgcolor: '#1ea952' }, textTransform: 'none' }}>
            Copy Code
          </Button>
          <Button onClick={() => setEmbedWidget(null)} sx={{ textTransform: 'none' }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ChatWidget;
