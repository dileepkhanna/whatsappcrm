// ─────────────────────────────────────────────────────────────────────────────
// Extra node types for the automation Flow Builder.
//
// This module owns everything the builder needs for the newer nodes so that
// FlowBuilder.tsx only has to register them:
//   - EXTRA_NODE_DEFS     palette entries (Node Menu drawer)
//   - extraNodeTypes      ReactFlow node components (incl. repaired cards)
//   - defaultDataFor()    initial node.data when a node is added
//   - ExtraNodeSettings   settings-panel editors
//   - SETTINGS_OWNED_TYPES  types whose editors live here (FlowBuilder skips them)
//
// The node.data shapes written here must match automation/nodes.js and the
// repaired processors in automation/functions.js on the backend.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  AltRoute as SwitchIcon,
  AlternateEmail as EmailInputIcon,
  AutoAwesome as AiResponseIcon,
  Badge as NameIcon,
  Block as BlockIcon,
  CloudUpload as UploadIcon,
  ContactPage as ContactIcon,
  DeleteOutlined as RemoveIcon,
  Email as EmailIcon,
  Event as DateIcon,
  FormatListBulleted as ListIcon,
  Label as LabelIcon,
  Numbers as NumberIcon,
  PermMedia as MediaIcon,
  Person as AgentIcon,
  PhoneAndroid as PhoneIcon,
  Shuffle as ShuffleIcon,
  SmartButton as ButtonsIcon,
  StopCircle as EndIcon,
} from '@mui/icons-material';
import { Handle, Position, useUpdateNodeInternals } from 'reactflow';
import type { Node } from 'reactflow';
import toast from 'react-hot-toast';
import { client } from '../../api/client';
import { NodeQuickBar } from './builder/canvasParts';

// ── Shared helpers ───────────────────────────────────────────────────────────
const rid = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 8)}`;

// Variable names must match the backend's {{name}} pattern: letters, digits, _.
const cleanVar = (v: string) => String(v || '').replace(/[^a-zA-Z0-9_]/g, '_');

const LIMITS = {
  body: 1024,
  header: 60,
  footer: 60,
  buttonTitle: 20,
  maxButtons: 3,
  listButton: 20,
  sectionTitle: 24,
  rowTitle: 24,
  rowDescription: 72,
  maxRows: 10,
};

type DefLike = { type: string; name: string; description: string; icon: ReactNode; color: string; category: string };

export const EXTRA_NODE_DEFS: (DefLike & { id: string })[] = [
  // Messages
  { id: 'send-media', type: 'media', name: 'Send Media', description: 'Send an image, video, audio or document', icon: <MediaIcon />, color: '#0ea5e9', category: 'message' },
  { id: 'send-buttons', type: 'buttons', name: 'Buttons', description: 'Up to 3 tappable reply buttons, one path per button', icon: <ButtonsIcon />, color: '#16a34a', category: 'message' },
  { id: 'send-list', type: 'list', name: 'List Menu', description: 'Menu of up to 10 options, one path per option', icon: <ListIcon />, color: '#0d9488', category: 'message' },
  // Inputs
  { id: 'input-name', type: 'inputName', name: 'Ask Name', description: 'Ask and validate a name, re-ask if invalid', icon: <NameIcon />, color: '#7c3aed', category: 'input' },
  { id: 'input-email', type: 'inputEmail', name: 'Ask Email', description: 'Ask and validate an email address', icon: <EmailInputIcon />, color: '#7c3aed', category: 'input' },
  { id: 'input-phone', type: 'inputPhone', name: 'Ask Phone', description: 'Ask and validate a phone number', icon: <PhoneIcon />, color: '#7c3aed', category: 'input' },
  { id: 'input-number', type: 'inputNumber', name: 'Ask Number', description: 'Ask and validate a number (amount, age…)', icon: <NumberIcon />, color: '#7c3aed', category: 'input' },
  { id: 'input-date', type: 'inputDate', name: 'Ask Date', description: 'Ask and validate a date (DD/MM/YYYY)', icon: <DateIcon />, color: '#7c3aed', category: 'input' },
  // Logic
  { id: 'switch', type: 'switch', name: 'Switch', description: 'Route to one of many paths by reply or variable', icon: <SwitchIcon />, color: '#db2777', category: 'logic' },
  { id: 'random-split', type: 'randomSplit', name: 'Random Split', description: 'Send contacts down random paths (A/B test)', icon: <ShuffleIcon />, color: '#ea580c', category: 'logic' },
  // Integrations
  { id: 'ai-response', type: 'aiResponse', name: 'AI Response', description: 'AI writes one reply to the customer, then continues', icon: <AiResponseIcon />, color: '#8b5cf6', category: 'integration' },
  // Actions
  { id: 'update-contact', type: 'updateContact', name: 'Update Contact', description: 'Save collected details to the contact', icon: <ContactIcon />, color: '#2563eb', category: 'action' },
  { id: 'end', type: 'end', name: 'End', description: 'Finish the flow; the next message starts over', icon: <EndIcon />, color: '#dc2626', category: 'action' },
];

export const EXTRA_NODE_LABELS: Record<string, string> = Object.fromEntries(
  EXTRA_NODE_DEFS.map((d) => [d.type, d.name]),
);

const INPUT_META: Record<string, { title: string; icon: ReactNode; question: string; variable: string; kind: string }> = {
  inputName: { title: 'Ask Name', icon: <NameIcon />, question: 'Please type your full name.', variable: 'customer_name', kind: 'name' },
  inputEmail: { title: 'Ask Email', icon: <EmailInputIcon />, question: 'Please type your email address.', variable: 'customer_email', kind: 'email' },
  inputPhone: { title: 'Ask Phone', icon: <PhoneIcon />, question: 'Please type your mobile number.', variable: 'customer_phone', kind: 'phone' },
  inputNumber: { title: 'Ask Number', icon: <NumberIcon />, question: 'Please type the amount.', variable: 'amount', kind: 'number' },
  inputDate: { title: 'Ask Date', icon: <DateIcon />, question: 'Please type the date (DD/MM/YYYY).', variable: 'preferred_date', kind: 'date' },
};

// Initial data for a newly added node of `type`, or undefined for none.
export function defaultDataFor(type: string): Record<string, any> | undefined {
  switch (type) {
    case 'buttons':
      return {
        body: 'Please choose an option',
        buttons: [
          { id: rid('btn'), title: 'Option 1' },
          { id: rid('btn'), title: 'Option 2' },
        ],
        maxRetries: 2,
      };
    case 'list':
      return {
        body: 'Please choose an option',
        buttonText: 'View options',
        sectionTitle: 'Options',
        rows: [
          { id: rid('row'), title: 'Option 1', description: '' },
          { id: rid('row'), title: 'Option 2', description: '' },
        ],
        maxRetries: 2,
      };
    case 'inputName':
    case 'inputEmail':
    case 'inputPhone':
    case 'inputNumber':
    case 'inputDate': {
      const m = INPUT_META[type];
      return {
        question: m.question,
        variableName: m.variable,
        maxRetries: 2,
        ...(type === 'inputPhone' ? { defaultCountryCode: '91' } : {}),
        ...(type === 'inputDate' ? { dateFormat: 'DD/MM/YYYY', dateRule: '' } : {}),
      };
    }
    case 'switch':
      return { source: 'reply', cases: [{ id: rid('case'), matchType: 'equals', value: '' }] };
    case 'randomSplit':
      return {
        branches: [
          { id: rid('br'), label: 'A', weight: 50 },
          { id: rid('br'), label: 'B', weight: 50 },
        ],
      };
    case 'media':
      return { mediaType: 'image', url: '', caption: '' };
    case 'aiResponse':
      return { instructions: '', contextMessages: 6, sendReply: true };
    case 'updateContact':
      return { name: '{{customer_name}}' };
    case 'end':
      return {};
    // Repaired existing nodes
    case 'condition':
      return { conditionLabel: 'Condition 1', matchType: 'Contains', conditionValue: '' };
    case 'chatLabels':
      return { labelsToAdd: [], labelsToRemove: [] };
    case 'agentTransfer':
      return { mode: 'auto', autoAgentSelect: true, toAll: false };
    case 'disableAutoReply':
      return { hours: 24, minutes: 0 };
    case 'httpRequest':
      return { method: 'GET', url: '', headers: [], contentType: 'application/json', bodyInputMode: 'raw', bodyData: { raw: '' }, variables: [] };
    case 'sendEmail':
      return { port: 587, security: 'tls', useAuth: true };
    case 'googleSheets':
      return { sheetName: 'Sheet1', sheetColumns: [], jsonData: {} };
    default:
      return undefined;
  }
}

// ── Node card UI ─────────────────────────────────────────────────────────────
const useHandleStyle = (accent: string) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return { background: accent, width: 11, height: 11, border: `2px solid ${isDark ? '#1e2126' : 'white'}` };
};

const Shell = ({
  title,
  icon,
  accent,
  children,
  showTarget = true,
  showSource = false,
  minWidth = 240,
}: {
  title: string;
  icon: ReactNode;
  accent: string;
  children?: ReactNode;
  showTarget?: boolean;
  showSource?: boolean;
  minWidth?: number;
}) => {
  const hs = useHandleStyle(accent);
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: '1.5px solid #d7f0df',
        borderRadius: '14px',
        minWidth,
        maxWidth: minWidth,
        boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
        position: 'relative',
      }}
    >
      <NodeQuickBar />
      <Box sx={{ height: 3, bgcolor: accent, borderRadius: '12px 12px 0 0' }} />
      {showTarget && <Handle type="target" position={Position.Left} style={hs} />}
      {showSource && <Handle type="source" position={Position.Right} style={hs} />}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, px: 1.5, pt: 1.25, pb: 1 }}>
        <Box
          sx={{
            width: 22,
            height: 22,
            borderRadius: '6px',
            bgcolor: `${accent}22`,
            color: accent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            '& svg': { fontSize: 14 },
          }}
        >
          {icon}
        </Box>
        <Typography sx={{ fontWeight: 700, fontSize: '12.5px', color: 'text.primary' }} noWrap>
          {title}
        </Typography>
      </Box>
      <Box sx={{ px: 1.5, pb: 1.5 }}>{children}</Box>
    </Box>
  );
};

const Preview = ({ text, placeholder }: { text?: string; placeholder: string }) => (
  <Box
    sx={{
      bgcolor: 'action.hover',
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: '8px',
      p: 1,
      fontSize: '11.5px',
      color: text ? 'text.primary' : 'text.secondary',
      lineHeight: 1.45,
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
      maxHeight: 90,
      overflow: 'hidden',
      mb: 0.75,
    }}
  >
    {text || placeholder}
  </Box>
);

// A row with its own source handle on the card's right edge.
export const OutputRow = ({ handleId, accent, label, muted }: { handleId: string; accent: string; label: string; muted?: boolean }) => {
  const hs = useHandleStyle(muted ? '#9e9e9e' : accent);
  return (
    <Box sx={{ position: 'relative', mx: -1.5, px: 1.5, py: 0.4 }}>
      <Box
        sx={{
          fontSize: '11px',
          fontWeight: 600,
          color: muted ? 'text.secondary' : 'text.primary',
          bgcolor: muted ? 'transparent' : `${accent}12`,
          border: '1px solid',
          borderColor: muted ? 'divider' : `${accent}44`,
          borderStyle: muted ? 'dashed' : 'solid',
          borderRadius: '7px',
          px: 1,
          py: 0.5,
          pr: 2,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </Box>
      <Handle
        type="source"
        id={handleId}
        position={Position.Right}
        style={{ ...hs, right: -7, top: '50%', transform: 'translateY(-50%)' }}
      />
    </Box>
  );
};

// Tell ReactFlow to re-measure handles whenever the set of outputs changes.
const useHandleRefresh = (id: string, handleIds: string[]) => {
  const update = useUpdateNodeInternals();
  const key = handleIds.join('|');
  useEffect(() => {
    update(id);
  }, [id, key, update]);
};

const ButtonsNode = ({ id, data }: any) => {
  const accent = '#16a34a';
  const opts: any[] = (data.buttons || []).filter((b: any) => b?.id);
  useHandleRefresh(id, [...opts.map((o) => o.id), 'invalid']);
  return (
    <Shell title="Buttons" icon={<ButtonsIcon />} accent={accent}>
      <Preview text={data.body} placeholder="Question text…" />
      {opts.length === 0 && <Typography sx={{ fontSize: 11, color: 'error.main' }}>Add at least one button</Typography>}
      {opts.map((o) => (
        <OutputRow key={o.id} handleId={o.id} accent={accent} label={o.title || '(untitled)'} />
      ))}
      <OutputRow handleId="invalid" accent={accent} label="No valid reply (optional)" muted />
    </Shell>
  );
};

const ListNode = ({ id, data }: any) => {
  const accent = '#0d9488';
  const rows: any[] = (data.rows || []).filter((r: any) => r?.id);
  useHandleRefresh(id, [...rows.map((r) => r.id), 'invalid']);
  return (
    <Shell title="List Menu" icon={<ListIcon />} accent={accent}>
      <Preview text={data.body} placeholder="Question text…" />
      <Chip label={data.buttonText || 'View options'} size="small" sx={{ height: 20, fontSize: 10, mb: 0.5 }} />
      {rows.length === 0 && <Typography sx={{ fontSize: 11, color: 'error.main' }}>Add at least one option</Typography>}
      {rows.map((r) => (
        <OutputRow key={r.id} handleId={r.id} accent={accent} label={r.title || '(untitled)'} />
      ))}
      <OutputRow handleId="invalid" accent={accent} label="No valid reply (optional)" muted />
    </Shell>
  );
};

const InputNode = ({ id, type, data }: any) => {
  const accent = '#7c3aed';
  const meta = INPUT_META[type] || INPUT_META.inputName;
  useHandleRefresh(id, ['valid', 'invalid']);
  return (
    <Shell title={meta.title} icon={meta.icon} accent={accent}>
      <Preview text={data.question} placeholder={meta.question} />
      {data.variableName && (
        <Typography sx={{ fontSize: 10.5, fontFamily: 'monospace', color: 'text.secondary', mb: 0.5 }}>
          saves {`{{${data.variableName}}}`}
        </Typography>
      )}
      <OutputRow handleId="valid" accent={accent} label="✓ Valid answer" />
      <OutputRow handleId="invalid" accent={accent} label="✗ Still invalid after retries (optional)" muted />
    </Shell>
  );
};

const SWITCH_LABELS: Record<string, string> = {
  equals: '=',
  contains: 'contains',
  starts_with: 'starts with',
  ends_with: 'ends with',
  greater_than: '>',
  less_than: '<',
  is_empty: 'is empty',
};

const SwitchNode = ({ id, data }: any) => {
  const accent = '#db2777';
  const cases: any[] = (data.cases || []).filter((c: any) => c?.id);
  useHandleRefresh(id, [...cases.map((c) => c.id), 'default']);
  const subject = data.source === 'variable' && data.variable ? `{{${data.variable}}}` : 'reply';
  return (
    <Shell title="Switch" icon={<SwitchIcon />} accent={accent}>
      <Typography sx={{ fontSize: 10.5, color: 'text.secondary', mb: 0.5 }}>Checks: {subject}</Typography>
      {cases.map((c, i) => (
        <OutputRow
          key={c.id}
          handleId={c.id}
          accent={accent}
          label={`${i + 1}. ${SWITCH_LABELS[c.matchType] || '='} ${c.matchType === 'is_empty' ? '' : `"${c.value || ''}"`}`}
        />
      ))}
      <OutputRow handleId="default" accent={accent} label="Default (no match)" muted />
    </Shell>
  );
};

const RandomSplitNode = ({ id, data }: any) => {
  const accent = '#ea580c';
  const branches: any[] = (data.branches || []).filter((b: any) => b?.id);
  const total = branches.reduce((s, b) => s + Math.max(0, Number(b.weight) || 0), 0);
  useHandleRefresh(id, branches.map((b) => b.id));
  return (
    <Shell title="Random Split" icon={<ShuffleIcon />} accent={accent}>
      {branches.map((b) => (
        <OutputRow
          key={b.id}
          handleId={b.id}
          accent={accent}
          label={`${b.label || b.id} · ${total > 0 ? Math.round(((Number(b.weight) || 0) / total) * 100) : Math.round(100 / branches.length)}%`}
        />
      ))}
    </Shell>
  );
};

const MediaNode = ({ data }: any) => {
  const accent = '#0ea5e9';
  const t = data.mediaType || 'image';
  return (
    <Shell title="Send Media" icon={<MediaIcon />} accent={accent} showSource>
      <Chip label={t.toUpperCase()} size="small" sx={{ height: 20, fontSize: 10, fontWeight: 700, mb: 0.75, bgcolor: `${accent}18`, color: accent }} />
      {t === 'image' && data.url && !String(data.url).includes('{{') ? (
        <Box component="img" src={data.url} alt="" sx={{ width: '100%', maxHeight: 110, objectFit: 'cover', borderRadius: '8px', mb: 0.5 }} />
      ) : (
        <Preview text={data.url} placeholder="Media URL…" />
      )}
      {data.caption && t !== 'audio' && <Typography sx={{ fontSize: 11, color: 'text.secondary' }} noWrap>{data.caption}</Typography>}
    </Shell>
  );
};

const AiResponseNode = ({ data }: any) => (
  <Shell title="AI Response" icon={<AiResponseIcon />} accent="#8b5cf6" showSource>
    <Preview text={data.instructions} placeholder="Instructions for the AI…" />
    {data.variableName && (
      <Typography sx={{ fontSize: 10.5, fontFamily: 'monospace', color: 'text.secondary' }}>saves {`{{${data.variableName}}}`}</Typography>
    )}
  </Shell>
);

const UpdateContactNode = ({ data }: any) => {
  const set = ['name', 'var1', 'var2', 'var3', 'var4', 'var5'].filter((k) => String(data[k] || '').trim());
  return (
    <Shell title="Update Contact" icon={<ContactIcon />} accent="#2563eb" showSource>
      {set.length === 0 ? (
        <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>No fields set</Typography>
      ) : (
        set.map((k) => (
          <Typography key={k} sx={{ fontSize: 11, fontFamily: 'monospace' }} noWrap>
            {k} ← {data[k]}
          </Typography>
        ))
      )}
      {data.phonebookName && (
        <Chip label={`+ ${data.phonebookName}`} size="small" sx={{ height: 20, fontSize: 10, mt: 0.5 }} />
      )}
    </Shell>
  );
};

const EndNode = () => (
  <Shell title="End" icon={<EndIcon />} accent="#dc2626" minWidth={180}>
    <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Flow ends here. The next message starts over.</Typography>
  </Shell>
);

// Repaired cards for existing nodes (they now show the fields the engine uses).
const ChatLabelsCard = ({ data }: any) => {
  const add: string[] = (data.labelsToAdd || []).map((l: any) => l?.title).filter(Boolean);
  const legacy: string[] = Array.isArray(data.labels) ? data.labels.filter(Boolean) : [];
  const remove: string[] = (data.labelsToRemove || []).map((l: any) => l?.title).filter(Boolean);
  const shown = add.length ? add : legacy;
  return (
    <Shell title="Add Tag (Chat Labels)" icon={<LabelIcon />} accent="#ff9800" showSource>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
        {shown.map((l, i) => (
          <Chip key={`a${i}`} label={`+ ${l}`} size="small" sx={{ height: 20, fontSize: 10, bgcolor: '#fff3e0', color: '#e65100' }} />
        ))}
        {remove.map((l, i) => (
          <Chip key={`r${i}`} label={`− ${l}`} size="small" sx={{ height: 20, fontSize: 10 }} />
        ))}
        {!shown.length && !remove.length && <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>No labels selected</Typography>}
      </Box>
    </Shell>
  );
};

const AgentTransferCard = ({ data }: any) => {
  const text = data.toAll
    ? 'Assign to all active agents'
    : data.autoAgentSelect
      ? 'Assign to a random active agent'
      : data.agentData?.name || data.agentData?.email
        ? `Assign to ${data.agentData.name || data.agentData.email}`
        : 'Select an agent';
  return (
    <Shell title="Assign Agent" icon={<AgentIcon />} accent="#ff9800" showSource>
      <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{text}</Typography>
    </Shell>
  );
};

const SendEmailCard = ({ data }: any) => (
  <Shell title="Send Email" icon={<EmailIcon />} accent="#0288d1" showSource>
    <Preview text={data.to || data.toEmail} placeholder="recipient@example.com" />
    <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }} noWrap>
      {data.subject || 'No subject'} · {data.host ? `via ${data.host}` : 'SMTP not set'}
    </Typography>
  </Shell>
);

const DisableAutoReplyCard = ({ data }: any) => (
  <Shell title="Disable Auto-Reply" icon={<BlockIcon />} accent="#f44336" minWidth={210}>
    <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
      Bot paused for {Number(data.hours) || 0}h {Number(data.minutes) || 0}m
    </Typography>
  </Shell>
);

export const extraNodeTypes = {
  media: MediaNode,
  buttons: ButtonsNode,
  list: ListNode,
  inputName: InputNode,
  inputEmail: InputNode,
  inputPhone: InputNode,
  inputNumber: InputNode,
  inputDate: InputNode,
  switch: SwitchNode,
  randomSplit: RandomSplitNode,
  aiResponse: AiResponseNode,
  updateContact: UpdateContactNode,
  end: EndNode,
  chatLabels: ChatLabelsCard,
  agentTransfer: AgentTransferCard,
  sendEmail: SendEmailCard,
  disableAutoReply: DisableAutoReplyCard,
};

// ── Settings panel ───────────────────────────────────────────────────────────
// Types whose settings editors live in this file. FlowBuilder must not render
// its own (older) editor block for these.
export const SETTINGS_OWNED_TYPES = new Set<string>([
  ...EXTRA_NODE_DEFS.map((d) => d.type),
  'condition',
  'chatLabels',
  'agentTransfer',
  'disableAutoReply',
  'httpRequest',
  'sendEmail',
  'googleSheets',
]);

type Update = (nodeId: string, data: any) => void;
type EditorProps = { node: Node; update: Update; onRemoveHandle: (nodeId: string, handleId: string) => void };

const fieldSx = {
  mb: 2,
  '& .MuiInputLabel-root': { fontSize: '13px' },
  '& .MuiOutlinedInput-root': { fontSize: '13px', borderRadius: '8px' },
};

const Section = ({ children }: { children: ReactNode }) => (
  <Typography
    variant="caption"
    sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}
  >
    {children}
  </Typography>
);

const Field = ({
  label,
  value,
  onChange,
  max,
  multiline,
  rows,
  placeholder,
  helper,
  type,
  mono,
}: {
  label: string;
  value: any;
  onChange: (v: string) => void;
  max?: number;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  helper?: string;
  type?: string;
  mono?: boolean;
}) => {
  const len = String(value ?? '').length;
  const helperText = [helper, max ? `${len}/${max}` : ''].filter(Boolean).join(' · ');
  return (
    <TextField
      fullWidth
      size="small"
      label={label}
      value={value ?? ''}
      type={type}
      multiline={multiline}
      rows={rows}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      helperText={helperText || undefined}
      error={!!max && len > max}
      slotProps={{ htmlInput: max ? { maxLength: max } : undefined }}
      sx={{ ...fieldSx, ...(mono ? { '& .MuiOutlinedInput-root': { ...fieldSx['& .MuiOutlinedInput-root'], fontFamily: 'monospace', fontSize: '12px' } } : {}) }}
    />
  );
};

const VarField = ({ label = 'Save answer to variable', value, onChange, helper }: { label?: string; value: any; onChange: (v: string) => void; helper?: string }) => (
  <Field
    label={label}
    value={value}
    onChange={(v) => onChange(cleanVar(v))}
    mono
    placeholder="e.g. loan_type"
    helper={helper || (value ? `Use {{${value}}} in later messages` : 'Letters, numbers and _ only')}
  />
);

const SelectField = ({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: any;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) => (
  <FormControl fullWidth size="small" sx={{ mb: 2 }}>
    <InputLabel sx={{ fontSize: '13px' }}>{label}</InputLabel>
    <Select value={value ?? ''} label={label} onChange={(e) => onChange(String(e.target.value))} sx={{ fontSize: '13px', borderRadius: '8px' }}>
      {options.map((o) => (
        <MenuItem key={o.value} value={o.value} sx={{ fontSize: '13px' }}>
          {o.label}
        </MenuItem>
      ))}
    </Select>
  </FormControl>
);

const Hint = ({ children, severity = 'info' }: { children: ReactNode; severity?: 'info' | 'warning' | 'success' }) => (
  <Alert severity={severity} sx={{ mb: 2, py: 0.25, fontSize: '12px', borderRadius: '8px', '& .MuiAlert-message': { fontSize: '12px' } }}>
    {children}
  </Alert>
);

const RetrySettings = ({ d, set, messageKey, messageLabel }: { d: any; set: (p: any) => void; messageKey: string; messageLabel: string }) => (
  <>
    <Field label={messageLabel} value={d[messageKey]} onChange={(v) => set({ [messageKey]: v })} multiline rows={2} placeholder="Leave blank for the default message" />
    <Field
      label="Max retries"
      type="number"
      value={d.maxRetries ?? 2}
      onChange={(v) => set({ maxRetries: Math.max(0, Math.min(10, parseInt(v, 10) || 0)) })}
      helper='After this many wrong replies, the "invalid" path is used if it is connected'
    />
  </>
);

// Buttons / List
const OptionsEditor = ({ node, update, onRemoveHandle, kind }: EditorProps & { kind: 'buttons' | 'list' }) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  const key = kind === 'buttons' ? 'buttons' : 'rows';
  const opts: any[] = d[key] || [];
  const max = kind === 'buttons' ? LIMITS.maxButtons : LIMITS.maxRows;
  const titleMax = kind === 'buttons' ? LIMITS.buttonTitle : LIMITS.rowTitle;

  const setOpt = (i: number, patch: any) => set({ [key]: opts.map((o, j) => (j === i ? { ...o, ...patch } : o)) });
  const removeOpt = (i: number) => {
    onRemoveHandle(node.id, opts[i].id);
    set({ [key]: opts.filter((_, j) => j !== i) });
  };
  const addOpt = () =>
    set({
      [key]: [...opts, kind === 'buttons' ? { id: rid('btn'), title: `Option ${opts.length + 1}` } : { id: rid('row'), title: `Option ${opts.length + 1}`, description: '' }],
    });

  const titles = opts.map((o) => String(o.title || '').trim().toLowerCase()).filter(Boolean);
  const hasDupes = new Set(titles).size !== titles.length;

  return (
    <>
      <Section>{kind === 'buttons' ? 'Buttons message' : 'List message'}</Section>
      <Field label="Message text" value={d.body} onChange={(v) => set({ body: v })} multiline rows={3} max={LIMITS.body} placeholder="What would you like to do?" />
      <Field label="Header (optional)" value={d.header} onChange={(v) => set({ header: v })} max={LIMITS.header} />
      <Field label="Footer (optional)" value={d.footer} onChange={(v) => set({ footer: v })} max={LIMITS.footer} />
      {kind === 'list' && (
        <>
          <Field label="Menu button text" value={d.buttonText} onChange={(v) => set({ buttonText: v })} max={LIMITS.listButton} placeholder="View options" />
          <Field label="Section title" value={d.sectionTitle} onChange={(v) => set({ sectionTitle: v })} max={LIMITS.sectionTitle} placeholder="Options" />
        </>
      )}

      <Section>
        {kind === 'buttons' ? 'Buttons' : 'Options'} ({opts.length}/{max})
      </Section>
      {opts.map((o, i) => (
        <Box key={o.id} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '8px', p: 1.25, pb: 0.25, mb: 1.25 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
            <Box sx={{ flex: 1 }}>
              <Field label={`Title ${i + 1}`} value={o.title} onChange={(v) => setOpt(i, { title: v })} max={titleMax} />
              {kind === 'list' && (
                <Field label="Description (optional)" value={o.description} onChange={(v) => setOpt(i, { description: v })} max={LIMITS.rowDescription} />
              )}
            </Box>
            <Tooltip title="Remove">
              <span>
                <IconButton size="small" onClick={() => removeOpt(i)} disabled={opts.length <= 1} sx={{ mt: 0.5 }}>
                  <RemoveIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        </Box>
      ))}
      {hasDupes && <Hint severity="warning">Two options have the same title. Customers' replies are matched by title, so make each one different.</Hint>}
      <Button size="small" startIcon={<AddIcon />} onClick={addOpt} disabled={opts.length >= max} sx={{ mb: 2, textTransform: 'none' }}>
        Add {kind === 'buttons' ? 'button' : 'option'}
      </Button>
      <Hint>Connect each {kind === 'buttons' ? 'button' : 'option'} on the card to its next step. Customers can also reply with the option number.</Hint>

      <Section>Reply handling</Section>
      <VarField label="Save chosen option to variable (optional)" value={d.variableName} onChange={(v) => set({ variableName: v })} />
      <RetrySettings d={d} set={set} messageKey="invalidMessage" messageLabel="Message when the reply isn't an option" />
    </>
  );
};

const InputEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  const meta = INPUT_META[node.type || ''] || INPUT_META.inputName;
  return (
    <>
      <Section>{meta.title}</Section>
      <Field label="Question" value={d.question} onChange={(v) => set({ question: v })} multiline rows={3} max={4096} placeholder={meta.question} />
      <VarField value={d.variableName} onChange={(v) => set({ variableName: v })} />
      {meta.kind === 'phone' && (
        <Field
          label="Default country code"
          value={d.defaultCountryCode}
          onChange={(v) => set({ defaultCountryCode: v.replace(/[^\d]/g, '') })}
          placeholder="91"
          helper="Added in front of 10-digit numbers"
        />
      )}
      {meta.kind === 'number' && (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Field label="Minimum (optional)" type="number" value={d.min} onChange={(v) => set({ min: v })} />
          <Field label="Maximum (optional)" type="number" value={d.max} onChange={(v) => set({ max: v })} />
        </Box>
      )}
      {meta.kind === 'date' && (
        <>
          <SelectField
            label="Save as"
            value={d.dateFormat || 'DD/MM/YYYY'}
            onChange={(v) => set({ dateFormat: v })}
            options={[
              { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
              { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
            ]}
          />
          <SelectField
            label="Allowed dates"
            value={d.dateRule || ''}
            onChange={(v) => set({ dateRule: v })}
            options={[
              { value: '', label: 'Any date' },
              { value: 'future', label: 'Today or later' },
              { value: 'past', label: 'Today or earlier' },
            ]}
          />
        </>
      )}
      <RetrySettings d={d} set={set} messageKey="errorMessage" messageLabel="Message when the answer is invalid" />
      <Hint>Connect "Valid answer" to the next step. If the "invalid" path isn't connected, the bot keeps asking.</Hint>
    </>
  );
};

const SwitchEditor = ({ node, update, onRemoveHandle }: EditorProps) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  const cases: any[] = d.cases || [];
  const setCase = (i: number, patch: any) => set({ cases: cases.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  return (
    <>
      <Section>Switch</Section>
      <SelectField
        label="Check"
        value={d.source || 'reply'}
        onChange={(v) => set({ source: v })}
        options={[
          { value: 'reply', label: "The customer's last reply" },
          { value: 'variable', label: 'A saved variable' },
        ]}
      />
      {d.source === 'variable' && <VarField label="Variable name" value={d.variable} onChange={(v) => set({ variable: v })} helper="Without braces, e.g. loan_type" />}
      <Section>Cases (checked top to bottom)</Section>
      {cases.map((c, i) => (
        <Box key={c.id} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '8px', p: 1.25, pb: 0.25, mb: 1.25 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Typography sx={{ fontSize: 12, fontWeight: 600 }}>Case {i + 1}</Typography>
            <IconButton
              size="small"
              disabled={cases.length <= 1}
              onClick={() => {
                onRemoveHandle(node.id, c.id);
                set({ cases: cases.filter((_, j) => j !== i) });
              }}
            >
              <RemoveIcon fontSize="small" />
            </IconButton>
          </Box>
          <SelectField
            label="Condition"
            value={c.matchType || 'equals'}
            onChange={(v) => setCase(i, { matchType: v })}
            options={Object.entries(SWITCH_LABELS).map(([value]) => ({
              value,
              label: { equals: 'Equals', contains: 'Contains', starts_with: 'Starts with', ends_with: 'Ends with', greater_than: 'Greater than (number)', less_than: 'Less than (number)', is_empty: 'Is empty' }[value] as string,
            }))}
          />
          {c.matchType !== 'is_empty' && <Field label="Value" value={c.value} onChange={(v) => setCase(i, { value: v })} placeholder="e.g. Personal Loan" />}
        </Box>
      ))}
      <Button size="small" startIcon={<AddIcon />} onClick={() => set({ cases: [...cases, { id: rid('case'), matchType: 'equals', value: '' }] })} sx={{ mb: 2, textTransform: 'none' }}>
        Add case
      </Button>
      <Hint>Text comparisons ignore upper/lower case. Connect "Default" for replies that match no case.</Hint>
    </>
  );
};

const RandomSplitEditor = ({ node, update, onRemoveHandle }: EditorProps) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  const branches: any[] = d.branches || [];
  const total = branches.reduce((s, b) => s + Math.max(0, Number(b.weight) || 0), 0);
  const setBr = (i: number, patch: any) => set({ branches: branches.map((b, j) => (j === i ? { ...b, ...patch } : b)) });
  return (
    <>
      <Section>Random split</Section>
      {branches.map((b, i) => (
        <Box key={b.id} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
          <Field label="Label" value={b.label} onChange={(v) => setBr(i, { label: v })} />
          <Box sx={{ width: 110, flexShrink: 0 }}>
            <Field
              label="Weight"
              type="number"
              value={b.weight}
              onChange={(v) => setBr(i, { weight: Math.max(0, Number(v) || 0) })}
              helper={total > 0 ? `${Math.round(((Number(b.weight) || 0) / total) * 100)}%` : ''}
            />
          </Box>
          <IconButton
            size="small"
            sx={{ mt: 0.5 }}
            disabled={branches.length <= 2}
            onClick={() => {
              onRemoveHandle(node.id, b.id);
              set({ branches: branches.filter((_, j) => j !== i) });
            }}
          >
            <RemoveIcon fontSize="small" />
          </IconButton>
        </Box>
      ))}
      <Button
        size="small"
        startIcon={<AddIcon />}
        disabled={branches.length >= 5}
        onClick={() => set({ branches: [...branches, { id: rid('br'), label: String.fromCharCode(65 + branches.length), weight: 50 }] })}
        sx={{ mb: 2, textTransform: 'none' }}
      >
        Add branch
      </Button>
      <VarField label="Save chosen branch label to variable (optional)" value={d.variableName} onChange={(v) => set({ variableName: v })} />
      <Hint>Only connected branches are used. Weights are relative (50/50, 70/30…).</Hint>
    </>
  );
};

const MEDIA_ACCEPT: Record<string, string> = {
  image: 'image/jpeg,image/png',
  video: 'video/mp4,video/3gpp',
  audio: 'audio/aac,audio/mp4,audio/mpeg,audio/amr,audio/ogg',
  document: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt',
};

const MediaEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  const t = d.mediaType || 'image';
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const onFile = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await client.post('/api/inbox/upload_media', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.data?.success && res.data?.url) {
        set({ url: res.data.url, ...(t === 'document' && !d.filename ? { filename: file.name } : {}) });
        toast.success('File uploaded');
      } else {
        toast.error(res.data?.msg || 'Upload failed');
      }
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <>
      <Section>Media</Section>
      <SelectField
        label="Media type"
        value={t}
        onChange={(v) => set({ mediaType: v })}
        options={[
          { value: 'image', label: 'Image (JPG/PNG)' },
          { value: 'video', label: 'Video (MP4)' },
          { value: 'audio', label: 'Audio' },
          { value: 'document', label: 'Document (PDF, DOC…)' },
        ]}
      />
      <Field label="File URL" value={d.url} onChange={(v) => set({ url: v })} placeholder="https://…" mono helper="Must be a public https link" />
      <input ref={fileRef} type="file" hidden accept={MEDIA_ACCEPT[t]} onChange={(e) => onFile(e.target.files?.[0])} />
      <Button
        size="small"
        variant="outlined"
        startIcon={uploading ? <CircularProgress size={14} /> : <UploadIcon />}
        disabled={uploading}
        onClick={() => fileRef.current?.click()}
        sx={{ mb: 2, textTransform: 'none' }}
      >
        Upload file
      </Button>
      {t !== 'audio' && <Field label="Caption (optional)" value={d.caption} onChange={(v) => set({ caption: v })} multiline rows={2} max={1024} />}
      {t === 'document' && <Field label="File name shown to customer" value={d.filename} onChange={(v) => set({ filename: v })} placeholder="Brochure.pdf" />}
      <Hint>Uploaded files are served from this server, so it must be reachable over https (e.g. your domain or ngrok).</Hint>
    </>
  );
};

const AiResponseEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  return (
    <>
      <Section>AI response</Section>
      <Field
        label="Instructions for the AI"
        value={d.instructions}
        onChange={(v) => set({ instructions: v })}
        multiline
        rows={5}
        placeholder="You are the assistant for Eswari Capital. Answer loan questions briefly. Never promise approval or interest rates."
        helper="Business context, tone and rules. {{variables}} are allowed."
      />
      <Field
        label="Messages of history to include"
        type="number"
        value={d.contextMessages ?? 6}
        onChange={(v) => set({ contextMessages: Math.max(1, Math.min(20, parseInt(v, 10) || 6)) })}
      />
      <Field label="OpenRouter model (optional)" value={d.model} onChange={(v) => set({ model: v })} mono placeholder="google/gemini-2.0-flash-exp:free" helper="Blank = model saved on the Lead Auto-Call page" />
      <FormControlLabel
        control={<Switch size="small" checked={d.sendReply !== false} onChange={(e) => set({ sendReply: e.target.checked })} />}
        label={<Typography sx={{ fontSize: 13 }}>Send the reply to the customer</Typography>}
        sx={{ mb: 1.5 }}
      />
      <VarField label="Save reply to variable (optional)" value={d.variableName} onChange={(v) => set({ variableName: v })} />
      <Field label="Fallback message if AI fails (optional)" value={d.fallbackMessage} onChange={(v) => set({ fallbackMessage: v })} multiline rows={2} />
      <Hint>Uses the OpenRouter key saved once on Lead Auto-Call → AI Calling API Keys (Gemini key as backup).</Hint>
    </>
  );
};

const UpdateContactEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  const [books, setBooks] = useState<any[]>([]);
  useEffect(() => {
    client
      .get('/api/phonebook/get_by_uid')
      .then((r) => setBooks(r.data?.data || []))
      .catch(() => setBooks([]));
  }, []);
  return (
    <>
      <Section>Update contact</Section>
      <Field label="Name" value={d.name} onChange={(v) => set({ name: v })} placeholder="{{customer_name}}" helper="Also renames the chat in the inbox" />
      {['var1', 'var2', 'var3', 'var4', 'var5'].map((k) => (
        <Field key={k} label={`${k} (optional)`} value={d[k]} onChange={(v) => set({ [k]: v })} placeholder={k === 'var1' ? '{{loan_type}}' : ''} />
      ))}
      <SelectField
        label="Also add to phonebook (optional)"
        value={d.phonebookId ? String(d.phonebookId) : ''}
        onChange={(v) => {
          const b = books.find((x) => String(x.id) === v);
          set({ phonebookId: v || '', phonebookName: b?.name || '' });
        }}
        options={[{ value: '', label: 'Don’t add to a phonebook' }, ...books.map((b) => ({ value: String(b.id), label: b.name }))]}
      />
      <Hint>Use {'{{variable}}'} values collected earlier. Fields left blank, or whose variable was never collected, are not changed.</Hint>
    </>
  );
};

const ConditionEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  const useVar = !!d.variable?.active;
  return (
    <>
      <Section>Condition</Section>
      <Field label="Label" value={d.conditionLabel} onChange={(v) => set({ conditionLabel: v })} placeholder="Wants a loan?" />
      <FormControlLabel
        control={
          <Switch
            size="small"
            checked={useVar}
            onChange={(e) =>
              set({ variable: { active: e.target.checked, name: d.variable?.name || '', message: d.variable?.name ? `{{${d.variable.name}}}` : '' } })
            }
          />
        }
        label={<Typography sx={{ fontSize: 13 }}>Check a saved variable instead of the reply</Typography>}
        sx={{ mb: 1.5 }}
      />
      {useVar && (
        <VarField
          label="Variable name"
          value={d.variable?.name}
          onChange={(v) => set({ variable: { active: true, name: v, message: v ? `{{${v}}}` : '' } })}
          helper="Without braces, e.g. loan_type"
        />
      )}
      <SelectField
        label="Match type"
        value={d.matchType || 'Contains'}
        onChange={(v) => set({ matchType: v })}
        options={['Exact Match', 'Contains', 'Starts With', 'Ends With'].map((v) => ({ value: v, label: v }))}
      />
      <Field label="Value" value={d.conditionValue} onChange={(v) => set({ conditionValue: v })} placeholder="e.g. loan" />
      <Hint>Top output = match, bottom output = everything else. Comparison ignores upper/lower case. For more than two paths use Switch.</Hint>
    </>
  );
};

const ChatLabelsEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  const [tags, setTags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    client
      .get('/api/user/get_chat_tags')
      .then((r) => setTags(r.data?.data || []))
      .catch(() => setTags([]))
      .finally(() => setLoading(false));
  }, []);
  const ac = (key: 'labelsToAdd' | 'labelsToRemove', label: string) => (
    <Autocomplete
      multiple
      size="small"
      loading={loading}
      options={tags}
      value={(d[key] || []).filter((l: any) => l && l.id)}
      getOptionLabel={(o: any) => o?.title || ''}
      isOptionEqualToValue={(a: any, b: any) => a.id === b.id}
      onChange={(_e, v) => update(node.id, { [key]: v, labels: [] })}
      renderInput={(params) => <TextField {...params} label={label} sx={fieldSx} />}
    />
  );
  return (
    <>
      <Section>Add tag (chat labels)</Section>
      {ac('labelsToAdd', 'Labels to add')}
      {ac('labelsToRemove', 'Labels to remove')}
      {Array.isArray(d.labels) && d.labels.filter(Boolean).length > 0 && !(d.labelsToAdd || []).length && (
        <Hint>This node adds by name: {d.labels.filter(Boolean).join(', ')}. Missing labels are created automatically.</Hint>
      )}
      {!loading && tags.length === 0 && <Hint severity="warning">No labels yet. Create labels in the inbox first.</Hint>}
    </>
  );
};

const AgentEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  const mode = d.toAll ? 'all' : d.autoAgentSelect ? 'auto' : 'specific';
  const [agents, setAgents] = useState<any[]>([]);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (mode !== 'specific') return;
    client
      .get('/api/agent/get_my_agents')
      .then((r) => {
        if (Array.isArray(r.data?.data)) setAgents(r.data.data);
        else setErr(r.data?.msg || 'Could not load agents');
      })
      .catch(() => setErr('Could not load agents'));
  }, [mode]);
  return (
    <>
      <Section>Assign agent</Section>
      <SelectField
        label="Assign to"
        value={mode}
        onChange={(v) => update(node.id, { mode: v, autoAgentSelect: v === 'auto', toAll: v === 'all' })}
        options={[
          { value: 'auto', label: 'A random active agent' },
          { value: 'all', label: 'All active agents' },
          { value: 'specific', label: 'A specific agent' },
        ]}
      />
      {mode === 'specific' && (
        <SelectField
          label="Agent"
          value={d.agentData?.uid || ''}
          onChange={(v) => {
            const a = agents.find((x) => x.uid === v);
            if (a) update(node.id, { agentData: { uid: a.uid, name: a.name, email: a.email } });
          }}
          options={agents.map((a) => ({ value: a.uid, label: `${a.name || a.email}${a.is_active ? '' : ' (inactive)'}` }))}
        />
      )}
      {err && <Hint severity="warning">{err}</Hint>}
      <Hint>The chat is assigned in the inbox, then the flow continues to the next node (e.g. "An advisor will contact you").</Hint>
    </>
  );
};

const DisableAutoReplyEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  return (
    <>
      <Section>Disable auto-reply</Section>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Field label="Hours" type="number" value={d.hours ?? 24} onChange={(v) => update(node.id, { hours: Math.max(0, parseInt(v, 10) || 0) })} />
        <Field label="Minutes" type="number" value={d.minutes ?? 0} onChange={(v) => update(node.id, { minutes: Math.max(0, Math.min(59, parseInt(v, 10) || 0)) })} />
      </Box>
      <Hint>The bot stops replying to this contact for this long so a human can take over.</Hint>
    </>
  );
};

const KeyValueList = ({
  items,
  onChange,
  keyLabel,
  valueLabel,
  keyPlaceholder,
  valuePlaceholder,
  cleanKey,
  addLabel,
}: {
  items: any[];
  onChange: (items: any[]) => void;
  keyLabel: string;
  valueLabel: string;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  cleanKey?: (s: string) => string;
  addLabel: string;
}) => (
  <>
    {items.map((it, i) => (
      <Box key={it.id || i} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
        <Field
          label={keyLabel}
          value={it.key}
          placeholder={keyPlaceholder}
          onChange={(v) => onChange(items.map((x, j) => (j === i ? { ...x, key: cleanKey ? cleanKey(v) : v } : x)))}
          mono
        />
        <Field label={valueLabel} value={it.value} placeholder={valuePlaceholder} onChange={(v) => onChange(items.map((x, j) => (j === i ? { ...x, value: v } : x)))} mono />
        <IconButton size="small" sx={{ mt: 0.5 }} onClick={() => onChange(items.filter((_, j) => j !== i))}>
          <RemoveIcon fontSize="small" />
        </IconButton>
      </Box>
    ))}
    <Button size="small" startIcon={<AddIcon />} onClick={() => onChange([...items, { id: rid('kv'), key: '', value: '' }])} sx={{ mb: 2, textTransform: 'none' }}>
      {addLabel}
    </Button>
  </>
);

const HttpEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  const method = d.method || 'GET';
  const raw = d.bodyData?.raw ?? d.body ?? '';
  return (
    <>
      <Section>API request</Section>
      <SelectField label="Method" value={method} onChange={(v) => set({ method: v })} options={['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => ({ value: m, label: m }))} />
      <Field label="URL" value={d.url} onChange={(v) => set({ url: v })} mono placeholder="https://api.example.com/leads?phone={{senderMobile}}" />
      <Section>Headers</Section>
      <KeyValueList items={d.headers || []} onChange={(headers) => set({ headers })} keyLabel="Header" valueLabel="Value" keyPlaceholder="Authorization" valuePlaceholder="Bearer …" addLabel="Add header" />
      {method !== 'GET' && method !== 'DELETE' && (
        <>
          <SelectField
            label="Body type"
            value={d.contentType || 'application/json'}
            onChange={(v) => set({ contentType: v })}
            options={[
              { value: 'application/json', label: 'JSON' },
              { value: 'application/x-www-form-urlencoded', label: 'Form URL-encoded' },
              { value: 'text/plain', label: 'Plain text' },
            ]}
          />
          <Field
            label="Body"
            value={raw}
            onChange={(v) => set({ bodyInputMode: 'raw', bodyData: { ...(d.bodyData || {}), raw: v }, body: undefined })}
            multiline
            rows={5}
            mono
            placeholder={'{\n  "name": "{{customer_name}}",\n  "phone": "{{senderMobile}}"\n}'}
            helper="Must be valid JSON for the JSON type. {{variables}} are allowed."
          />
        </>
      )}
      <Section>Save response values</Section>
      <KeyValueList
        items={d.variables || []}
        onChange={(variables) => set({ variables })}
        keyLabel="Variable"
        valueLabel="Response path"
        keyPlaceholder="order_status"
        valuePlaceholder="body.data.status"
        cleanKey={cleanVar}
        addLabel="Add variable"
      />
      <Hint>Response paths start with "body.", e.g. body.data.id.</Hint>
    </>
  );
};

const EmailEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  return (
    <>
      <Section>SMTP server</Section>
      <Field label="SMTP host" value={d.host} onChange={(v) => set({ host: v.trim() })} placeholder="smtp.gmail.com" />
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Field label="Port" type="number" value={d.port ?? 587} onChange={(v) => set({ port: parseInt(v, 10) || '' })} />
        <SelectField
          label="Security"
          value={d.security || 'tls'}
          onChange={(v) => set({ security: v })}
          options={[
            { value: 'tls', label: 'TLS (587)' },
            { value: 'ssl', label: 'SSL (465)' },
            { value: 'none', label: 'None' },
          ]}
        />
      </Box>
      <FormControlLabel
        control={<Switch size="small" checked={d.useAuth !== false} onChange={(e) => set({ useAuth: e.target.checked })} />}
        label={<Typography sx={{ fontSize: 13 }}>Server needs login</Typography>}
        sx={{ mb: 1.5 }}
      />
      {d.useAuth !== false && (
        <>
          <Field label="Username / email" value={d.username || d.email} onChange={(v) => set({ username: v, email: v })} />
          <Field label="Password / app password" type="password" value={d.pass} onChange={(v) => set({ pass: v })} />
        </>
      )}
      <Section>Email</Section>
      <Field label="From" value={d.from} onChange={(v) => set({ from: v })} placeholder='"Eswari Capital" <info@example.com>' />
      <Field label="To" value={d.to ?? d.toEmail} onChange={(v) => set({ to: v, toEmail: undefined })} placeholder="sales@example.com or {{customer_email}}" />
      <Field label="Subject" value={d.subject} onChange={(v) => set({ subject: v })} placeholder="New lead: {{customer_name}}" />
      <Field
        label="Body (HTML allowed)"
        value={d.html ?? d.emailBody}
        onChange={(v) => set({ html: v, emailBody: undefined })}
        multiline
        rows={5}
        placeholder={'Name: {{customer_name}}<br>Phone: {{senderMobile}}'}
      />
      <Hint>For Gmail use an App Password, not your normal password.</Hint>
    </>
  );
};

const extractSheetId = (v: string) => {
  const m = String(v || '').match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return m ? m[1] : String(v || '').trim();
};

const SheetsEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  const cols: any[] = d.sheetColumns || Object.entries(d.jsonData || {}).map(([key, value]) => ({ id: rid('col'), key, value }));

  let credInfo: { ok: boolean; email?: string; msg?: string } | null = null;
  if (d.credentials) {
    try {
      const j = JSON.parse(d.credentials);
      credInfo = j.client_email && j.private_key ? { ok: true, email: j.client_email } : { ok: false, msg: 'JSON is missing client_email or private_key' };
    } catch {
      credInfo = { ok: false, msg: 'Not valid JSON' };
    }
  }

  const setCols = (next: any[]) => {
    const jsonData: Record<string, string> = {};
    next.forEach((c, i) => {
      let k = String(c.key || '').trim() || `Column ${i + 1}`;
      while (k in jsonData) k = `${k} `;
      jsonData[k] = c.value || '';
    });
    set({ sheetColumns: next, jsonData });
  };

  return (
    <>
      <Section>Google account</Section>
      <Field
        label="Service account JSON"
        value={d.credentials}
        onChange={(v) => set({ credentials: v })}
        multiline
        rows={4}
        mono
        placeholder='Paste the whole key file: { "type": "service_account", ... }'
      />
      {credInfo?.ok && (
        <Hint severity="success">
          Share your sheet (Editor access) with <b>{credInfo.email}</b>
        </Hint>
      )}
      {credInfo && !credInfo.ok && <Hint severity="warning">{credInfo.msg}</Hint>}
      {!d.credentials && d.authUrl && <Hint>Using the credentials URL saved earlier.</Hint>}
      <Section>Sheet</Section>
      <Field label="Spreadsheet URL or ID" value={d.sheetId} onChange={(v) => set({ sheetId: extractSheetId(v) })} mono />
      <Field label="Tab name" value={d.sheetName} onChange={(v) => set({ sheetName: v })} placeholder="Sheet1" helper="Created automatically if it doesn't exist" />
      <Section>Row values (left to right)</Section>
      <KeyValueList
        items={cols}
        onChange={setCols}
        keyLabel="Column"
        valueLabel="Value"
        keyPlaceholder="Name"
        valuePlaceholder="{{customer_name}}"
        addLabel="Add column"
      />
      <Hint>Each run appends one row with these values in order.</Hint>
    </>
  );
};

const TriggerEditor = ({ node, update }: EditorProps) => {
  const d: any = node.data || {};
  const set = (patch: any) => update(node.id, patch);
  return (
    <>
      <Divider sx={{ my: 2 }} />
      <Section>Trigger</Section>
      <SelectField
        label="Start this flow on"
        value={d.triggerType || 'any'}
        onChange={(v) => set({ triggerType: v })}
        options={[
          { value: 'any', label: 'Any incoming message' },
          { value: 'keyword', label: 'Specific keywords' },
        ]}
      />
      {d.triggerType === 'keyword' && (
        <>
          <Field label="Keywords (comma separated)" value={d.keywords} onChange={(v) => set({ keywords: v })} placeholder="hi, hello, loan, menu" />
          <SelectField
            label="Match"
            value={d.keywordMatch || 'exact'}
            onChange={(v) => set({ keywordMatch: v })}
            options={[
              { value: 'exact', label: 'Message is exactly a keyword' },
              { value: 'contains', label: 'Message contains a keyword' },
            ]}
          />
          <Hint>Customers already inside the flow keep going regardless of keywords.</Hint>
        </>
      )}
    </>
  );
};

const EndEditor = () => (
  <>
    <Section>End</Section>
    <Hint>The flow stops here and the customer's progress is cleared. Their next message starts the flow again from the beginning.</Hint>
  </>
);

export const ExtraNodeSettings = ({ node, updateNodeData, onRemoveHandle }: { node: Node; updateNodeData: Update; onRemoveHandle: (nodeId: string, handleId: string) => void }) => {
  const p: EditorProps = { node, update: updateNodeData, onRemoveHandle };
  switch (node.type) {
    case 'initial':
      return <TriggerEditor {...p} />;
    case 'buttons':
      return <OptionsEditor {...p} kind="buttons" />;
    case 'list':
      return <OptionsEditor {...p} kind="list" />;
    case 'inputName':
    case 'inputEmail':
    case 'inputPhone':
    case 'inputNumber':
    case 'inputDate':
      return <InputEditor {...p} />;
    case 'switch':
      return <SwitchEditor {...p} />;
    case 'randomSplit':
      return <RandomSplitEditor {...p} />;
    case 'media':
      return <MediaEditor {...p} />;
    case 'aiResponse':
      return <AiResponseEditor {...p} />;
    case 'updateContact':
      return <UpdateContactEditor {...p} />;
    case 'end':
      return <EndEditor />;
    case 'condition':
      return <ConditionEditor {...p} />;
    case 'chatLabels':
      return <ChatLabelsEditor {...p} />;
    case 'agentTransfer':
      return <AgentEditor {...p} />;
    case 'disableAutoReply':
      return <DisableAutoReplyEditor {...p} />;
    case 'httpRequest':
      return <HttpEditor {...p} />;
    case 'sendEmail':
      return <EmailEditor {...p} />;
    case 'googleSheets':
      return <SheetsEditor {...p} />;
    default:
      return null;
  }
};
