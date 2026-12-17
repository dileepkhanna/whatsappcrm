import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import * as React from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  IconButton,
  TextField,
  List,
  ListItem,
  Chip,
  Divider,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Menu,
  ListItemText,
  SpeedDial,
  SpeedDialAction,
  Dialog,
  DialogContent,
  DialogActions,
  Tooltip,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent,
  CardActions,
  Collapse,
  Alert,
  Snackbar,
  Drawer,
  InputAdornment,
  CircularProgress,
  Badge,
  useTheme,
} from '@mui/material';
import {
  Save as SaveIcon,
  Close as CloseIcon,
  List as ListIcon,
  Add as AddIcon,
  Download as DownloadIcon,
  AutoAwesome as AIIcon,
  KeyboardArrowDown as ArrowDownIcon,
  Message as MessageIcon,
  HelpOutlined as QuestionIcon,
  CallSplit as ConditionIcon,
  FlashOn as ActionIcon,
  Settings as SettingsIcon,
  CloudDownload as CloudIcon,
  Dashboard as DashboardIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  WhatsApp as WhatsAppIcon,
  Description as FormIcon,
  SaveAlt as SaveAltIcon,
  Label as LabelIcon,
  Block as BlockIcon,
  Schedule as DelayIcon,
  Refresh as ResetIcon,
  Http as HttpIcon,
  Search as SearchIcon,
  Email as EmailIcon,
  GridOn as GoogleSheetsIcon,
  Person as AgentIcon,
  SmartToy as AIAssistantIcon,
  Storage as DatabaseIcon,
  Info as InfoIcon,
  HelpCenter as HelpCenterIcon,
  Lightbulb as LightbulbIcon,
  PlayArrow as PlayIcon,
  Stop as StopIcon,
  Undo as UndoIcon,
  Redo as RedoIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
  FitScreen as FitScreenIcon,
  Keyboard as KeyboardIcon,
  AccountTree as FlowIcon,
  Delete as DeleteIcon,
  RocketLaunch as PublishIcon,
  AutoFixHigh as TidyIcon,
  Grid4x4 as SnapIcon,
  MoreVert as MoreIcon,
  ErrorOutlined as ErrorIcon,
  WarningAmber as WarnIcon,
  CheckCircleOutlined as OkIcon,
  ViewSidebar as PaletteIcon,
  FileDownload as ExportIcon,
  FileUpload as ImportIcon,
  ContentCopy as DuplicateIcon,
  Edit as EditIcon,
} from '@mui/icons-material';
import { useParams } from 'react-router-dom';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  MarkerType,
  Connection,
  Edge,
  Node,
  Handle,
  Position,
  ReactFlowProvider,
  BackgroundVariant,
  useReactFlow,
  ConnectionLineType,
} from 'reactflow';
import type { OnConnectStartParams } from 'reactflow';
import 'reactflow/dist/style.css';
import {
  BuilderActionsContext,
  NodeQuickBar,
  NodePalette,
  QuickAddMenu,
  edgeTypes,
  DND_MIME,
  EDGE_COLOR,
} from './builder/canvasParts';
import {
  INITIAL_ID,
  blankInitialNode,
  cloneNodes,
  collectVariables,
  isInitial,
  serializeFlow,
  tidyLayout,
  validateFlow,
} from './builder/flowUtils';
import type { Issue } from './builder/flowUtils';
import { useFlowHistory } from './builder/useFlowHistory';
import { SimulatorPanel } from './builder/SimulatorPanel';
import type { SimState } from './builder/simulator';
import { PublishPanel } from './builder/PublishPanel';
import { WaMessagePreview, WaTextField, WaWallpaper, previewForNode } from './builder/whatsappUi';
import { automationAPI } from '../../api/automation.service';
import { client } from '../../api/client';
import toast from 'react-hot-toast';
import {
  EXTRA_NODE_DEFS,
  EXTRA_NODE_LABELS,
  extraNodeTypes,
  defaultDataFor,
  ExtraNodeSettings,
  SETTINGS_OWNED_TYPES,
  OutputRow,
} from './extraNodes';

// Custom node components - styled to match the reference (green WA Chatbot theme)
const InitialNode = ({ data }: any) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: '2px solid #25d366',
        borderRadius: '14px',
        p: 1.75,
        minWidth: 240,
        maxWidth: 240,
        boxShadow: '0 4px 14px rgba(37,211,102,0.15)',
        position: 'relative',
      }}
    >
      <NodeQuickBar deletable={false} />
      <Handle
        type="source"
        position={Position.Right}
        style={{
          background: '#25d366',
          width: 12,
          height: 12,
          border: `2px solid ${isDark ? '#1e2126' : 'white'}`,
          boxShadow: '0 0 0 1px #25d366',
        }}
      />

      {/* Header: icon + title + WA Chatbot badge */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Box
            sx={{
              width: 20,
              height: 20,
              borderRadius: '6px',
              background: 'linear-gradient(135deg, #25d366 0%, #008069 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FlowIcon sx={{ fontSize: 13, color: '#fff' }} />
          </Box>
          <Typography sx={{ fontWeight: 700, fontSize: '13px', color: '#008069' }}>
            Initial Node
          </Typography>
        </Box>
        <Box
          sx={{
            bgcolor: '#e7f7ee',
            color: '#087f5b',
            fontSize: '9px',
            fontWeight: 700,
            px: 0.85,
            py: 0.35,
            borderRadius: '6px',
            letterSpacing: '0.2px',
          }}
        >
          WA Chatbot
        </Box>
      </Box>

      <Typography sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontSize: '11px', fontWeight: 500 }}>
        Source
      </Typography>

      <Box
        sx={{
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '8px',
          px: 1.25,
          py: 0.85,
          mb: 1.5,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Typography sx={{ fontSize: '12.5px', color: 'text.primary', fontWeight: 500 }}>
          {data.source || 'Chatbot'}
        </Typography>
        <ArrowDownIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
      </Box>

      {/* Available Variables */}
      <Box
        sx={{
          bgcolor: '#f0f9ff',
          border: '1px solid #d0e8ff',
          borderRadius: '8px',
          p: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.75 }}>
          <InfoIcon sx={{ fontSize: 14, color: '#1976d2' }} />
          <Typography sx={{ fontSize: '11px', color: '#1976d2', fontWeight: 700 }}>
            Available Variables
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          {['{{{senderName}}}', '{{{senderMessage}}}', '{{{senderMobile}}}'].map((v: string, i: number) => (
            <Box
              key={i}
              sx={{
                bgcolor: '#e7f7ee',
                border: '1px solid #b7ebc9',
                borderRadius: '6px',
                px: 0.75,
                py: 0.3,
                fontSize: '9.5px',
                fontFamily: 'monospace',
                color: '#087f5b',
                fontWeight: 600,
              }}
            >
              {v}
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
};

// Shared node shell: green top accent + header (icon, title, duplicate/delete),
// and left/right connection handles — matches the old-bundle reference look.
const NodeShell = ({
  title,
  icon,
  accent = '#25d366',
  children,
  showTarget = true,
  showSource = true,
  minWidth = 240,
}: any) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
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
      overflow: 'hidden',
    }}
    className="nodrag-children"
  >
    <NodeQuickBar />
    {/* top accent */}
    <Box sx={{ height: 3, bgcolor: accent }} />
    {showTarget && (
      <Handle type="target" position={Position.Left} style={{ background: accent, width: 11, height: 11, border: `2px solid ${isDark ? '#1e2126' : 'white'}` }} />
    )}
    {showSource && (
      <Handle type="source" position={Position.Right} style={{ background: accent, width: 11, height: 11, border: `2px solid ${isDark ? '#1e2126' : 'white'}` }} />
    )}
    {/* header */}
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1.5, pt: 1.25, pb: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
        <Box sx={{ width: 22, height: 22, borderRadius: '6px', bgcolor: `${accent}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {icon}
        </Box>
        <Typography sx={{ fontWeight: 700, fontSize: '12.5px', color: 'text.primary' }} noWrap>
          {title}
        </Typography>
      </Box>
    </Box>
    <Box sx={{ px: 1.5, pb: 1.5 }}>{children}</Box>
  </Box>
  );
};

const MessageNode = ({ data }: any) => {
  return (
    <NodeShell title="Send Message" accent="#25d366" icon={<MessageIcon sx={{ fontSize: 14, color: '#1a9c4e' }} />}>
      <Typography sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontSize: '10.5px', fontWeight: 600 }}>
        Message
      </Typography>
      <Box
        sx={{
          bgcolor: 'action.hover',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '8px',
          p: 1.25,
          minHeight: 56,
          fontSize: '11.5px',
          color: 'text.primary',
          lineHeight: 1.5,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {data.message || 'Type your message...'}
      </Box>
    </NodeShell>
  );
};

const ConditionNode = ({ data }: any) => {
  const accent = '#9c27b0';
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <NodeShell title="Condition" accent={accent} showSource={false} icon={<ConditionIcon sx={{ fontSize: 14, color: accent }} />}>
      <Typography sx={{ color: 'text.secondary', display: 'block', mb: 0.75, fontSize: '10.5px', fontWeight: 600 }}>
        {data.conditionLabel || 'Condition 1'}
      </Typography>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
        <Chip
          label={data.matchType || 'Exact Match'}
          size="small"
          sx={{ height: 22, fontSize: '10px', bgcolor: `${accent}18`, color: accent, '& .MuiChip-label': { px: 0.75 } }}
        />
      </Box>

      <Box sx={{ bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider', borderRadius: '8px', p: 1.25, fontSize: '11.5px', color: 'text.primary', mb: 1 }}>
        {data.conditionValue || 'Value to compare...'}
      </Box>

      {/* Each branch row carries its own output handle (a = match, b = else). */}
      <OutputRow handleId="a" accent={accent} label="✓ Match" />
      <OutputRow handleId="b" accent={accent} label="Else" muted />
    </NodeShell>
  );
};

const QuestionNode = ({ data }: any) => {
  return (
    <NodeShell title="Ask Question" accent="#ff9800" icon={<QuestionIcon sx={{ fontSize: 14, color: '#e08600' }} />}>
      <Box
        sx={{
          bgcolor: '#fff8e1',
          border: '1px solid #ffe3a3',
          borderRadius: '8px',
          p: 1.25,
          minHeight: 48,
          fontSize: '11.5px',
          color: '#7a5c00',
          lineHeight: 1.5,
        }}
      >
        {data.question || 'Enter your question...'}
      </Box>
    </NodeShell>
  );
};

const ActionNode = ({ data }: any) => {
  return (
    <NodeShell title="Action" accent="#f44336" minWidth={200} icon={<ActionIcon sx={{ fontSize: 14, color: '#d32f2f' }} />}>
      <Typography sx={{ fontSize: '11.5px', color: 'text.secondary', lineHeight: 1.5 }}>
        {data.action || 'Configure action...'}
      </Typography>
    </NodeShell>
  );
};

const WATemplateNode = ({ data }: any) => {
  return (
    <NodeShell title="Send WA Template" accent="#25d366" icon={<WhatsAppIcon sx={{ fontSize: 14, color: '#1a9c4e' }} />}>
      <Typography sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontSize: '10.5px', fontWeight: 600 }}>
        Template
      </Typography>
      <Box sx={{ bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider', borderRadius: '8px', p: 1.25, fontSize: '11.5px', color: 'text.primary' }}>
        {data.templateName || 'Select template...'}
      </Box>
    </NodeShell>
  );
};

const WAFormNode = ({ data }: any) => {
  return (
    <NodeShell title="Send WA Form" accent="#2196f3" icon={<FormIcon sx={{ fontSize: 14, color: '#1976d2' }} />}>
      <Typography sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontSize: '10.5px', fontWeight: 600 }}>
        Form
      </Typography>
      <Box sx={{ bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider', borderRadius: '8px', p: 1.25, fontSize: '11.5px', color: 'text.primary' }}>
        {data.formName || 'Select form...'}
      </Box>
    </NodeShell>
  );
};

const ResponseSaverNode = ({ data }: any) => {
  return (
    <NodeShell title="Response Saver" accent="#9c27b0" icon={<SaveAltIcon sx={{ fontSize: 14, color: '#7b1fa2' }} />}>
      <Typography sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontSize: '10.5px', fontWeight: 600 }}>
        Variable Name
      </Typography>
      <Box sx={{ bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider', borderRadius: '8px', p: 1.25, fontSize: '11.5px', fontFamily: 'monospace', color: 'text.primary' }}>
        {data.variableName || 'variableName'}
      </Box>
    </NodeShell>
  );
};

const ChatLabelsNode = ({ data }: any) => {
  return (
    <NodeShell title="Set Chat Labels" accent="#ff9800" icon={<LabelIcon sx={{ fontSize: 14, color: '#e08600' }} />}>
      <Typography sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontSize: '10.5px', fontWeight: 600 }}>
        Labels
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
        {data.labels && data.labels.length > 0 ? (
          data.labels.map((label: string, i: number) => (
            <Chip key={i} label={label} size="small" sx={{ height: 20, fontSize: '10px', bgcolor: '#fff3e0', color: '#e65100' }} />
          ))
        ) : (
          <Typography sx={{ fontSize: '11.5px', color: 'text.secondary' }}>No labels selected</Typography>
        )}
      </Box>
    </NodeShell>
  );
};

const DisableAutoReplyNode = (_props: any) => {
  return (
    <NodeShell title="Disable Auto-Reply" accent="#f44336" icon={<BlockIcon sx={{ fontSize: 14, color: '#d32f2f' }} />}>
      <Typography sx={{ fontSize: '11.5px', color: 'text.secondary', lineHeight: 1.5 }}>
        Temporarily disables auto-reply for this contact
      </Typography>
    </NodeShell>
  );
};

const DelayNode = ({ data }: any) => {
  return (
    <NodeShell title="Delay" accent="#ffc107" minWidth={200} icon={<DelayIcon sx={{ fontSize: 14, color: '#f57c00' }} />}>
      <Box sx={{ bgcolor: '#fffbf0', border: '1px solid #ffe9a0', borderRadius: '8px', p: 1.25, textAlign: 'center' }}>
        <Typography sx={{ fontSize: '20px', fontWeight: 700, color: '#f57c00', mb: 0.25 }}>
          {data.seconds || '5'}
        </Typography>
        <Typography variant="caption" sx={{ fontSize: '10px', color: '#999' }}>
          seconds
        </Typography>
      </Box>
    </NodeShell>
  );
};

const ResetSessionNode = (_props: any) => {
  const accent = '#607d8b';
  return (
    <NodeShell title="Reset Session" accent={accent} minWidth={200} icon={<ResetIcon sx={{ fontSize: 14, color: accent }} />}>
      <Typography sx={{ fontSize: '11.5px', color: 'text.secondary', lineHeight: 1.5 }}>
        Clear all saved variables
      </Typography>
    </NodeShell>
  );
};

const HttpRequestNode = ({ data }: any) => {
  const accent = '#3f51b5';
  return (
    <NodeShell title="Make Request" accent={accent} icon={<HttpIcon sx={{ fontSize: 14, color: accent }} />}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <Chip
          label={data.method || 'GET'}
          size="small"
          sx={{ height: 20, fontSize: '9px', fontWeight: 700, bgcolor: `${accent}18`, color: accent }}
        />
      </Box>
      <Typography sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontSize: '10.5px', fontWeight: 600 }}>
        URL
      </Typography>
      <Box sx={{ bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider', borderRadius: '8px', p: 1.25, fontSize: '10px', fontFamily: 'monospace', color: 'text.primary', wordBreak: 'break-all' }}>
        {data.url || 'https://api.example.com'}
      </Box>
    </NodeShell>
  );
};

const SendEmailNode = ({ data }: any) => {
  const accent = '#0288d1';
  return (
    <NodeShell title="Send Email" accent={accent} icon={<EmailIcon sx={{ fontSize: 14, color: accent }} />}>
      <Typography sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontSize: '10.5px', fontWeight: 600 }}>
        To
      </Typography>
      <Box sx={{ bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider', borderRadius: '8px', p: 1.25, fontSize: '11px', fontFamily: 'monospace', color: 'text.primary', mb: 0.75 }}>
        {data.toEmail || 'email@example.com'}
      </Box>
      <Typography sx={{ color: 'text.secondary', fontSize: '10px' }}>via SMTP</Typography>
    </NodeShell>
  );
};

const GoogleSheetsNode = ({ data }: any) => {
  const accent = '#0f9d58';
  return (
    <NodeShell title="Google Sheets" accent={accent} icon={<GoogleSheetsIcon sx={{ fontSize: 14, color: accent }} />}>
      <Typography sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontSize: '10.5px', fontWeight: 600 }}>
        Sheet ID
      </Typography>
      <Box sx={{ bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider', borderRadius: '8px', p: 1.25, fontSize: '10px', fontFamily: 'monospace', color: 'text.primary' }}>
        {data.sheetId || 'Sheet ID...'}
      </Box>
    </NodeShell>
  );
};

const AgentTransferNode = ({ data }: any) => {
  const accent = '#ff9800';
  return (
    <NodeShell title="Agent Transfer" accent={accent} icon={<AgentIcon sx={{ fontSize: 14, color: accent }} />}>
      <Typography sx={{ fontSize: '11.5px', color: 'text.secondary', lineHeight: 1.5, mb: data.agentId ? 1 : 0 }}>
        Hand off to a human agent
      </Typography>
      {data.agentId && (
        <Box sx={{ bgcolor: `${accent}18`, borderRadius: '8px', p: 1, fontSize: '10px', color: '#e65100' }}>
          Agent: {data.agentId}
        </Box>
      )}
    </NodeShell>
  );
};

const AITransferNode = (_props: any) => {
  const accent = '#7c3aed';
  return (
    <NodeShell
      title="AI Transfer"
      accent={accent}
      icon={<AIAssistantIcon sx={{ fontSize: 14, color: accent }} />}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.75 }}>
        <Chip label="PRO" size="small" sx={{ height: 16, fontSize: '8px', fontWeight: 700, bgcolor: '#ffd700', color: '#000', px: 0.5 }} />
      </Box>
      <Typography sx={{ fontSize: '11.5px', color: 'text.secondary', lineHeight: 1.5 }}>
        Hand off to AI assistant
      </Typography>
    </NodeShell>
  );
};

const MySQLQueryNode = ({ data }: any) => {
  const accent = '#00796b';
  return (
    <NodeShell title="MySQL Query" accent={accent} icon={<DatabaseIcon sx={{ fontSize: 14, color: accent }} />}>
      <Typography sx={{ color: 'text.secondary', display: 'block', mb: 0.5, fontSize: '10.5px', fontWeight: 600 }}>
        Query
      </Typography>
      <Box sx={{ bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider', borderRadius: '8px', p: 1.25, fontSize: '10px', fontFamily: 'monospace', color: 'text.primary', maxHeight: 60, overflow: 'hidden' }}>
        {data.query || 'SELECT * FROM...'}
      </Box>
    </NodeShell>
  );
};

// Define nodeTypes OUTSIDE component to prevent recreation on every render
const nodeTypes = {
  initial: InitialNode,
  message: MessageNode,
  question: QuestionNode,
  condition: ConditionNode,
  action: ActionNode,
  waTemplate: WATemplateNode,
  waForm: WAFormNode,
  responseSaver: ResponseSaverNode,
  chatLabels: ChatLabelsNode,
  disableAutoReply: DisableAutoReplyNode,
  delay: DelayNode,
  resetSession: ResetSessionNode,
  httpRequest: HttpRequestNode,
  sendEmail: SendEmailNode,
  googleSheets: GoogleSheetsNode,
  agentTransfer: AgentTransferNode,
  aiTransfer: AITransferNode,
  mysqlQuery: MySQLQueryNode,
  // New node types + repaired cards (override chatLabels, agentTransfer,
  // sendEmail, disableAutoReply above).
  ...extraNodeTypes,
};

// Define defaultEdgeOptions OUTSIDE component to prevent recreation on every render
const defaultEdgeOptions = {
  type: 'flow',
  animated: false,
  markerEnd: {
    type: MarkerType.ArrowClosed,
    width: 16,
    height: 16,
    color: '#94a3b8',
  },
};

// All available node types with full metadata
const BASE_NODE_TYPES = [
  // MESSAGE Category
  {
    id: 'send-message',
    type: 'message',
    name: 'Send Message',
    description: 'Send text, media or interactive messages',
    icon: <MessageIcon />,
    color: '#4caf50',
    category: 'message',
  },
  {
    id: 'send-wa-template',
    type: 'waTemplate',
    name: 'Send WA Template',
    description: 'Send an approved WhatsApp message template',
    icon: <WhatsAppIcon />,
    color: '#25d366',
    category: 'message',
  },
  {
    id: 'send-wa-form',
    type: 'waForm',
    name: 'Send WA Form',
    description: 'Send a WhatsApp Flow form to collect responses',
    icon: <FormIcon />,
    color: '#2196f3',
    category: 'message',
  },
  
  // INPUT Category
  {
    id: 'response-saver',
    type: 'responseSaver',
    name: 'Response Saver',
    description: 'Save response to variables',
    icon: <SaveAltIcon />,
    color: '#9c27b0',
    category: 'input',
  },
  
  // LOGIC Category
  {
    id: 'condition',
    type: 'condition',
    name: 'Condition',
    description: 'Route based on conditions',
    icon: <ConditionIcon />,
    color: '#9c27b0',
    category: 'logic',
  },
  {
    id: 'set-chat-labels',
    type: 'chatLabels',
    name: 'Set Chat Labels',
    description: 'Add or remove labels from this chat during flow',
    icon: <LabelIcon />,
    color: '#ff9800',
    category: 'logic',
  },
  {
    id: 'disable-auto-reply',
    type: 'disableAutoReply',
    name: 'Disable Auto-Reply',
    description: 'Temporarily disables the auto-reply for this contact',
    icon: <BlockIcon />,
    color: '#f44336',
    category: 'logic',
  },
  {
    id: 'delay',
    type: 'delay',
    name: 'Delay',
    description: 'Pause the flow for the specified number of seconds',
    icon: <DelayIcon />,
    color: '#ffc107',
    category: 'logic',
  },
  {
    id: 'reset-session',
    type: 'resetSession',
    name: 'Reset Session',
    description: 'Clear all saved variables',
    icon: <ResetIcon />,
    color: '#607d8b',
    category: 'logic',
  },
  {
    id: 'agent-transfer',
    type: 'agentTransfer',
    name: 'Agent Transfer',
    description: 'Hand off to a human agent',
    icon: <AgentIcon />,
    color: '#ff9800',
    category: 'logic',
  },
  {
    id: 'ai-transfer',
    type: 'aiTransfer',
    name: 'AI Transfer',
    description: 'Hand off to AI assistant',
    icon: <AIAssistantIcon />,
    color: '#000',
    category: 'logic',
  },
  
  // REQUEST Category
  {
    id: 'make-request',
    type: 'httpRequest',
    name: 'Make Request',
    description: 'Call external APIs',
    icon: <HttpIcon />,
    color: '#00bcd4',
    category: 'request',
  },
  {
    id: 'send-email',
    type: 'sendEmail',
    name: 'Send Email',
    description: 'Send an email via SMTP',
    icon: <EmailIcon />,
    color: '#2196f3',
    category: 'request',
  },
  {
    id: 'google-sheets',
    type: 'googleSheets',
    name: 'Google Sheets',
    description: 'Write data to Google Sheets',
    icon: <GoogleSheetsIcon />,
    color: '#0f9d58',
    category: 'request',
  },
  {
    id: 'mysql-query',
    type: 'mysqlQuery',
    name: 'MySQL Query',
    description: 'Run a MySQL database query',
    icon: <DatabaseIcon />,
    color: '#2196f3',
    category: 'request',
  },
];

// Palette order + grouping (matches Triggers/Messages/Inputs/Logic/Integrations/Actions).
const CATEGORY_ORDER = ['message', 'input', 'logic', 'integration', 'action'];
const CATEGORY_LABELS: Record<string, string> = {
  message: 'Messages',
  input: 'Inputs',
  logic: 'Logic',
  integration: 'Integrations',
  action: 'Actions',
};
// Re-group existing nodes into the new categories.
const RECATEGORIZE: Record<string, string> = {
  httpRequest: 'integration',
  sendEmail: 'integration',
  googleSheets: 'integration',
  mysqlQuery: 'integration',
  aiTransfer: 'integration',
  chatLabels: 'action',
  agentTransfer: 'action',
  disableAutoReply: 'action',
  resetSession: 'action',
};
const RENAME: Record<string, { name: string; description?: string }> = {
  chatLabels: { name: 'Add Tag (Chat Labels)', description: 'Add or remove chat labels' },
  agentTransfer: { name: 'Assign Agent', description: 'Assign the chat to a human agent' },
  httpRequest: { name: 'API Request', description: 'Call an external API and save the response' },
};

const ALL_NODE_TYPES = [
  ...BASE_NODE_TYPES.map((n) => ({
    ...n,
    ...(RENAME[n.type] || {}),
    category: RECATEGORIZE[n.type] || n.category,
  })),
  ...EXTRA_NODE_DEFS,
].sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category));

// Category definitions
const CATEGORIES = [
  { id: 'all', label: 'All', count: ALL_NODE_TYPES.length },
  ...CATEGORY_ORDER.map((id) => ({
    id,
    label: CATEGORY_LABELS[id],
    count: ALL_NODE_TYPES.filter((n) => n.category === id).length,
  })),
];

// Steps offered in the palette / quick-add. Ask Question, Action and AI Transfer
// are left out: the live engine doesn't run them (old flows still render them).
const HIDDEN_FROM_PALETTE = new Set(['question', 'action', 'aiTransfer']);
const PALETTE_ITEMS = ALL_NODE_TYPES.filter((n) => !HIDDEN_FROM_PALETTE.has(n.type));
const PALETTE_CATS = CATEGORY_ORDER.map((id) => ({ id, label: CATEGORY_LABELS[id] }));

const AI_MODELS: Record<string, { id: string; label: string }[]> = {
  openai:   [
    { id: 'gpt-4o-mini',    label: 'GPT-4o Mini (fast, cheap)' },
    { id: 'gpt-4o',         label: 'GPT-4o (best)' },
    { id: 'gpt-4-turbo',    label: 'GPT-4 Turbo' },
    { id: 'gpt-3.5-turbo',  label: 'GPT-3.5 Turbo (cheapest)' },
  ],
  gemini: [
    { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash (fast)' },
    { id: 'gemini-1.5-pro',   label: 'Gemini 1.5 Pro (best)' },
  ],
  deepseek: [
    { id: 'deepseek-chat',     label: 'DeepSeek Chat' },
    { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner' },
  ],
  openrouter: [
    { id: 'openrouter/free',                              label: '🎲 Auto (OpenRouter picks best free model)' },
    { id: 'nvidia/nemotron-3-ultra-550b-a55b:free',       label: '🟢 NVIDIA Nemotron Ultra 550B (Free · best)' },
    { id: 'nvidia/nemotron-3-super-120b-a12b:free',       label: '🟢 NVIDIA Nemotron Super 120B (Free · fast)' },
    { id: 'nvidia/nemotron-nano-9b-v2:free',              label: '🟢 NVIDIA Nemotron Nano 9B V2 (Free)' },
    { id: 'nvidia/nemotron-3-nano-30b-a3b:free',          label: '🟢 NVIDIA Nemotron Nano 30B (Free)' },
    { id: 'openai/gpt-oss-20b:free',                      label: '🟢 OpenAI OSS 20B (Free)' },
    { id: 'google/gemma-4-31b-it:free',                   label: '🟢 Google Gemma 4 31B (Free)' },
    { id: 'cohere/north-mini-code:free',                  label: '🟢 Cohere North Mini Code 30B (Free)' },
    { id: 'openai/gpt-4o-mini',                           label: '💳 GPT-4o Mini (paid)' },
    { id: 'openai/gpt-4o',                                label: '💳 GPT-4o (paid · best)' },
    { id: 'anthropic/claude-3.5-sonnet',                  label: '💳 Claude 3.5 Sonnet (paid)' },
    { id: 'google/gemini-2.0-flash-001',                  label: '💳 Gemini 2.0 Flash (paid)' },
    { id: 'mistralai/mistral-small',                      label: '💳 Mistral Small (paid)' },
  ],
};

const PALETTE_KEY = 'wacrm_flow_palette_open';
const SNAP_KEY = 'wacrm_flow_snap';
const AUTOSAVE_KEY = 'wacrm_flow_autosave';
const CLIPBOARD_KEY = 'wacrm_flow_clipboard';
const SNAP_GRID: [number, number] = [24, 24];
const snapPos = (p: { x: number; y: number }) => ({
  x: Math.round(p.x / SNAP_GRID[0]) * SNAP_GRID[0],
  y: Math.round(p.y / SNAP_GRID[1]) * SNAP_GRID[1],
});

const FlowBuilderInner = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { flowId } = useParams();
  const rf = useReactFlow();
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [flowName, setFlowName] = useState('Untitled');
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  // The selected node is always read from `nodes`, so the settings panel can
  // never show a stale or already-deleted node.
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const selectedNode = useMemo(() => nodes.find((n) => n.id === selectedNodeId) || null, [nodes, selectedNodeId]);
  const setSelectedNode = (n: Node | null) => setSelectedNodeId(n ? n.id : null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // ── Builder UX state ──
  const [flowSource, setFlowSource] = useState('wa_chatbot');
  const [savedSig, setSavedSig] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [autosave, setAutosave] = useState(() => localStorage.getItem(AUTOSAVE_KEY) !== '0');
  const [paletteOpen, setPaletteOpen] = useState(() => localStorage.getItem(PALETTE_KEY) !== '0');
  const [snapOn, setSnapOn] = useState(() => localStorage.getItem(SNAP_KEY) !== '0');
  const [rightPanel, setRightPanel] = useState<'test' | 'publish' | null>(null);
  const [simState, setSimState] = useState<SimState | null>(null);
  const [quickAdd, setQuickAdd] = useState<{ x: number; y: number; flow: { x: number; y: number }; from?: { nodeId: string; handleId: string | null } } | null>(null);
  const [issuesAnchor, setIssuesAnchor] = useState<HTMLElement | null>(null);
  const [moreAnchor, setMoreAnchor] = useState<HTMLElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [confirmState, setConfirmState] = useState<{ title: string; text: string; ok: string; resolve: (v: boolean) => void } | null>(null);
  const connectStart = useRef<OnConnectStartParams | null>(null);
  const connectMade = useRef(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [flowsMenuAnchor, setFlowsMenuAnchor] = useState<null | HTMLElement>(null);
  const [flowsDrawerOpen, setFlowsDrawerOpen] = useState(false);
  const [flowToDelete, setFlowToDelete] = useState<any | null>(null);
  const [deletingFlow, setDeletingFlow] = useState(false);
  const [flowsSearchQuery, setFlowsSearchQuery] = useState('');
  const [speedDialOpen, setSpeedDialOpen] = useState(false);
  const [flows, setFlows] = useState<any[]>([]);
  const [currentFlowId, setCurrentFlowId] = useState<string | null>(null);
  const [showNewFlowDialog, setShowNewFlowDialog] = useState(false);
  const [newFlowName, setNewFlowName] = useState('');
  const [newFlowSource, setNewFlowSource] = useState('wa_chatbot');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showAIDialog, setShowAIDialog] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiProvider, setAiProvider] = useState('openai');
  const [aiModel, setAiModel] = useState('gpt-4o-mini');
  const [aiApiKey, setAiApiKey] = useState('');
  const [aiCustomModel, setAiCustomModel] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiSettingsLoaded, setAiSettingsLoaded] = useState(false);
  const [aiRememberKey, setAiRememberKey] = useState(true);
  const [nodeMenuAnchor, setNodeMenuAnchor] = useState<null | HTMLElement>(null);
  const [nodeMenuDialogOpen, setNodeMenuDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [nodeSearchQuery, setNodeSearchQuery] = useState('');
  const [availableForms, setAvailableForms] = useState<any[]>([]);
  const [availableTemplates, setAvailableTemplates] = useState<any[]>([]);
  const [formsLoading, setFormsLoading] = useState(false);
  const [templatesLoading, setTemplatesLoading] = useState(false);

  // UX Enhancement States
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [helpMessage, setHelpMessage] = useState('');
  const [quickStartTemplates, setQuickStartTemplates] = useState<any[]>([]);
  const [showQuickStart, setShowQuickStart] = useState(false);

  // Node actions for SpeedDial
  const nodeActions = [
    { icon: <MessageIcon />, name: 'Send Message', type: 'message', color: '#4caf50' },
    { icon: <QuestionIcon />, name: 'Ask Question', type: 'question', color: '#ff9800' },
    { icon: <ConditionIcon />, name: 'Condition', type: 'condition', color: '#9c27b0' },
    { icon: <ActionIcon />, name: 'Action', type: 'action', color: '#f44336' },
  ];

  // Filter nodes by category and search query
  const getFilteredNodes = () => {
    let filtered = ALL_NODE_TYPES;
    
    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(node => node.category === selectedCategory);
    }
    
    // Filter by search query
    if (nodeSearchQuery.trim()) {
      const query = nodeSearchQuery.toLowerCase();
      filtered = filtered.filter(node => 
        node.name.toLowerCase().includes(query) ||
        node.description.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  };

  // Load all flows for the dropdown
  const loadFlows = async () => {
    try {
      console.log('Loading flows from API...');
      const response = await automationAPI.getBetaFlows('all');
      console.log('API Response:', response);
      console.log('API Response Data:', response.data);
      
      if (response.data.success) {
        console.log('Flows loaded:', response.data.data);
        setFlows(response.data.data || []);
        // Note: we intentionally do NOT auto-load the first saved flow here.
        // The builder always starts blank ("Untitled" with just the Initial Node).
        // Users open a saved flow explicitly from the Flows drawer.
      } else {
        console.error('API returned success=false');
        console.error('Error message:', response.data.msg || response.data.message);
        console.error('Full response:', response.data);
        // Don't block UI - just show empty state
        setFlows([]);
      }
    } catch (error: any) {
      console.error('Error loading flows:', error);
      console.error('Error response:', error.response?.data);
      // Don't show error toast on initial load - might not have any flows yet
      setFlows([]);
    }
  };

  // Load flow data
  useEffect(() => {
    loadFlows();
    loadAvailableForms(); // Load WhatsApp forms for dropdown
    loadAvailableTemplates(); // Load WhatsApp templates for dropdown
    loadAiSettings(); // Load saved AI Flow Builder credentials
    if (flowId) {
      setCurrentFlowId(flowId);
      loadFlowData(flowId);
    } else {
      resetToBlank();
    }
  }, [flowId]);

  // Load available WhatsApp Forms
  const loadAvailableForms = async () => {
    try {
      setFormsLoading(true);
      console.log('Loading WhatsApp forms...');
      const response = await client.get('/api/waform/get-forms');
      console.log('Forms API response:', response.data);
      if (response.data.success) {
        const forms = response.data.data || [];
        console.log('Available forms:', forms);
        setAvailableForms(forms);
        if (forms.length === 0) {
          console.warn('No forms found in database');
        }
      } else {
        console.error('Forms API returned success: false');
        setAvailableForms([]);
      }
    } catch (error: any) {
      console.error('Failed to load forms:', error);
      if (error.response) {
        console.error('Error response:', error.response.data);
      }
      setAvailableForms([]);
    } finally {
      setFormsLoading(false);
    }
  };

  // Load available WhatsApp Templates
  const loadAvailableTemplates = async () => {
    try {
      setTemplatesLoading(true);
      console.log('Loading WhatsApp templates...');
      const response = await client.get('/api/broadcast/get-meta-templates');
      console.log('Templates API response:', response.data);
      if (response.data.success) {
        const templates = response.data.data || [];
        console.log('Available templates:', templates);
        setAvailableTemplates(templates);
        if (templates.length === 0) {
          console.warn('No templates found in database');
        }
      } else {
        console.error('Templates API returned success: false');
        setAvailableTemplates([]);
      }
    } catch (error: any) {
      console.error('Failed to load templates:', error);
      if (error.response) {
        console.error('Error response:', error.response.data);
      }
      setAvailableTemplates([]);
    } finally {
      setTemplatesLoading(false);
    }
  };

  // ===== UX ENHANCEMENT FUNCTIONS =====
  
  // Quick Start Templates
  const loadQuickStartTemplates = () => {
    setQuickStartTemplates([
      {
        id: 'welcome',
        name: 'Welcome Message Flow',
        description: 'Greet new customers and provide options',
        icon: <MessageIcon />,
        nodes: 3,
        preview: 'Send welcome → Ask for name → Send personalized greeting'
      },
      {
        id: 'support',
        name: 'Customer Support Flow',
        description: 'Collect issue details and transfer to agent',
        icon: <AgentIcon />,
        nodes: 5,
        preview: 'Welcome → Collect name → Collect email → Collect issue → Transfer to agent'
      },
      {
        id: 'survey',
        name: 'Feedback Survey',
        description: 'Collect customer feedback with rating',
        icon: <FormIcon />,
        nodes: 4,
        preview: 'Introduction → Question 1 → Question 2 → Thank you message'
      },
      {
        id: 'booking',
        name: 'Appointment Booking',
        description: 'Schedule appointments with customers',
        icon: <DelayIcon />,
        nodes: 6,
        preview: 'Welcome → Collect name → Collect date → Collect time → Confirm → Save to sheet'
      },
      {
        id: 'lead',
        name: 'Lead Qualification',
        description: 'Qualify and score potential leads',
        icon: <ConditionIcon />,
        nodes: 7,
        preview: 'Intro → Get budget → Get timeline → Check conditions → Score lead → Notify sales'
      }
    ]);
  };

  // Apply Quick Start Template
  const applyQuickStartTemplate = (templateId: string) => {
    const templates: any = {
      welcome: {
        nodes: [
          {
            id: '1',
            type: 'initial',
            position: { x: 250, y: 50 },
            data: { label: 'Start', source: 'wa_chatbot', variables: ['{{senderName}}', '{{senderMobile}}'] }
          },
          {
            id: '2',
            type: 'message',
            position: { x: 250, y: 200 },
            data: { label: 'Welcome Message', message: 'Hi! Welcome to our service 👋\n\nHow can we help you today?' }
          },
          {
            id: '3',
            type: 'responseSaver',
            position: { x: 250, y: 350 },
            data: { label: 'Save Name', variable: 'customerName', prompt: 'Please share your name:' }
          },
          {
            id: '4',
            type: 'message',
            position: { x: 250, y: 500 },
            data: { label: 'Personalized Response', message: 'Nice to meet you, {{customerName}}! 🎉\n\nOur team will assist you shortly.' }
          }
        ],
        edges: [
          { id: 'e1-2', source: '1', target: '2', type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed } },
          { id: 'e2-3', source: '2', target: '3', type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed } },
          { id: 'e3-4', source: '3', target: '4', type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed } }
        ]
      },
      support: {
        nodes: [
          {
            id: '1',
            type: 'initial',
            position: { x: 250, y: 50 },
            data: { label: 'Start', source: 'wa_chatbot', variables: ['{{senderName}}', '{{senderMobile}}'] }
          },
          {
            id: '2',
            type: 'message',
            position: { x: 250, y: 180 },
            data: { label: 'Support Welcome', message: 'Hello! 👋 Welcome to support.\n\nWe\'ll help you resolve your issue.' }
          },
          {
            id: '3',
            type: 'responseSaver',
            position: { x: 250, y: 310 },
            data: { label: 'Get Name', variable: 'customerName', prompt: 'What\'s your name?' }
          },
          {
            id: '4',
            type: 'responseSaver',
            position: { x: 250, y: 440 },
            data: { label: 'Get Issue', variable: 'issueDescription', prompt: 'Please describe your issue:' }
          },
          {
            id: '5',
            type: 'agentTransfer',
            position: { x: 250, y: 570 },
            data: { label: 'Transfer to Agent', agentDepartment: 'Support Team', notes: 'Customer: {{customerName}}\nIssue: {{issueDescription}}' }
          }
        ],
        edges: [
          { id: 'e1-2', source: '1', target: '2', type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed } },
          { id: 'e2-3', source: '2', target: '3', type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed } },
          { id: 'e3-4', source: '3', target: '4', type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed } },
          { id: 'e4-5', source: '4', target: '5', type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed } }
        ]
      }
    };

    if (templates[templateId]) {
      setNodes(templates[templateId].nodes);
      setEdges(templates[templateId].edges);
      setShowQuickStart(false);
      toast.success('Template applied successfully! You can now customize it.');
    }
  };

  // Show contextual help
  const showContextHelp = (message: string) => {
    setHelpMessage(message);
    setShowHelp(true);
    setTimeout(() => setShowHelp(false), 5000);
  };

  // Check if user is new (no flows or first time)
  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem('flow_tutorial_seen');
    if (!hasSeenTutorial && flows.length === 0) {
      // Show tutorial for first-time users
      setTimeout(() => {
        setShowTutorial(true);
      }, 1000);
    }
    loadQuickStartTemplates();
  }, [flows]);

  // ===== Builder core: dirty state, history, validation, clipboard =====
  const sig = useMemo(() => serializeFlow(flowName, nodes, edges), [flowName, nodes, edges]);
  const dirty = savedSig !== null && sig !== savedSig;
  const history = useFlowHistory({ sig, nodes, edges, setNodes, setEdges, paused: dragging });

  const labelOf = useCallback(
    (n: Node) => String(n?.data?.label || ALL_NODE_TYPES.find((t) => t.type === n?.type)?.name || n?.type || 'Step'),
    [],
  );
  const issues: Issue[] = useMemo(() => validateFlow(nodes, edges, labelOf), [nodes, edges, labelOf]);
  const issueByNode = useMemo(() => {
    const m = new Map<string, 'error' | 'warning'>();
    for (const i of issues) {
      if (!i.nodeId) continue;
      if (i.level === 'error' || !m.has(i.nodeId)) m.set(i.nodeId, i.level);
    }
    return m;
  }, [issues]);
  const errorCount = issues.filter((i) => i.level === 'error').length;
  const variables = useMemo(() => collectVariables(nodes), [nodes]);
  const currentFlow = useMemo(() => flows.find((f: any) => f.flow_id === currentFlowId) || null, [flows, currentFlowId]);
  const flowActive = currentFlow ? Number(currentFlow.is_active ?? 1) === 1 : true;

  // Promise-based confirm dialog (replaces window.confirm).
  const askConfirm = (title: string, text: string, ok = 'Discard changes') =>
    new Promise<boolean>((resolve) => setConfirmState({ title, text, ok, resolve }));
  const confirmDiscard = async () =>
    !dirty || (await askConfirm('Discard unsaved changes?', 'You have changes that are not saved yet. They will be lost.'));

  // Load a flow's nodes/edges as the new "saved" baseline.
  const applyLoadedFlow = (name: string, loadedNodes: Node[], loadedEdges: Edge[]) => {
    history.reset();
    setSelectedNodeId(null);
    setSettingsOpen(false);
    setFlowName(name);
    setNodes(loadedNodes);
    setEdges(loadedEdges);
    setSavedSig(serializeFlow(name, loadedNodes, loadedEdges));
    setSaveError(null);
    setTimeout(() => rf.fitView({ padding: 0.25, maxZoom: 1, duration: 300 }), 60);
  };

  const resetToBlank = () => {
    setCurrentFlowId(null);
    setFlowSource('wa_chatbot');
    setLastSavedAt(null);
    applyLoadedFlow('Untitled', [blankInitialNode()], []);
    window.history.replaceState(null, '', '/user/automation-flows');
  };

  // Viewport centre in flow coordinates (where click-added nodes appear).
  const viewCenter = () => {
    const r = canvasRef.current?.getBoundingClientRect();
    if (!r) return { x: 200, y: 200 };
    const p = rf.screenToFlowPosition({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    // Small jitter so repeated clicks don't stack exactly.
    return { x: p.x - 120 + (nodes.length % 5) * 24, y: p.y - 60 + (nodes.length % 5) * 24 };
  };

  const editNode = (id: string) => {
    setSelectedNodeId(id);
    setSettingsOpen(true);
    setRightPanel(null);
  };

  const duplicateNodes = (ids: string[]) => {
    const src = nodes.filter((n) => ids.includes(n.id) && !isInitial(n));
    if (!src.length) return;
    const inner = edges.filter((e) => ids.includes(e.source) && ids.includes(e.target));
    const copy = cloneNodes(src, inner);
    setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), ...copy.nodes]);
    setEdges((eds) => [...eds, ...copy.edges]);
    if (copy.nodes.length === 1) editNode(copy.nodes[0].id);
    toast.success(copy.nodes.length > 1 ? `Duplicated ${copy.nodes.length} steps` : 'Step duplicated');
  };

  const deleteNodesById = (ids: string[]) => {
    const del = new Set(ids.filter((id) => id !== INITIAL_ID));
    if (!del.size) return;
    setNodes((nds) => nds.filter((n) => !del.has(n.id)));
    setEdges((eds) => eds.filter((e) => !del.has(e.source) && !del.has(e.target)));
    if (selectedNodeId && del.has(selectedNodeId)) {
      setSelectedNodeId(null);
      setSettingsOpen(false);
    }
  };

  const copySelection = () => {
    const sel = nodes.filter((n) => n.selected && !isInitial(n));
    if (!sel.length) return;
    const ids = new Set(sel.map((n) => n.id));
    const payload = { nodes: sel.map((n) => ({ id: n.id, type: n.type, position: n.position, data: n.data })), edges: edges.filter((e) => ids.has(e.source) && ids.has(e.target)) };
    localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(payload));
    toast.success(`Copied ${sel.length} step${sel.length > 1 ? 's' : ''}`);
  };

  const pasteClipboard = () => {
    try {
      const raw = localStorage.getItem(CLIPBOARD_KEY);
      if (!raw) return;
      const payload = JSON.parse(raw);
      const copy = cloneNodes(payload.nodes || [], payload.edges || [], { x: 60, y: 60 });
      if (!copy.nodes.length) return;
      setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), ...copy.nodes]);
      setEdges((eds) => [...eds, ...copy.edges]);
    } catch {
      /* ignore bad clipboard */
    }
  };

  const tidyUp = () => {
    setNodes((nds) => tidyLayout(nds, edges).map((n) => (snapOn ? { ...n, position: snapPos(n.position) } : n)));
    setTimeout(() => rf.fitView({ padding: 0.2, duration: 400 }), 50);
  };

  const focusNode = (id: string) => {
    const n = rf.getNode(id);
    if (!n) return;
    const w = n.width || 240;
    const h = n.height || 120;
    rf.setCenter(n.position.x + w / 2, n.position.y + h / 2, { zoom: Math.max(rf.getZoom(), 0.9), duration: 400 });
    setNodes((nds) => nds.map((x) => ({ ...x, selected: x.id === id })));
  };

  // Keyboard shortcuts. Handlers are read from a ref so they always see the
  // latest nodes/edges (the old handler saved a stale copy of the flow).
  const keyHandlers = useRef<Record<string, () => void>>({});
  keyHandlers.current = {
    save: () => handleSave(),
    undo: history.undo,
    redo: history.redo,
    copy: copySelection,
    paste: pasteClipboard,
    duplicate: () => duplicateNodes(nodes.filter((n) => n.selected).map((n) => n.id)),
    add: () => {
      const r = canvasRef.current?.getBoundingClientRect();
      if (r) setQuickAdd({ x: r.left + r.width / 2 - 150, y: r.top + 80, flow: viewCenter() });
    },
    escape: () => {
      setSettingsOpen(false);
      setQuickAdd(null);
    },
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable || el.getAttribute('role') === 'combobox');
      const k = e.key.toLowerCase();
      if (mod && k === 's') {
        e.preventDefault();
        keyHandlers.current.save();
        return;
      }
      if (typing) return; // never hijack text editing (old Delete bug)
      if (mod && k === 'z' && !e.shiftKey) {
        e.preventDefault();
        keyHandlers.current.undo();
      } else if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) {
        e.preventDefault();
        keyHandlers.current.redo();
      } else if (mod && k === 'c') {
        keyHandlers.current.copy();
      } else if (mod && k === 'v') {
        e.preventDefault();
        keyHandlers.current.paste();
      } else if (mod && k === 'd') {
        e.preventDefault();
        keyHandlers.current.duplicate();
      } else if (mod && k === 'k') {
        e.preventDefault();
        keyHandlers.current.add();
      } else if (mod && e.key === '/') {
        e.preventDefault();
        setShowKeyboardShortcuts(true);
      } else if (e.key === 'Escape') {
        keyHandlers.current.escape();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Warn before closing the tab with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  // Autosave saved flows 2.5 s after the last change.
  useEffect(() => {
    if (!autosave || !dirty || !currentFlowId || saving || dragging) return;
    const t = setTimeout(() => handleSave({ silent: true }), 2500);
    return () => clearTimeout(t);
  }, [sig, autosave, dirty, currentFlowId, saving, dragging]);

  // ===== END UX ENHANCEMENT FUNCTIONS =====

  // Load flow data - Using Beta API
  const loadFlowData = async (targetFlowId?: string) => {
    const idToLoad = targetFlowId || flowId || currentFlowId;
    if (!idToLoad) return;
    
    try {
      const response = await automationAPI.getBetaFlows('all');
      if (response.data.success) {
        const flows = response.data.data;
        const currentFlow = flows.find((f: any) => f.flow_id === idToLoad);
        if (currentFlow) {
          setFlowName(currentFlow.name);
          setCurrentFlowId(currentFlow.flow_id);
          setFlowSource(currentFlow.source || 'wa_chatbot');
          setLastSavedAt(currentFlow.updatedAt ? new Date(currentFlow.updatedAt) : null);
          setFlows(flows);
          window.history.replaceState(null, '', `/user/automation-flows/${currentFlow.flow_id}/builder`);
          if (currentFlow.data) {
            const flowData = typeof currentFlow.data === 'string' 
              ? JSON.parse(currentFlow.data) 
              : currentFlow.data;
            // Migrate legacy initial node id (e.g. 'initial-1', '1') to the
            // backend-required 'initialNode' id, fixing any edges that point from it.
            let loadedNodes = flowData.nodes || [];
            let loadedEdges = flowData.edges || [];
            const legacyInitial = loadedNodes.find(
              (n: any) => n.type === 'initial' && n.id !== 'initialNode'
            );
            if (legacyInitial) {
              const oldId = legacyInitial.id;
              loadedNodes = loadedNodes.map((n: any) =>
                n.id === oldId ? { ...n, id: 'initialNode' } : n
              );
              loadedEdges = loadedEdges.map((e: any) => ({
                ...e,
                source: e.source === oldId ? 'initialNode' : e.source,
                target: e.target === oldId ? 'initialNode' : e.target,
              }));
            }
            if (!loadedNodes.some((n: any) => isInitial(n))) loadedNodes = [blankInitialNode(), ...loadedNodes];
            applyLoadedFlow(currentFlow.name || 'Untitled', loadedNodes, loadedEdges);
          } else {
            applyLoadedFlow(currentFlow.name || 'Untitled', [blankInitialNode()], []);
          }
        } else {
          toast.error('That flow was not found');
          resetToBlank();
        }
      }
    } catch (error) {
      console.error(error);
      toast('Failed to load flow', { icon: '❌' });
    }
  };

  const savingRef = useRef(false);
  const handleSave = async (opts: { silent?: boolean } = {}): Promise<boolean> => {
    if (savingRef.current) return false;
    // If no flow is loaded yet (blank "Untitled" canvas), create one on save.
    const isNewFlow = !currentFlowId && !flowId;
    const idToSave = currentFlowId || flowId || `flow-${Date.now()}`;
    const sigAtSave = sig;
    savingRef.current = true;
    setSaving(true);
    try {
      // Save only the persisted fields (no ReactFlow runtime props).
      const flowData = {
        nodes: nodes.map((n) => ({ id: n.id, type: n.type, position: n.position, data: n.data })),
        edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target, sourceHandle: e.sourceHandle ?? null, targetHandle: e.targetHandle ?? null })),
      };
      const response = await automationAPI.insertFlowBeta({
        name: flowName || 'Untitled',
        flow_id: idToSave,
        data: flowData,
        source: flowSource || 'wa_chatbot',
      });
      if (response.data.success) {
        setSavedSig(sigAtSave);
        setSaveError(null);
        setLastSavedAt(new Date());
        if (!opts.silent) toast.success('Flow saved');
        if (isNewFlow) {
          setCurrentFlowId(idToSave);
          window.history.replaceState(null, '', `/user/automation-flows/${idToSave}/builder`);
        }
        loadFlows();
        return true;
      }
      // The server explains why (e.g. "condition Node cannot be last").
      const msg = response.data?.msg || 'Failed to save flow';
      setSaveError(msg);
      if (!opts.silent) toast.error(msg);
      return false;
    } catch (error: any) {
      console.error(error);
      const msg = error?.response?.data?.msg || 'Failed to save flow';
      setSaveError(msg);
      if (!opts.silent) toast.error(msg);
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const setFlowActiveRemote = async (active: boolean) => {
    if (!currentFlowId) return;
    const res = await client.post('/api/chat_flow/set_flow_active', { flow_id: currentFlowId, active });
    if (res.data?.success) {
      toast.success(active ? 'Flow activated' : 'Flow paused');
      setFlows((fs) => fs.map((f: any) => (f.flow_id === currentFlowId ? { ...f, is_active: active ? 1 : 0 } : f)));
    } else toast.error(res.data?.msg || 'Could not change flow status');
  };

  // Quick "New Flow" like the old bundle: confirm, then create a blank Untitled
  // flow immediately (no name dialog). The name is editable in the toolbar after.
  const createNewFlowQuick = async () => {
    if (!(await confirmDiscard())) return;
    try {
      const newFlowId = `flow-${Date.now()}`;
      const initialNode: Node = blankInitialNode();
      const response = await automationAPI.insertFlowBeta({
        name: 'Untitled',
        flow_id: newFlowId,
        data: { nodes: [initialNode], edges: [] },
        source: 'wa_chatbot',
      });
      if (response.data.success) {
        toast.success('New flow created');
        setCurrentFlowId(newFlowId);
        setFlowSource('wa_chatbot');
        setLastSavedAt(new Date());
        applyLoadedFlow('Untitled', [initialNode], []);
        window.history.replaceState(null, '', `/user/automation-flows/${newFlowId}/builder`);
        loadFlows();
      } else {
        toast('Failed to create flow', { icon: '❌' });
      }
    } catch (error) {
      console.error(error);
      toast('Failed to create flow', { icon: '❌' });
    }
  };

  const handleCreateNewFlow = async () => {
    if (!newFlowName.trim()) {
      toast('Flow name is required', { icon: '⚠️' });
      return;
    }

    try {
      const newFlowId = `flow-${Date.now()}`;
      const initialNode: Node = {
        id: 'initialNode',
        type: 'initial',
        position: { x: 400, y: 200 },
        data: {
          label: 'Start',
          source: 'Chatbot',
          variables: ['{{senderName}}', '{{senderMessage}}', '{{senderMobile}}']
        },
      };

      const response = await automationAPI.insertFlowBeta({
        name: newFlowName,
        flow_id: newFlowId,
        data: { nodes: [initialNode], edges: [] },
        source: newFlowSource
      });

      if (response.data.success) {
        toast.success('Flow created successfully');
        setShowNewFlowDialog(false);
        setNewFlowName('');
        setCurrentFlowId(newFlowId);
        setFlowSource(newFlowSource);
        setLastSavedAt(new Date());
        applyLoadedFlow(newFlowName, [initialNode], []);
        window.history.replaceState(null, '', `/user/automation-flows/${newFlowId}/builder`);
        loadFlows();
      } else {
        toast.error(response.data?.msg || 'Failed to create flow');
      }
    } catch (error: any) {
      toast('Failed to create flow', { icon: '❌' });
      console.error(error);
    }
  };

  // Load previously-saved AI settings (provider, model, API key) from the server
  const loadAiSettings = async () => {
    try {
      const res = await automationAPI.getAiSettings();
      const s = res.data?.data;
      if (s) {
        if (s.provider) setAiProvider(s.provider);
        if (s.model) setAiModel(s.model);
        if (s.custom_model) setAiCustomModel(s.custom_model);
        if (s.api_key) setAiApiKey(s.api_key);
      }
    } catch (e) {
      console.log('No saved AI settings');
    } finally {
      setAiSettingsLoaded(true);
    }
  };

  const handleGenerateAIFlow = async () => {
    if (!aiPrompt.trim()) return;
    if (!aiApiKey.trim()) { toast.error('Please enter your API key'); return; }

    // Resolve the actual model slug
    const effectiveModel = (aiProvider === 'openrouter' && aiModel === '__custom__')
      ? aiCustomModel.trim()
      : aiModel;

    if (!effectiveModel) {
      toast.error(aiProvider === 'openrouter' && aiModel === '__custom__'
        ? 'Please enter the OpenRouter model slug'
        : 'Please select a model');
      return;
    }

    // Persist settings so the user doesn't re-enter them next time
    if (aiRememberKey) {
      automationAPI.saveAiSettings({
        provider: aiProvider,
        model: aiModel,
        custom_model: aiCustomModel,
        api_key: aiApiKey,
      }).catch(() => { /* non-blocking */ });
    }

    try {
      setAiGenerating(true);
      toast('Generating flow with AI… this may take up to 60s', { icon: '🤖', duration: 10000 });

      // Auto-detect edit vs create: if the canvas already has real nodes
      // (more than just the initial node), we're EDITING an existing flow.
      const realNodes = nodes.filter((n: any) => n.type !== 'initial');
      const isEditing = realNodes.length > 0;

      const response = await automationAPI.generateFlow({
        instruction: aiPrompt,
        provider: { id: aiProvider as 'openai' | 'gemini' | 'deepseek' | 'openrouter' },
        model: { id: effectiveModel },
        apiKey: aiApiKey,
        nodeSchemas: ALL_NODE_TYPES.map(n => ({
          type: n.type,
          name: n.name,
          description: n.description,
          category: n.category,
        })),
        currentFlow: isEditing ? { nodes, edges } : undefined,
        mode: isEditing ? 'edit' : 'create',
      });

      if (response.data.success && response.data.data) {
        const generatedFlow = response.data.data;
        if (Array.isArray(generatedFlow.nodes) && generatedFlow.nodes.length > 0) {
          setNodes(generatedFlow.nodes);
        }
        if (Array.isArray(generatedFlow.edges)) {
          setEdges(generatedFlow.edges);
        }
        if (generatedFlow.name && !isEditing) setFlowName(generatedFlow.name);
        setTimeout(() => rf.fitView({ padding: 0.2, duration: 400 }), 80);
        toast.success(isEditing ? 'Flow updated! Review and save it.' : 'Flow generated! Review and save it.');
        setShowAIDialog(false);
        setAiPrompt('');
      } else {
        toast.error(response.data.msg || 'Failed to generate flow');
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.msg || 'AI generation failed');
    } finally {
      setAiGenerating(false);
    }
  };
  const handleImportJSON = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const flowData = JSON.parse(text);
      
      if (flowData.nodes && Array.isArray(flowData.nodes)) {
        const imported = flowData.nodes.some((n: any) => isInitial(n)) ? flowData.nodes : [blankInitialNode(), ...flowData.nodes];
        setNodes(imported);
        setEdges(flowData.edges || []);
        if (flowData.name) setFlowName(flowData.name);
        setTimeout(() => rf.fitView({ padding: 0.25, duration: 300 }), 60);
        toast.success('Flow imported successfully');
        setShowImportDialog(false);
      } else {
        toast.error('Invalid flow JSON format');
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to import flow');
    }
  };

  const handleExportFlow = () => {
    const flowData = {
      name: flowName,
      nodes,
      edges,
      version: '1.0',
      createdAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(flowData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${flowName.replace(/\s+/g, '-').toLowerCase()}-flow.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('Flow exported successfully');
  };

  const handleSelectFlow = async (flow: any) => {
    if (flow.flow_id === currentFlowId) return;
    if (!(await confirmDiscard())) return;
    setRightPanel(null);
    setCurrentFlowId(flow.flow_id);
    loadFlowData(flow.flow_id);
    setFlowsMenuAnchor(null);
  };

  // Delete a saved flow (with confirmation dialog)
  const handleDeleteFlow = async () => {
    if (!flowToDelete) return;
    setDeletingFlow(true);
    try {
      const res = await automationAPI.deleteFlowBeta(flowToDelete.id);
      if (res.data?.success) {
        toast.success('Flow deleted');
        // If the deleted flow was the one open in the canvas, reset to a blank flow
        if (flowToDelete.flow_id === currentFlowId) {
          setRightPanel(null);
          resetToBlank();
        }
        setFlowToDelete(null);
        loadFlows();
      } else {
        toast.error(res.data?.msg || 'Failed to delete flow');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete flow');
    } finally {
      setDeletingFlow(false);
    }
  };

  const handleNodeMenuOpen = (_event?: React.MouseEvent<HTMLElement>) => {
    setNodeMenuDialogOpen(true);
    setNodeSearchQuery('');
    setSelectedCategory('all');
  };

  const handleNodeMenuClose = () => {
    setNodeMenuAnchor(null);
  };

  const handleAddNodeFromMenu = (type: string) => {
    addNode(type);
    setNodeMenuAnchor(null);
  };

  // Each output leads to exactly one next step (the engine follows a single
  // edge per output), so a new connection replaces the old one from that output.
  const onConnect = useCallback((params: Connection) => {
    if (!params.source || !params.target) return;
    connectMade.current = true;
    const handle = params.sourceHandle || null;
    const newEdge: Edge = {
      ...params,
      sourceHandle: handle,
      // Include the handle so two outputs of one node can reach the same target.
      id: `edge-${params.source}-${handle || 'out'}-${params.target}`,
      source: params.source,
      target: params.target,
      type: 'flow',
    };
    setEdges((eds) => addEdge(newEdge, eds.filter((e) => !(e.source === params.source && (e.sourceHandle || null) === handle))));
  }, [setEdges]);

  const isValidConnection = useCallback(
    (c: Connection) => !!c.source && !!c.target && c.source !== c.target && c.target !== INITIAL_ID,
    [],
  );

  // Drag a connection into empty space, then pick the next step (auto-connected).
  const onConnectStart = useCallback((_: any, params: OnConnectStartParams) => {
    connectStart.current = params;
    connectMade.current = false;
  }, []);

  const onConnectEnd = useCallback((event: MouseEvent | TouchEvent) => {
    const start = connectStart.current;
    connectStart.current = null;
    if (!start?.nodeId || start.handleType !== 'source' || connectMade.current) return;
    const target = event.target as HTMLElement | null;
    if (!target?.classList?.contains('react-flow__pane')) return;
    const pt = 'changedTouches' in event ? event.changedTouches[0] : (event as MouseEvent);
    const flow = rf.screenToFlowPosition({ x: pt.clientX, y: pt.clientY });
    setQuickAdd({ x: pt.clientX, y: pt.clientY, flow: { x: flow.x, y: flow.y - 40 }, from: { nodeId: start.nodeId, handleId: start.handleId || null } });
  }, [rf]);

  const onNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
    setSettingsOpen(true);
    setRightPanel((p) => (p === 'publish' ? null : p));
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes(DND_MIME)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = (e: React.DragEvent) => {
    const type = e.dataTransfer.getData(DND_MIME);
    if (!type) return;
    e.preventDefault();
    const p = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    addNode(type, { x: p.x - 120, y: p.y - 30 });
  };

  const addNode = (type: string, at?: { x: number; y: number }, connectFrom?: { nodeId: string; handleId: string | null }) => {
    const labels: Record<string, string> = {
      message: 'Send Message',
      question: 'Ask Question',
      condition: 'Condition Branch',
      action: 'Perform Action',
      waTemplate: 'Send WA Template',
      waForm: 'Send WA Form',
      responseSaver: 'Response Saver',
      chatLabels: 'Set Chat Labels',
      disableAutoReply: 'Disable Auto-Reply',
      delay: 'Delay',
      resetSession: 'Reset Session',
      httpRequest: 'Make Request',
      sendEmail: 'Send Email',
      googleSheets: 'Google Sheets',
      agentTransfer: 'Assign Agent',
      aiTransfer: 'AI Transfer',
      mysqlQuery: 'MySQL Query',
      ...EXTRA_NODE_LABELS,
    };
    
    // Drop / quick-add position, otherwise the middle of what's on screen.
    const raw = at || viewCenter();
    const position = snapOn ? snapPos(raw) : raw;

    const newNode: Node = {
      id: `${type}-${Date.now()}`,
      type,
      position,
      selected: true,
      data: { label: labels[type] || 'New Node', ...(defaultDataFor(type) || {}) },
    };
    setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), newNode]);
    if (connectFrom) {
      const handle = connectFrom.handleId || null;
      setEdges((eds) => [
        ...eds.filter((e) => !(e.source === connectFrom.nodeId && (e.sourceHandle || null) === handle)),
        { id: `edge-${connectFrom.nodeId}-${handle || 'out'}-${newNode.id}`, source: connectFrom.nodeId, sourceHandle: handle, target: newNode.id, type: 'flow' },
      ]);
    }
    setContextMenu(null);
    setQuickAdd(null);
    setSpeedDialOpen(false);
    setNodeMenuDialogOpen(false); // close the node menu after picking

    // Select the new node and open its settings so it can be filled in right away.
    setSelectedNodeId(newNode.id);
    setSettingsOpen(true);
    setRightPanel(null);
  };

  // Drop edges that left through an output that no longer exists
  // (e.g. a deleted button, list row, switch case or split branch).
  const removeHandleEdges = (nodeId: string, handleId: string) => {
    setEdges((eds) => eds.filter((e) => !(e.source === nodeId && e.sourceHandle === handleId)));
  };

  const updateNodeData = (nodeId: string, newData: any) => {
    setNodes((nds) => nds.map((n) => n.id === nodeId ? { ...n, data: { ...n.data, ...newData } } : n));
  };

  const deleteNode = () => {
    if (selectedNode) deleteNodesById([selectedNode.id]);
  };

  // Stable actions for the node cards' toolbar; refs give them fresh state.
  const editNodeRef = useRef(editNode);
  editNodeRef.current = editNode;
  const duplicateRef = useRef(duplicateNodes);
  duplicateRef.current = duplicateNodes;
  const deleteRef = useRef(deleteNodesById);
  deleteRef.current = deleteNodesById;
  const builderActions = useMemo(
    () => ({
      editNode: (id: string) => editNodeRef.current(id),
      duplicateNode: (id: string) => duplicateRef.current([id]),
      deleteNode: (id: string) => deleteRef.current([id]),
    }),
    [],
  );

  // What ReactFlow renders: saved nodes/edges + view-only decoration
  // (selection/issue/test highlights, edge type, Start not deletable).
  const simNodes = useMemo(() => new Set(simState?.path || []), [simState]);
  const simEdges = useMemo(() => new Set(simState?.edgePath || []), [simState]);
  const displayNodes = useMemo(
    () =>
      nodes.map((n) => {
        const cls = [
          nodes.length <= 1 ? '' : issueByNode.get(n.id) === 'error' ? 'wf-err' : issueByNode.get(n.id) === 'warning' ? 'wf-warn' : '',
          simState && simState.currentNodeId === n.id ? 'wf-sim-current' : simNodes.has(n.id) ? 'wf-sim-visited' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return { ...n, className: cls || undefined, deletable: !isInitial(n) };
      }),
    [nodes, issueByNode, simState, simNodes],
  );
  const displayEdges = useMemo(
    () =>
      edges.map((e) => ({
        ...e,
        type: 'flow',
        style: undefined,
        animated: simEdges.has(e.id),
        markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16, color: simEdges.has(e.id) || e.selected ? '#008069' : EDGE_COLOR },
      })),
    [edges, simEdges],
  );
  const nodeColorOf = useCallback(
    (n: Node) => (n.type === 'initial' ? '#25d366' : ALL_NODE_TYPES.find((t) => t.type === n.type)?.color || '#999'),
    [],
  );
  const onSimState = useCallback((s: SimState | null) => setSimState(s), []);
  const isEmptyCanvas = nodes.length <= 1 && edges.length === 0;

  const saveStatus = saving
    ? { text: 'Saving…', color: '#64748b' }
    : saveError
      ? { text: 'Not saved', color: '#dc2626' }
      : dirty
        ? { text: 'Unsaved changes', color: '#d97706' }
        : currentFlowId
          ? { text: lastSavedAt ? `Saved ${lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Saved', color: '#16a34a' }
          : { text: 'Not saved yet', color: '#64748b' };
  const publishStatus = !currentFlowId ? 'Draft' : flowActive ? 'Active' : 'Paused';
  const barBtn = { width: 34, height: 34, color: 'text.secondary', '&:hover': { bgcolor: 'action.hover' } } as const;

  return (
    <BuilderActionsContext.Provider value={builderActions}>
    <Box sx={{ height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', bgcolor: isDark ? '#0f1114' : '#fafafa', position: 'relative' }}>
      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <Box
        sx={{
          height: 56,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 1.5,
          bgcolor: 'background.paper',
          borderBottom: '1px solid',
          borderColor: 'divider',
          zIndex: 20,
        }}
      >
        <Tooltip title="My flows" arrow>
          <IconButton size="small" onClick={() => setFlowsDrawerOpen(true)} sx={{ ...barBtn, color: '#0b7285' }}>
            <DashboardIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </Tooltip>
        <Box sx={{ minWidth: 0 }}>
          <TextField
            value={flowName}
            onChange={(e) => setFlowName(e.target.value)}
            variant="standard"
            placeholder="Untitled flow"
            slotProps={{ input: { disableUnderline: true } }}
            sx={{
              width: { xs: 140, md: 220 },
              '& .MuiInputBase-input': { fontSize: 15, fontWeight: 700, py: 0.25, px: 0.75, borderRadius: '6px', '&:hover': { bgcolor: 'action.hover' }, '&:focus': { bgcolor: 'action.hover' } },
            }}
          />
          <Tooltip title={saveError || ''} arrow>
            <Typography sx={{ fontSize: 11, color: saveStatus.color, fontWeight: 600, px: 0.75, lineHeight: 1.2, display: 'flex', alignItems: 'center', gap: 0.5 }} noWrap>
              {saving && <CircularProgress size={9} color="inherit" />}● {saveStatus.text}
            </Typography>
          </Tooltip>
        </Box>

        <Divider orientation="vertical" flexItem sx={{ mx: 0.5, my: 1.25 }} />

        <Tooltip title="Undo (Ctrl+Z)" arrow>
          <span>
            <IconButton size="small" onClick={history.undo} disabled={!history.canUndo} sx={barBtn}>
              <UndoIcon sx={{ fontSize: 19 }} />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Redo (Ctrl+Y)" arrow>
          <span>
            <IconButton size="small" onClick={history.redo} disabled={!history.canRedo} sx={barBtn}>
              <RedoIcon sx={{ fontSize: 19 }} />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Tidy up layout" arrow>
          <IconButton size="small" onClick={tidyUp} sx={barBtn}>
            <TidyIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Fit to screen" arrow>
          <IconButton size="small" onClick={() => rf.fitView({ padding: 0.2, duration: 300 })} sx={barBtn}>
            <FitScreenIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title={snapOn ? 'Snap to grid: on' : 'Snap to grid: off'} arrow>
          <IconButton
            size="small"
            onClick={() => {
              const next = !snapOn;
              setSnapOn(next);
              localStorage.setItem(SNAP_KEY, next ? '1' : '0');
              if (next) {
                // Line up existing steps right away so the effect is visible.
                setNodes((nds) => nds.map((n) => ({ ...n, position: snapPos(n.position) })));
                toast.success('Snap to grid on: steps line up to the grid');
              } else {
                toast('Snap to grid off: steps move freely');
              }
            }}
            sx={{ ...barBtn, color: snapOn ? '#008069' : 'text.disabled', bgcolor: snapOn ? '#e7f7ee' : 'transparent' }}
          >
            <SnapIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Add a step (Ctrl+K)" arrow>
          <Button
            size="small"
            startIcon={<AddIcon />}
            onClick={() => keyHandlers.current.add()}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px', ml: 0.5, display: { xs: 'none', md: 'inline-flex' } }}
          >
            Add step
          </Button>
        </Tooltip>

        <Box sx={{ flex: 1 }} />

        {/* Issues */}
        <Tooltip title={issues.length ? 'Problems in this flow' : 'No problems found'} arrow>
          <Button
            size="small"
            onClick={(e) => setIssuesAnchor(e.currentTarget)}
            startIcon={errorCount ? <ErrorIcon /> : issues.length ? <WarnIcon /> : <OkIcon />}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: '8px',
              color: errorCount ? '#dc2626' : issues.length ? '#d97706' : '#16a34a',
              bgcolor: errorCount ? '#fef2f2' : issues.length ? '#fffbeb' : '#f0fdf4',
              '&:hover': { bgcolor: errorCount ? '#fee2e2' : issues.length ? '#fef3c7' : '#dcfce7' },
            }}
          >
            {issues.length ? `${issues.length} issue${issues.length > 1 ? 's' : ''}` : 'Ready'}
          </Button>
        </Tooltip>
        <Menu
          anchorEl={issuesAnchor}
          open={!!issuesAnchor}
          onClose={() => setIssuesAnchor(null)}
          slotProps={{ paper: { sx: { width: 360, maxHeight: 420, borderRadius: '12px' } } }}
        >
          {issues.length === 0 ? (
            <MenuItem disabled sx={{ fontSize: 13 }}>No problems found. Use Test to try the flow.</MenuItem>
          ) : (
            issues.map((i) => (
              <MenuItem
                key={i.id}
                onClick={() => {
                  setIssuesAnchor(null);
                  if (i.nodeId) {
                    focusNode(i.nodeId);
                    editNode(i.nodeId);
                  }
                }}
                sx={{ whiteSpace: 'normal', alignItems: 'flex-start', gap: 1, fontSize: 12.5, py: 1 }}
              >
                {i.level === 'error' ? <ErrorIcon sx={{ fontSize: 17, color: '#dc2626', mt: '1px' }} /> : <WarnIcon sx={{ fontSize: 17, color: '#d97706', mt: '1px' }} />}
                <span>{i.text}</span>
              </MenuItem>
            ))
          )}
        </Menu>

        <Tooltip title="AI Flow Builder" arrow>
          <IconButton
            size="small"
            onClick={() => setShowAIDialog(true)}
            sx={{ width: 34, height: 34, background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)', color: '#fff', '&:hover': { background: 'linear-gradient(135deg, #9333ea 0%, #6d28d9 100%)' } }}
          >
            <AIIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>

        <Button
          size="small"
          variant={rightPanel === 'test' ? 'contained' : 'outlined'}
          disableElevation
          startIcon={<PlayIcon />}
          onClick={() => { setRightPanel((p) => (p === 'test' ? null : 'test')); setSettingsOpen(false); }}
          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', borderColor: '#008069', color: rightPanel === 'test' ? '#fff' : '#008069', bgcolor: rightPanel === 'test' ? '#008069' : 'transparent', '&:hover': { borderColor: '#006854', bgcolor: rightPanel === 'test' ? '#006854' : '#e7f7ee' } }}
        >
          Test
        </Button>

        <Button
          size="small"
          variant="outlined"
          startIcon={<PublishIcon />}
          onClick={() => { setRightPanel((p) => (p === 'publish' ? null : 'publish')); setSettingsOpen(false); }}
          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', color: 'text.primary', borderColor: 'divider', '&:hover': { borderColor: 'text.secondary' } }}
        >
          <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>Publish&nbsp;</Box>
          <Box
            component="span"
            sx={{
              fontSize: 10.5,
              fontWeight: 700,
              px: 0.75,
              py: 0.1,
              borderRadius: '6px',
              bgcolor: publishStatus === 'Active' ? '#dcfce7' : publishStatus === 'Paused' ? '#fef3c7' : '#f1f5f9',
              color: publishStatus === 'Active' ? '#15803d' : publishStatus === 'Paused' ? '#b45309' : '#475569',
            }}
          >
            {publishStatus}
          </Box>
        </Button>

        <Button
          size="small"
          variant="contained"
          disableElevation
          onClick={() => handleSave()}
          disabled={saving}
          startIcon={saving ? <CircularProgress size={14} color="inherit" /> : <SaveIcon />}
          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', bgcolor: '#008069', '&:hover': { bgcolor: '#006854' } }}
        >
          Save
        </Button>

        <IconButton size="small" onClick={(e) => setMoreAnchor(e.currentTarget)} sx={barBtn}>
          <MoreIcon sx={{ fontSize: 20 }} />
        </IconButton>
        <Menu anchorEl={moreAnchor} open={!!moreAnchor} onClose={() => setMoreAnchor(null)} slotProps={{ paper: { sx: { borderRadius: '12px', minWidth: 230 } } }}>
          <MenuItem onClick={() => { setMoreAnchor(null); createNewFlowQuick(); }} sx={{ fontSize: 13, gap: 1.25 }}>
            <AddIcon sx={{ fontSize: 18 }} /> New flow
          </MenuItem>
          <MenuItem onClick={() => { setMoreAnchor(null); setShowImportDialog(true); }} sx={{ fontSize: 13, gap: 1.25 }}>
            <ImportIcon sx={{ fontSize: 18 }} /> Import JSON
          </MenuItem>
          <MenuItem onClick={() => { setMoreAnchor(null); handleExportFlow(); }} sx={{ fontSize: 13, gap: 1.25 }}>
            <ExportIcon sx={{ fontSize: 18 }} /> Export JSON
          </MenuItem>
          <MenuItem onClick={() => { setMoreAnchor(null); setPaletteOpen((o) => { localStorage.setItem(PALETTE_KEY, o ? '0' : '1'); return !o; }); }} sx={{ fontSize: 13, gap: 1.25 }}>
            <PaletteIcon sx={{ fontSize: 18 }} /> {paletteOpen ? 'Hide' : 'Show'} steps panel
          </MenuItem>
          <MenuItem onClick={() => setAutosave((a) => { localStorage.setItem(AUTOSAVE_KEY, a ? '0' : '1'); return !a; })} sx={{ fontSize: 13, gap: 1.25 }}>
            <SaveAltIcon sx={{ fontSize: 18 }} /> Autosave: {autosave ? 'On' : 'Off'}
          </MenuItem>
          <Divider />
          <MenuItem onClick={() => { setMoreAnchor(null); setShowKeyboardShortcuts(true); }} sx={{ fontSize: 13, gap: 1.25 }}>
            <KeyboardIcon sx={{ fontSize: 18 }} /> Keyboard shortcuts
          </MenuItem>
          <MenuItem onClick={() => { setMoreAnchor(null); setShowTutorial(true); setTutorialStep(0); }} sx={{ fontSize: 13, gap: 1.25 }}>
            <HelpCenterIcon sx={{ fontSize: 18 }} /> Tutorial
          </MenuItem>
        </Menu>
      </Box>

      {/* Flows — left side drawer (matches reference) */}
      <Drawer
        anchor="left"
        open={flowsDrawerOpen}
        onClose={() => setFlowsDrawerOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: { xs: '100%', sm: 320 },
              borderTopRightRadius: 16,
              borderBottomRightRadius: 16,
              display: 'flex',
              flexDirection: 'column',
            },
          },
        }}
      >
        {/* Header */}
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ width: 30, height: 30, borderRadius: '8px', background: 'linear-gradient(135deg,#25d366,#008069)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DashboardIcon sx={{ fontSize: 17, color: '#fff' }} />
            </Box>
            <Typography sx={{ fontWeight: 700, fontSize: '15px', color: 'text.primary' }}>
              Flows
            </Typography>
            <Box sx={{ bgcolor: '#e7f7ee', color: '#087f5b', fontSize: '11px', fontWeight: 700, px: 0.85, py: 0.15, borderRadius: '6px' }}>
              {flows.length}
            </Box>
          </Box>
          <IconButton size="small" onClick={() => setFlowsDrawerOpen(false)}>
            <CloseIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Box>

        {/* Search */}
        <Box sx={{ p: 2, pb: 1 }}>
          <TextField
            fullWidth size="small" placeholder="Search flows..."
            value={flowsSearchQuery}
            onChange={(e) => setFlowsSearchQuery(e.target.value)}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> } }}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: 'action.hover', fontSize: '13px' } }}
          />
        </Box>

        {/* Flow cards */}
        <Box sx={{ flex: 1, overflowY: 'auto', px: 1.5, pb: 2 }}>
          {(() => {
            const q = flowsSearchQuery.trim().toLowerCase();
            const list = flows.filter((f: any) => !q || String(f.name || '').toLowerCase().includes(q));
            if (list.length === 0) {
              return (
                <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
                  <Typography sx={{ fontSize: '13px' }}>No flows found</Typography>
                </Box>
              );
            }
            return list.map((flow: any) => {
              const active = flow.flow_id === currentFlowId;
              const flowDate = flow.createdAt || flow.created_at;
              return (
                <Box
                  key={flow.id || flow.flow_id}
                  sx={{
                    p: 1.5, mb: 1, borderRadius: '10px',
                    border: active ? '1.5px solid #008069' : '1px solid',
                    borderColor: active ? '#008069' : 'divider',
                    bgcolor: active ? (isDark ? 'rgba(0,128,105,0.15)' : '#f0f9f7') : 'background.paper',
                    display: 'flex', alignItems: 'flex-start', gap: 1,
                    transition: 'all 0.15s',
                    '&:hover': { borderColor: '#25d366', bgcolor: isDark ? 'rgba(37,211,102,0.12)' : '#f6fdf9' },
                  }}
                >
                  {/* Clickable info area */}
                  <Box
                    onClick={() => { handleSelectFlow(flow); setFlowsDrawerOpen(false); }}
                    sx={{ flex: 1, minWidth: 0, cursor: 'pointer' }}
                  >
                    <Typography sx={{ fontSize: '13.5px', fontWeight: 600, color: 'text.primary', mb: 0.25 }} noWrap>
                      {flow.name || 'Untitled'}
                    </Typography>
                    <Typography sx={{ fontSize: '11px', color: 'text.secondary' }} noWrap>
                      {flow.flow_id}
                    </Typography>
                    {flowDate && (
                      <Typography sx={{ fontSize: '10.5px', color: 'text.secondary' }}>
                        {new Date(flowDate).toLocaleDateString()}
                      </Typography>
                    )}
                  </Box>
                  {/* Delete button */}
                  <Tooltip title="Delete flow">
                    <IconButton
                      size="small"
                      onClick={(e) => { e.stopPropagation(); setFlowToDelete(flow); }}
                      sx={{ color: 'text.disabled', flexShrink: 0, '&:hover': { color: '#ef4444', bgcolor: '#fee2e2' } }}
                    >
                      <DeleteIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Tooltip>
                </Box>
              );
            });
          })()}
        </Box>

        {/* New flow */}
        <Box sx={{ p: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
          <Button
            fullWidth variant="contained" disableElevation startIcon={<AddIcon sx={{ fontSize: 16 }} />}
            onClick={() => { setShowNewFlowDialog(true); setFlowsDrawerOpen(false); }}
            sx={{ textTransform: 'none', bgcolor: '#008069', borderRadius: '10px', fontWeight: 600, fontSize: '13px', '&:hover': { bgcolor: '#006854' } }}
          >
            Create New Flow
          </Button>
        </Box>
      </Drawer>

      {/* Delete Flow confirmation dialog */}
      <Dialog open={!!flowToDelete} onClose={() => !deletingFlow && setFlowToDelete(null)}
        slotProps={{ paper: { sx: { borderRadius: 3, maxWidth: 380 } } }}>
        <Box sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
            <Box sx={{ width: 40, height: 40, borderRadius: '10px', bgcolor: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <DeleteIcon sx={{ fontSize: 20, color: '#ef4444' }} />
            </Box>
            <Typography sx={{ fontWeight: 700, fontSize: '16px', color: 'text.primary' }}>Delete Flow?</Typography>
          </Box>
          <Typography sx={{ fontSize: '13.5px', color: 'text.secondary', mb: 0.5 }}>
            Are you sure you want to delete <strong>{flowToDelete?.name || 'this flow'}</strong>?
          </Typography>
          <Typography sx={{ fontSize: '12px', color: '#e08600', bgcolor: '#fff8e1', border: '1px solid #ffe3a3', borderRadius: '8px', p: 1.25, mt: 1.5 }}>
            ⚠️ This permanently removes the flow. Any chatbot using it will stop working.
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2.5 }}>
            <Button onClick={() => setFlowToDelete(null)} disabled={deletingFlow}
              sx={{ textTransform: 'none', color: 'text.secondary', fontWeight: 600, fontSize: '13px' }}>
              Cancel
            </Button>
            <Button variant="contained" onClick={handleDeleteFlow} disabled={deletingFlow} disableElevation
              startIcon={deletingFlow ? <CircularProgress size={14} color="inherit" /> : <DeleteIcon sx={{ fontSize: 16 }} />}
              sx={{ textTransform: 'none', bgcolor: '#ef4444', fontWeight: 600, fontSize: '13px', borderRadius: '8px', '&:hover': { bgcolor: '#dc2626' } }}>
              {deletingFlow ? 'Deleting…' : 'Delete'}
            </Button>
          </Box>
        </Box>
      </Dialog>

      {/* Hidden legacy top bar (kept for the embedded dialogs/menus below) */}
      <Box sx={{ display: 'none' }}>
        {/* First Row - Flow Info and Actions */}
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 52 }}>
          {/* Left Side - Flow Name & Type */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box>
              <Typography 
                variant="h6" 
                sx={{ 
                  color: '#1a1a1a', 
                  fontSize: '16px',
                  fontWeight: 600,
                  mb: 0.25,
                  lineHeight: 1.2
                }}
              >
                {flowName || 'Untitled Flow'}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Chip
                  label="WhatsApp Bot"
                  size="small"
                  sx={{
                    bgcolor: '#e8f5e9',
                    color: '#2e7d32',
                    fontWeight: 600,
                    fontSize: '10px',
                    height: 20,
                    '& .MuiChip-label': { px: 1 }
                  }}
                />
                <Typography sx={{ fontSize: '11px', color: 'text.secondary' }}>
                  {nodes.length} node{nodes.length !== 1 ? 's' : ''}
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Right Side - Action Buttons */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {/* Back Button - Navigate to flows list */}
            <Button
              variant="outlined"
              startIcon={<ChevronLeftIcon sx={{ fontSize: 18 }} />}
              onClick={() => window.location.href = '/user/automation'}
              sx={{
                textTransform: 'none',
                borderColor: '#128c7e',
                color: '#128c7e',
                fontWeight: 600,
                fontSize: '12px',
                px: 2,
                py: 0.75,
                height: 36,
                borderRadius: '6px',
                '&:hover': {
                  borderColor: '#0f7a6a',
                  bgcolor: 'rgba(18, 140, 126, 0.04)'
                }
              }}
            >
              Back
            </Button>

            {/* Save Flow Button - Primary Action */}
            <Button
              variant="contained"
              startIcon={<SaveIcon sx={{ fontSize: 16 }} />}
              onClick={() => handleSave()}
              sx={{
                textTransform: 'none',
                bgcolor: '#128c7e',
                color: 'white',
                fontWeight: 600,
                fontSize: '12px',
                px: 2.5,
                py: 0.75,
                height: 36,
                boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
                borderRadius: '6px',
                '&:hover': {
                  bgcolor: '#0f7a6a',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.16)'
                }
              }}
            >
              Save Flow
            </Button>

            <Divider orientation="vertical" flexItem sx={{ mx: 0.5, my: 0.75 }} />

            {/* Export Button */}
            <IconButton
              onClick={handleExportFlow}
              title="Export Flow"
              sx={{
                width: 36,
                height: 36,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '6px',
                '&:hover': {
                  bgcolor: 'action.hover',
                  borderColor: 'divider'
                }
              }}
            >
              <CloudIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
            </IconButton>

            {/* Settings Button */}
            <IconButton
              sx={{
                width: 36,
                height: 36,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '6px',
                '&:hover': {
                  bgcolor: 'action.hover',
                  borderColor: 'divider'
                }
              }}
            >
              <SettingsIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
            </IconButton>
          </Box>
        </Box>

        {/* Second Row - Toolbar Controls */}
        <Box sx={{ 
          px: 2, 
          py: 1, 
          display: 'flex', 
          alignItems: 'center', 
          gap: 1, 
          borderTop: '1px solid',
          borderColor: 'divider',
          minHeight: 44,
          flexWrap: 'wrap',
          bgcolor: 'action.hover'
        }}>
            {/* Node Menu */}
            <Button
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 14 }} />}
              endIcon={<ArrowDownIcon sx={{ fontSize: 14 }} />}
              onClick={handleNodeMenuOpen}
              sx={{
                textTransform: 'none',
                color: 'text.primary',
                fontWeight: 500,
                fontSize: '11px',
                minWidth: 'auto',
                px: 1,
                py: 0.5,
                height: 28,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '4px',
                bgcolor: 'background.paper',
                '&:hover': { bgcolor: 'action.hover', borderColor: 'divider' }
              }}
            >
              Node Menu
            </Button>
            
            {/* Node Menu — right side drawer (matches reference) */}
            <Drawer
              anchor="right"
              open={nodeMenuDialogOpen}
              onClose={() => setNodeMenuDialogOpen(false)}
              slotProps={{
                paper: {
                  sx: {
                    width: { xs: '100%', sm: 400 },
                    borderTopLeftRadius: 16,
                    borderBottomLeftRadius: 16,
                    display: 'flex',
                    flexDirection: 'column',
                  }
                }
              }}
            >
              {/* Header */}
              <Box sx={{ 
                p: 2.5, 
                borderBottom: '1px solid',
                borderColor: 'divider',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box sx={{ 
                    width: 32, 
                    height: 32, 
                    borderRadius: '6px',
                    bgcolor: 'action.hover',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <AddIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '16px' }}>
                    Node Menu
                  </Typography>
                </Box>
                <IconButton size="small" onClick={() => setNodeMenuDialogOpen(false)}>
                  <CloseIcon sx={{ fontSize: 20 }} />
                </IconButton>
              </Box>

              {/* Search Bar */}
              <Box sx={{ p: 2.5, pt: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search nodes..."
                  value={nodeSearchQuery}
                  onChange={(e) => setNodeSearchQuery(e.target.value)}
                  slotProps={{
                    input: {
                      startAdornment: <SearchIcon sx={{ fontSize: 18, color: 'text.secondary', mr: 1 }} />,
                    },
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '8px',
                      bgcolor: 'action.hover',
                      fontSize: '13px',
                      '& fieldset': { borderColor: 'divider' }
                    }
                  }}
                />
              </Box>

              {/* Category Tabs */}
              <Box sx={{ 
                px: 2.5, 
                pt: 2, 
                pb: 1,
                display: 'flex', 
                gap: 1,
                borderBottom: '1px solid',
                borderColor: 'divider',
                overflowX: 'auto'
              }}>
                {CATEGORIES.map((cat) => (
                  <Chip
                    key={cat.id}
                    label={cat.label}
                    onClick={() => setSelectedCategory(cat.id)}
                    sx={{
                      fontWeight: 600,
                      fontSize: '12px',
                      height: 28,
                      borderRadius: '6px',
                      bgcolor: selectedCategory === cat.id ? '#008069' : 'action.selected',
                      color: selectedCategory === cat.id ? 'white' : 'text.secondary',
                      '&:hover': {
                        bgcolor: selectedCategory === cat.id ? '#006854' : 'action.hover',
                      }
                    }}
                  />
                ))}
              </Box>

              {/* Node List */}
              <Box sx={{ flex: 1, overflowY: 'auto' }}>
                <List sx={{ py: 1 }}>
                  {getFilteredNodes().map((node) => (
                    <ListItem
                      key={node.id}
                      component="div"
                      onClick={() => {
                        addNode(node.type);
                        setNodeMenuDialogOpen(false);
                      }}
                      sx={{
                        px: 2.5,
                        py: 1.5,
                        cursor: 'pointer',
                        '&:hover': {
                          bgcolor: 'action.hover'
                        }
                      }}
                    >
                      <Box sx={{ 
                        width: 40, 
                        height: 40, 
                        borderRadius: '8px',
                        bgcolor: `${node.color}15`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mr: 2,
                        flexShrink: 0
                      }}>
                        {React.cloneElement(node.icon, { 
                          sx: { fontSize: 20, color: node.color } 
                        })}
                      </Box>
                      <ListItemText
                        primary={node.name}
                        secondary={node.description}
                        slotProps={{
                          primary: {
                            sx: { fontWeight: 600, fontSize: '14px', color: 'text.primary', mb: 0.25 }
                          },
                          secondary: {
                            sx: { fontSize: '12px', color: 'text.secondary', lineHeight: 1.4 }
                          }
                        }}
                      />
                      <Box sx={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        bgcolor: node.color,
                        flexShrink: 0,
                        ml: 2
                      }} />
                    </ListItem>
                  ))}
                  {getFilteredNodes().length === 0 && (
                    <Box sx={{ py: 6, textAlign: 'center' }}>
                      <Typography sx={{ color: 'text.secondary', fontSize: '14px' }}>
                        No nodes found
                      </Typography>
                    </Box>
                  )}
                </List>
              </Box>
            </Drawer>

            {/* Flows Menu */}
            <Button
              size="small"
              startIcon={<ListIcon sx={{ fontSize: 14 }} />}
              endIcon={<ArrowDownIcon sx={{ fontSize: 14 }} />}
              onClick={(e) => setFlowsMenuAnchor(e.currentTarget)}
              sx={{
                textTransform: 'none',
                color: 'text.primary',
                fontWeight: 500,
                fontSize: '12px',
                minWidth: 'auto',
                px: 1.5,
                py: 0.75,
                height: 32,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '6px',
                bgcolor: 'background.paper',
                '&:hover': { bgcolor: 'action.hover', borderColor: 'divider' }
              }}
            >
              My Flows
            </Button>
            <Menu
              anchorEl={flowsMenuAnchor}
              open={Boolean(flowsMenuAnchor)}
              onClose={() => setFlowsMenuAnchor(null)}
              slotProps={{
                paper: {
                  sx: {
                    maxHeight: 400,
                    width: 300,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: '8px',
                    mt: 0.5,
                    '& .MuiMenuItem-root': {
                      fontSize: '12px',
                      py: 1.25,
                      px: 2
                    }
                  }
                }
              }}
            >
              {flows.length === 0 ? (
                <MenuItem disabled>
                  <ListItemText 
                    primary="No flows available"
                    slotProps={{
                      primary: { sx: { fontSize: '12px', color: 'text.secondary' } }
                    }}
                  />
                </MenuItem>
              ) : (
                flows.map((flow) => (
                  <MenuItem 
                    key={flow.id} 
                    onClick={() => handleSelectFlow(flow)}
                    selected={flow.flow_id === currentFlowId}
                    sx={{
                      bgcolor: flow.flow_id === currentFlowId ? 'action.selected' : 'transparent',
                      '&:hover': {
                        bgcolor: flow.flow_id === currentFlowId ? 'action.selected' : 'action.hover'
                      }
                    }}
                  >
                    <ListItemText 
                      primary={flow.name} 
                      secondary={(flow.createdAt || flow.created_at) ? new Date(flow.createdAt || flow.created_at).toLocaleDateString() : ''}
                      slotProps={{
                        primary: { sx: { fontSize: '12px', fontWeight: 500, color: 'text.primary' } },
                        secondary: { sx: { fontSize: '10px', color: 'text.secondary' } }
                      }}
                    />
                  </MenuItem>
                ))
              )}
              <Divider sx={{ my: 1 }} />
              <MenuItem onClick={() => { setShowNewFlowDialog(true); setFlowsMenuAnchor(null); }}>
                <AddIcon sx={{ fontSize: 16, mr: 1.5, color: '#128c7e' }} />
                <ListItemText 
                  primary="Create New Flow"
                  slotProps={{
                    primary: { sx: { fontSize: '12px', fontWeight: 600, color: '#128c7e' } }
                  }}
                />
              </MenuItem>
            </Menu>

            <Divider orientation="vertical" flexItem sx={{ mx: 0.75, my: 0.5 }} />

            {/* New Flow */}
            <Button
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 14 }} />}
              onClick={() => setShowNewFlowDialog(true)}
              sx={{
                textTransform: 'none',
                color: 'text.primary',
                fontWeight: 500,
                fontSize: '12px',
                minWidth: 'auto',
                px: 1.5,
                py: 0.75,
                height: 32,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '6px',
                bgcolor: 'background.paper',
                '&:hover': { bgcolor: 'action.hover', borderColor: 'divider' }
              }}
            >
              New
            </Button>

            {/* Import Template */}
            <Button
              size="small"
              startIcon={<DownloadIcon sx={{ fontSize: 14 }} />}
              onClick={() => setShowImportDialog(true)}
              sx={{
                textTransform: 'none',
                color: 'text.primary',
                fontWeight: 500,
                fontSize: '12px',
                minWidth: 'auto',
                px: 1.5,
                py: 0.75,
                height: 32,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '6px',
                bgcolor: 'background.paper',
                '&:hover': { bgcolor: 'action.hover', borderColor: 'divider' }
              }}
            >
              Import
            </Button>

            <Divider orientation="vertical" flexItem sx={{ mx: 0.75, my: 0.5 }} />

            {/* AI Flow Builder */}
            <Button
              size="small"
              startIcon={<AIIcon sx={{ fontSize: 14 }} />}
              onClick={() => setShowAIDialog(true)}
              sx={{
                textTransform: 'none',
                color: '#7c3aed',
                fontWeight: 600,
                fontSize: '12px',
                minWidth: 'auto',
                px: 1.5,
                py: 0.75,
                height: 32,
                border: '1px solid #e9d5ff',
                borderRadius: '6px',
                bgcolor: '#faf5ff',
                '&:hover': { bgcolor: '#f3e8ff', borderColor: '#d8b4fe' }
              }}
            >
              AI Builder
            </Button>
          </Box>
        </Box>

      {/* Canvas Area */}
      <Box
        ref={canvasRef}
        onDragOver={onDragOver}
        onDrop={onDrop}
        sx={{
          flex: 1,
          minHeight: 0,
          position: 'relative',
          '@keyframes wacrm-dash': { to: { strokeDashoffset: -20 } },
          '& .react-flow__node.selected > div': { outline: '2px solid #008069', outlineOffset: '3px', borderRadius: '14px' },
          '& .react-flow__node.wf-warn > div': { boxShadow: '0 0 0 2px #fcd34d, 0 4px 14px rgba(0,0,0,0.08)' },
          '& .react-flow__node.wf-err > div': { boxShadow: '0 0 0 2px #fca5a5, 0 4px 14px rgba(0,0,0,0.08)' },
          '& .react-flow__node.wf-sim-visited > div': { boxShadow: '0 0 0 2px #86efac, 0 4px 14px rgba(0,0,0,0.08)' },
          '& .react-flow__node.wf-sim-current > div': { boxShadow: '0 0 0 3px #16a34a, 0 0 24px rgba(22,163,74,0.45)' },
          '& .react-flow__handle': { cursor: 'crosshair' },
          '& .react-flow__controls-button': { width: 28, height: 28 },
        }}
      >
        <ReactFlow
          nodes={displayNodes}
          edges={displayEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onConnectStart={onConnectStart}
          onConnectEnd={onConnectEnd}
          isValidConnection={isValidConnection}
          onNodeClick={onNodeClick}
          onNodeDoubleClick={(_e, n) => editNode(n.id)}
          onNodeDragStart={() => setDragging(true)}
          onNodeDragStop={() => setDragging(false)}
          onSelectionDragStart={() => setDragging(true)}
          onSelectionDragStop={() => setDragging(false)}
          onPaneClick={() => {
            setContextMenu(null);
            setSettingsOpen(false);
          }}
          onPaneContextMenu={(e) => {
            e.preventDefault();
            const f = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
            setQuickAdd({ x: e.clientX, y: e.clientY, flow: f });
          }}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          defaultEdgeOptions={defaultEdgeOptions}
          connectionLineType={ConnectionLineType.SmoothStep}
          connectionLineStyle={{ stroke: '#008069', strokeWidth: 2 }}
          snapToGrid={snapOn}
          snapGrid={SNAP_GRID}
          deleteKeyCode={['Delete', 'Backspace']}
          selectionKeyCode="Shift"
          multiSelectionKeyCode={['Meta', 'Control']}
          minZoom={0.2}
          maxZoom={2}
          fitView
          fitViewOptions={{ padding: 0.25, maxZoom: 1 }}
          style={{ background: isDark ? '#0f1114' : '#f6f7f9' }}
        >
          {/* Visible grid lines while snapping; faint dots otherwise. */}
          {snapOn ? (
            <Background variant={BackgroundVariant.Lines} color={isDark ? '#2c333b' : '#d3dae2'} gap={SNAP_GRID[0]} lineWidth={1} />
          ) : (
            <Background variant={BackgroundVariant.Dots} color={isDark ? '#2a2f36' : '#d5dae0'} gap={16} size={1.2} />
          )}
          <Controls
            position="bottom-left"
            showInteractive={false}
            style={{ left: paletteOpen ? 276 : 12, bottom: 12, borderRadius: 8, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.12)', transition: 'left .2s' }}
          />
          {!(settingsOpen && selectedNode) && !rightPanel && (
            <MiniMap
              position="bottom-right"
              pannable
              zoomable
              style={{ backgroundColor: isDark ? '#1a1d21' : 'white', border: isDark ? '1px solid #2a2f36' : '1px solid #e0e0e0', borderRadius: 10, bottom: 12, right: 12, width: 180, height: 120 }}
              nodeColor={nodeColorOf}
              nodeBorderRadius={6}
              maskColor="rgba(0, 0, 0, 0.06)"
            />
          )}
        </ReactFlow>

        {/* Steps palette (drag & drop) */}
        {paletteOpen ? (
          <NodePalette
            items={PALETTE_ITEMS}
            categories={PALETTE_CATS}
            onPick={(t) => addNode(t)}
            onCollapse={() => {
              setPaletteOpen(false);
              localStorage.setItem(PALETTE_KEY, '0');
            }}
          />
        ) : (
          <Tooltip title="Show steps" placement="right" arrow>
            <Button
              variant="contained"
              disableElevation
              startIcon={<AddIcon />}
              onClick={() => {
                setPaletteOpen(true);
                localStorage.setItem(PALETTE_KEY, '1');
              }}
              sx={{ position: 'absolute', top: 12, left: 12, zIndex: 15, textTransform: 'none', fontWeight: 700, borderRadius: '10px', bgcolor: '#008069', '&:hover': { bgcolor: '#006854' } }}
            >
              Steps
            </Button>
          </Tooltip>
        )}

        {/* Empty-state hint */}
        {isEmptyCanvas && (
          <Box sx={{ position: 'absolute', bottom: 28, left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: 1.5, maxWidth: 560, zIndex: 5, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', borderRadius: '14px', boxShadow: '0 4px 18px rgba(0,0,0,0.08)', px: 2, py: 1.5 }}>
            <Box sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: '12px', bgcolor: '#e7f7ee', color: '#008069', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FlowIcon sx={{ fontSize: 22 }} />
            </Box>
            <Box>
            <Typography sx={{ fontWeight: 700, fontSize: 14 }}>Build your first flow</Typography>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
              Drag a step from the left onto the canvas, or drag from the green dot on <b>Start</b> into empty space to add a connected step. Use <b>Test</b> to try it before you publish.
            </Typography>
            </Box>
          </Box>
        )}

        {/* Quick add: pane right-click, drag-to-empty-space, Ctrl+K */}
        <QuickAddMenu
          anchor={quickAdd ? { x: quickAdd.x, y: quickAdd.y } : null}
          items={PALETTE_ITEMS}
          categories={PALETTE_CATS}
          title={quickAdd?.from ? 'Add the next step (auto-connected)' : 'Add a step'}
          onPick={(t) => quickAdd && addNode(t, quickAdd.flow, quickAdd.from)}
          onClose={() => setQuickAdd(null)}
        />

        {/* Test / Publish side panels */}
        {rightPanel && (
          <Paper
            elevation={0}
            sx={{ position: 'absolute', top: 12, right: 12, bottom: 12, width: { xs: 'calc(100% - 24px)', sm: 380 }, zIndex: 30, borderRadius: '14px', overflow: 'hidden', border: '1px solid', borderColor: 'divider', boxShadow: '0 8px 30px rgba(0,0,0,0.14)' }}
          >
            {rightPanel === 'test' ? (
              <SimulatorPanel
                nodes={nodes}
                edges={edges}
                labelOf={labelOf}
                onClose={() => setRightPanel(null)}
                onStateChange={onSimState}
                onFocusNode={focusNode}
              />
            ) : (
              <PublishPanel
                flowId={currentFlowId}
                flowDbId={currentFlow?.id ?? null}
                flowName={flowName}
                flowSource={flowSource}
                flowActive={flowActive}
                dirty={dirty}
                issues={issues}
                onSave={() => handleSave()}
                onSetFlowActive={setFlowActiveRemote}
                onFocusNode={(id) => {
                  focusNode(id);
                }}
                onClose={() => setRightPanel(null)}
              />
            )}
          </Paper>
        )}

        {/* Settings Panel - Node Editor */}
        {selectedNode && settingsOpen && !rightPanel && (
          <Paper
            elevation={0}
            sx={{
              position: 'absolute',
              top: 12,
              right: 12,
              bottom: 12,
              width: { xs: 'calc(100% - 24px)', sm: 380 },
              overflowY: 'auto',
              zIndex: 30,
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: '14px',
              boxShadow: '0 8px 30px rgba(0,0,0,0.14)'
            }}
          >
            {/* Panel Header */}
            <Box sx={{ 
              p: 2, 
              borderBottom: '1px solid',
              borderColor: 'divider',
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              bgcolor: 'action.hover'
            }}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, fontSize: '14px', color: 'text.primary', mb: 0.25 }}>
                  Node Settings
                </Typography>
                <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary' }}>
                  {selectedNode.type === 'initial' && 'Initial Node'}
                  {selectedNode.type === 'message' && 'Send Message'}
                  {selectedNode.type === 'question' && 'Ask Question'}
                  {selectedNode.type === 'condition' && 'Condition Branch'}
                  {selectedNode.type === 'action' && 'Action'}
                  {selectedNode.type === 'waTemplate' && 'Send WA Template'}
                  {selectedNode.type === 'waForm' && 'Send WA Form'}
                  {selectedNode.type === 'responseSaver' && 'Response Saver'}
                  {selectedNode.type === 'chatLabels' && 'Set Chat Labels'}
                  {selectedNode.type === 'disableAutoReply' && 'Disable Auto-Reply'}
                  {selectedNode.type === 'delay' && 'Delay'}
                  {selectedNode.type === 'resetSession' && 'Reset Session'}
                  {selectedNode.type === 'httpRequest' && 'Make Request'}
                  {selectedNode.type === 'sendEmail' && 'Send Email'}
                  {selectedNode.type === 'googleSheets' && 'Google Sheets'}
                  {selectedNode.type === 'agentTransfer' && 'Agent Transfer'}
                  {selectedNode.type === 'aiTransfer' && 'AI Transfer'}
                  {selectedNode.type === 'mysqlQuery' && 'MySQL Query'}
                  {selectedNode.type ? EXTRA_NODE_LABELS[selectedNode.type] : null}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 0.25 }}>
                <Tooltip title="Show on canvas">
                  <IconButton size="small" onClick={() => focusNode(selectedNode.id)} sx={{ width: 32, height: 32 }}>
                    <FitScreenIcon sx={{ fontSize: 17 }} />
                  </IconButton>
                </Tooltip>
                {!isInitial(selectedNode) && (
                  <>
                    <Tooltip title="Duplicate (Ctrl+D)">
                      <IconButton size="small" onClick={() => duplicateNodes([selectedNode.id])} sx={{ width: 32, height: 32 }}>
                        <DuplicateIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton size="small" onClick={deleteNode} sx={{ width: 32, height: 32, '&:hover': { color: '#dc2626', bgcolor: '#fee2e2' } }}>
                        <DeleteIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </Tooltip>
                  </>
                )}
                <Tooltip title="Close (Esc)">
                  <IconButton size="small" onClick={() => setSettingsOpen(false)} sx={{ width: 32, height: 32 }}>
                    <CloseIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>

            {/* Panel Content */}
            <Box sx={{ p: 2.5 }}>
              {/* Problems for this step */}
              {issues.filter((i) => i.nodeId === selectedNode.id).map((i) => (
                <Alert key={i.id} severity={i.level === 'error' ? 'error' : 'warning'} sx={{ mb: 1.5, py: 0, fontSize: 12, '& .MuiAlert-icon': { fontSize: 18 } }}>
                  {i.text}
                </Alert>
              ))}

              {/* What the customer sees */}
              {(() => {
                const p = previewForNode(selectedNode);
                if (!p) return null;
                return (
                  <Box sx={{ mb: 2.5 }}>
                    <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Customer sees
                    </Typography>
                    <WaWallpaper sx={{ borderRadius: '10px', p: 1.25, border: '1px solid', borderColor: 'divider' }}>
                      <WaMessagePreview {...p} />
                    </WaWallpaper>
                  </Box>
                );
              })()}
              <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                General
              </Typography>

              <TextField 
                fullWidth 
                label="Node Label" 
                value={selectedNode.data.label || ''} 
                onChange={(e) => updateNodeData(selectedNode.id, { label: e.target.value })} 
                sx={{ 
                  mb: 2.5,
                  '& .MuiInputLabel-root': { fontSize: '13px' },
                  '& .MuiOutlinedInput-root': { 
                    fontSize: '13px',
                    borderRadius: '8px'
                  }
                }} 
                size="small" 
              />

              {selectedNode.type === 'initial' && (
                <>
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Configuration
                  </Typography>
                  <FormControl fullWidth sx={{ mb: 2.5 }} size="small">
                    <InputLabel sx={{ fontSize: '13px' }}>Source</InputLabel>
                    <Select 
                      value={selectedNode.data.source || 'Chatbot'} 
                      onChange={(e) => updateNodeData(selectedNode.id, { source: e.target.value })} 
                      label="Source"
                      sx={{ 
                        fontSize: '13px',
                        borderRadius: '8px'
                      }}
                    >
                      <MenuItem value="Chatbot" sx={{ fontSize: '13px' }}>Chatbot</MenuItem>
                      <MenuItem value="WA Chatbot" sx={{ fontSize: '13px' }}>WA Chatbot</MenuItem>
                    </Select>
                  </FormControl>
                </>
              )}

              {selectedNode.type === 'message' && (
                <>
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Message Content
                  </Typography>
                  <WaTextField
                    label="Message"
                    value={selectedNode.data.message || ''}
                    onChange={(v) => updateNodeData(selectedNode.id, { message: v })}
                    variables={variables}
                    rows={6}
                    placeholder="Hi {{senderName}}, welcome! How can we help?"
                  />
                </>
              )}

              {selectedNode.type === 'question' && (
                <>
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Question
                  </Typography>
                  <TextField 
                    fullWidth 
                    label="Question" 
                    multiline 
                    rows={4} 
                    value={selectedNode.data.question || ''} 
                    onChange={(e) => updateNodeData(selectedNode.id, { question: e.target.value })} 
                    placeholder="What question do you want to ask?"
                    sx={{ 
                      mb: 2.5,
                      '& .MuiInputLabel-root': { fontSize: '13px' },
                      '& .MuiOutlinedInput-root': { 
                        fontSize: '13px',
                        borderRadius: '8px'
                      }
                    }} 
                    size="small" 
                  />
                </>
              )}

              {selectedNode.type === 'action' && (
                <>
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Action
                  </Typography>
                  <TextField 
                    fullWidth 
                    label="Action Type" 
                    value={selectedNode.data.action || ''} 
                    onChange={(e) => updateNodeData(selectedNode.id, { action: e.target.value })} 
                    placeholder="What action to perform?"
                    sx={{ 
                      mb: 2.5,
                      '& .MuiInputLabel-root': { fontSize: '13px' },
                      '& .MuiOutlinedInput-root': { 
                        fontSize: '13px',
                        borderRadius: '8px'
                      }
                    }} 
                    size="small" 
                  />
                </>
              )}

              {selectedNode.type === 'waTemplate' && (
                <>
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    WhatsApp Template
                  </Typography>
                  
                  <FormControl fullWidth size="small" sx={{ mb: 2.5 }}>
                    <InputLabel sx={{ fontSize: '13px' }}>
                      {templatesLoading ? 'Loading templates...' : 'Select Template'}
                    </InputLabel>
                    <Select 
                      value={selectedNode.data.templateId || ''} 
                      onChange={async (e) => {
                        const templateIdValue = e.target.value;
                        if (!templateIdValue) return;
                        
                        const selectedTemplate = availableTemplates.find(t => String(t.M_ID) === String(templateIdValue));
                        if (selectedTemplate) {
                          // ✅ Fetch full template data from Meta
                          try {
                            const response = await client.get(`/api/broadcast/get-meta-template-details/${templateIdValue}`);
                            const fullTemplateData = response.data;
                            
                            updateNodeData(selectedNode.id, { 
                              templateId: String(templateIdValue),
                              templateName: selectedTemplate.M_NAME,
                              // ✅ Store complete template data for backend
                              template: {
                                name: selectedTemplate.M_NAME,
                                language: fullTemplateData.language || 'en',
                                components: fullTemplateData.components || []
                              }
                            });
                          } catch (error) {
                            console.error('Failed to fetch template details:', error);
                            // Fallback: store basic data
                            updateNodeData(selectedNode.id, { 
                              templateId: String(templateIdValue),
                              templateName: selectedTemplate.M_NAME,
                              template: {
                                name: selectedTemplate.M_NAME,
                                language: 'en',
                                components: []
                              }
                            });
                          }
                        }
                      }}
                      label={templatesLoading ? 'Loading templates...' : 'Select Template'}
                      disabled={templatesLoading}
                      sx={{ 
                        fontSize: '13px',
                        borderRadius: '8px',
                        '& .MuiOutlinedInput-notchedOutline': {
                          borderColor: 'divider'
                        }
                      }}
                    >
                      <MenuItem value="" sx={{ fontSize: '13px' }}>
                        <em>Select a template...</em>
                      </MenuItem>
                      {availableTemplates.length === 0 && !templatesLoading ? (
                        <MenuItem value="" disabled sx={{ fontSize: '13px', fontStyle: 'italic', color: 'text.secondary' }}>
                          No templates available
                        </MenuItem>
                      ) : (
                        availableTemplates.map((template) => (
                          <MenuItem key={template.M_ID} value={String(template.M_ID)} sx={{ fontSize: '13px' }}>
                            {template.M_NAME}
                          </MenuItem>
                        ))
                      )}
                    </Select>
                  </FormControl>
                  
                  {selectedNode.data.templateName && (
                    <Box sx={{ 
                      p: 1.5, 
                      bgcolor: 'action.hover', 
                      borderRadius: '8px',
                      mb: 2
                    }}>
                      <Typography variant="caption" sx={{ 
                        fontSize: '11px', 
                        color: 'text.secondary',
                        display: 'block'
                      }}>
                        Selected: <strong>{selectedNode.data.templateName}</strong>
                      </Typography>
                    </Box>
                  )}
                  
                  {/* Show reload button if no templates */}
                  {availableTemplates.length === 0 && !templatesLoading && (
                    <Box sx={{ mb: 2 }}>
                      <Button
                        size="small"
                        startIcon={<ResetIcon />}
                        onClick={loadAvailableTemplates}
                        sx={{ textTransform: 'none', fontSize: '12px' }}
                      >
                        Reload Templates
                      </Button>
                    </Box>
                  )}
                </>
              )}

              {selectedNode.type === 'waForm' && (
                <>
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    WhatsApp Form
                  </Typography>
                  
                  <FormControl fullWidth size="small" sx={{ mb: 2.5 }}>
                    <InputLabel sx={{ fontSize: '13px' }}>
                      {formsLoading ? 'Loading forms...' : 'Select Form'}
                    </InputLabel>
                    <Select 
                      value={selectedNode.data.formId || ''} 
                      onChange={async (e) => {
                        const formIdValue = e.target.value;
                        if (!formIdValue) return;
                        
                        const selectedForm = availableForms.find(f => String(f.id) === String(formIdValue));
                        if (selectedForm) {
                          // ✅ Store waForm object that backend expects
                          updateNodeData(selectedNode.id, { 
                            formId: String(formIdValue),
                            formName: selectedForm.name,
                            // ✅ Backend expects waForm.flow_id
                            waForm: {
                              flow_id: selectedForm.flow_id, // Use the actual Meta flow_id from database
                              name: selectedForm.name
                            }
                          });
                        }
                      }}
                      label={formsLoading ? 'Loading forms...' : 'Select Form'}
                      disabled={formsLoading}
                      sx={{ 
                        fontSize: '13px',
                        borderRadius: '8px',
                        '& .MuiOutlinedInput-notchedOutline': {
                          borderColor: 'divider'
                        }
                      }}
                    >
                      <MenuItem value="" sx={{ fontSize: '13px' }}>
                        <em>Select a form...</em>
                      </MenuItem>
                      {availableForms.length === 0 && !formsLoading ? (
                        <MenuItem value="" disabled sx={{ fontSize: '13px', fontStyle: 'italic', color: 'text.secondary' }}>
                          No forms available
                        </MenuItem>
                      ) : (
                        availableForms.map((form) => (
                          <MenuItem key={form.id} value={String(form.id)} sx={{ fontSize: '13px' }}>
                            {form.name}
                          </MenuItem>
                        ))
                      )}
                    </Select>
                  </FormControl>
                  
                  {selectedNode.data.formName && (
                    <Box sx={{ 
                      p: 1.5, 
                      bgcolor: 'action.hover', 
                      borderRadius: '8px',
                      mb: 2
                    }}>
                      <Typography variant="caption" sx={{ 
                        fontSize: '11px', 
                        color: 'text.secondary',
                        display: 'block'
                      }}>
                        Selected: <strong>{selectedNode.data.formName}</strong>
                      </Typography>
                    </Box>
                  )}
                  
                  
                  {/* Show reload button if no forms */}
                  {availableForms.length === 0 && !formsLoading && (
                    <Box sx={{ mb: 2 }}>
                      <Button
                        size="small"
                        startIcon={<ResetIcon />}
                        onClick={loadAvailableForms}
                        sx={{ textTransform: 'none', fontSize: '12px' }}
                      >
                        Reload Forms
                      </Button>
                    </Box>
                  )}
                  
                  {selectedNode.data.formName && (
                    <Box sx={{ 
                      p: 1.5, 
                      bgcolor: 'action.hover', 
                      borderRadius: '8px',
                      mb: 2
                    }}>
                      <Typography variant="caption" sx={{ 
                        fontSize: '11px', 
                        color: 'text.secondary',
                        display: 'block',
                        mb: 0.5
                      }}>
                        Selected Form:
                      </Typography>
                      <Typography sx={{ 
                        fontSize: '13px', 
                        fontWeight: 600,
                        color: 'text.primary'
                      }}>
                        {selectedNode.data.formName}
                      </Typography>
                    </Box>
                  )}
                </>
              )}

              {selectedNode.type === 'responseSaver' && (
                <>
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Response Saver
                  </Typography>
                  <TextField 
                    fullWidth 
                    label="Variable Name" 
                    value={selectedNode.data.variableName || ''} 
                    onChange={(e) => updateNodeData(selectedNode.id, { variableName: e.target.value })} 
                    placeholder="e.g. userName"
                    sx={{ 
                      mb: 2.5,
                      '& .MuiInputLabel-root': { fontSize: '13px' },
                      '& .MuiOutlinedInput-root': { 
                        fontSize: '13px',
                        borderRadius: '8px',
                        fontFamily: 'monospace'
                      }
                    }} 
                    size="small" 
                  />
                </>
              )}

              {selectedNode.type === 'delay' && (
                <>
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Delay
                  </Typography>
                  <TextField 
                    fullWidth 
                    type="number"
                    label="Seconds" 
                    value={selectedNode.data.seconds || '5'} 
                    onChange={(e) => updateNodeData(selectedNode.id, { seconds: e.target.value })} 
                    placeholder="5"
                    sx={{ 
                      mb: 2.5,
                      '& .MuiInputLabel-root': { fontSize: '13px' },
                      '& .MuiOutlinedInput-root': { 
                        fontSize: '13px',
                        borderRadius: '8px'
                      }
                    }} 
                    size="small" 
                  />
                </>
              )}

              {selectedNode.type === 'resetSession' && (
                <>
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Reset Session
                  </Typography>
                  <Box sx={{ 
                    p: 2, 
                    bgcolor: '#fff3e0', 
                    border: '1px solid #ffe0b2',
                    borderRadius: '8px',
                    mb: 2.5
                  }}>
                    <Typography sx={{ fontSize: '12px', color: '#e65100' }}>
                      This will clear all saved variables for this user.
                    </Typography>
                  </Box>
                </>
              )}

              {selectedNode.type === 'aiTransfer' && (
                <>
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    AI Transfer
                  </Typography>
                  <TextField 
                    fullWidth 
                    label="AI Model" 
                    value={selectedNode.data.aiModel || ''} 
                    onChange={(e) => updateNodeData(selectedNode.id, { aiModel: e.target.value })} 
                    placeholder="e.g. GPT-4"
                    sx={{ 
                      mb: 2,
                      '& .MuiInputLabel-root': { fontSize: '13px' },
                      '& .MuiOutlinedInput-root': { 
                        fontSize: '13px',
                        borderRadius: '8px'
                      }
                    }} 
                    size="small" 
                  />
                  <Box sx={{ 
                    p: 2, 
                    bgcolor: '#fff9c4', 
                    border: '1px solid #fff176',
                    borderRadius: '8px',
                    mb: 2.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1
                  }}>
                    <Chip label="PRO" size="small" sx={{ height: 20, fontSize: '9px', fontWeight: 700, bgcolor: '#ffd700', color: '#000' }} />
                    <Typography sx={{ fontSize: '12px', color: '#f57c00' }}>
                      Premium feature
                    </Typography>
                  </Box>
                </>
              )}

              {selectedNode.type === 'mysqlQuery' && (
                <>
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    MySQL Query
                  </Typography>
                  <TextField 
                    fullWidth 
                    label="SQL Query" 
                    multiline 
                    rows={5}
                    value={selectedNode.data.query || ''} 
                    onChange={(e) => updateNodeData(selectedNode.id, { query: e.target.value })} 
                    placeholder="SELECT * FROM users WHERE..."
                    sx={{ 
                      mb: 2.5,
                      '& .MuiInputLabel-root': { fontSize: '13px' },
                      '& .MuiOutlinedInput-root': { 
                        fontSize: '12px',
                        borderRadius: '8px',
                        fontFamily: 'monospace'
                      }
                    }} 
                    size="small" 
                  />
                  <Box sx={{ 
                    p: 2, 
                    bgcolor: '#ffebee', 
                    border: '1px solid #ffcdd2',
                    borderRadius: '8px',
                    mb: 2.5
                  }}>
                    <Typography sx={{ fontSize: '12px', color: '#c62828' }}>
                      ⚠️ Be careful with write operations (INSERT, UPDATE, DELETE)
                    </Typography>
                  </Box>
                </>
              )}

              {/* Editors for the new node types, repaired editors for existing
                  ones, and the start-node trigger (see extraNodes.tsx). */}
              {(SETTINGS_OWNED_TYPES.has(selectedNode.type || '') || selectedNode.type === 'initial') && (
                <ExtraNodeSettings
                  key={selectedNode.id}
                  node={selectedNode}
                  updateNodeData={updateNodeData}
                  onRemoveHandle={removeHandleEdges}
                />
              )}

              {selectedNode.type !== 'initial' && (
                <>
                  <Divider sx={{ my: 2.5 }} />
                  <Typography variant="caption" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600, mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Actions
                  </Typography>
                  <Button 
                    fullWidth 
                    variant="outlined" 
                    color="error" 
                    size="medium" 
                    onClick={deleteNode} 
                    sx={{ 
                      textTransform: 'none',
                      fontSize: '13px',
                      fontWeight: 600,
                      py: 1,
                      borderRadius: '8px',
                      borderColor: '#ffcdd2',
                      color: '#d32f2f',
                      '&:hover': {
                        borderColor: '#ef5350',
                        bgcolor: '#ffebee'
                      }
                    }}
                  >
                    Delete Node
                  </Button>
                </>
              )}
            </Box>
          </Paper>
        )}
      </Box>

      {/* New Flow Dialog */}
      <Dialog
        open={showNewFlowDialog}
        onClose={() => setShowNewFlowDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 3, pt: 2.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '14px', m: 0 }}>
            Create New Flow
          </Typography>
          <IconButton size="small" onClick={() => setShowNewFlowDialog(false)}>
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
        <DialogContent sx={{ pt: 1.5 }}>
          <TextField
            fullWidth
            label="Flow Name"
            value={newFlowName}
            onChange={(e) => setNewFlowName(e.target.value)}
            sx={{ 
              mb: 2,
              '& .MuiInputLabel-root': { fontSize: '12px' },
              '& .MuiOutlinedInput-root': { fontSize: '12px' }
            }}
            size="small"
          />
          <FormControl fullWidth size="small">
            <InputLabel sx={{ fontSize: '12px' }}>Source</InputLabel>
            <Select
              value={newFlowSource}
              onChange={(e) => setNewFlowSource(e.target.value)}
              label="Source"
              sx={{ fontSize: '12px' }}
            >
              <MenuItem value="wa_chatbot" sx={{ fontSize: '12px' }}>WA Chatbot</MenuItem>
              <MenuItem value="chatbot" sx={{ fontSize: '12px' }}>Chatbot</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 1 }}>
          <Button
            onClick={() => setShowNewFlowDialog(false)}
            sx={{
              textTransform: 'none',
              color: 'text.secondary',
              fontWeight: 500,
              fontSize: '11px',
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleCreateNewFlow}
            sx={{
              textTransform: 'none',
              bgcolor: '#1a1a1a',
              fontWeight: 600,
              fontSize: '11px',
              boxShadow: 'none',
              '&:hover': {
                bgcolor: '#000',
                boxShadow: 'none',
              },
            }}
          >
            Create Flow
          </Button>
        </DialogActions>
      </Dialog>

      {/* Import Template Dialog */}
      <Dialog
        open={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 3, pt: 2.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '14px', m: 0 }}>
            Import Flow Template
          </Typography>
          <IconButton size="small" onClick={() => setShowImportDialog(false)}>
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
        <DialogContent sx={{ pt: 1.5 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2, fontSize: '12px' }}>
            Select a pre-built template to import or upload your own flow JSON file.
          </Typography>
          
          {/* Template Selection - Coming Soon */}
          <Box sx={{ 
            p: 3, 
            border: '1px dashed',
            borderColor: 'divider',
            borderRadius: '8px',
            textAlign: 'center',
            bgcolor: 'action.hover'
          }}>
            <CloudIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
            <Typography sx={{ color: 'text.secondary', fontSize: '12px' }}>
              Template library coming soon
            </Typography>
          </Box>

          {/* Or Upload JSON */}
          <Box sx={{ mt: 2 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', mb: 1, display: 'block', fontSize: '11px' }}>
              Or upload flow JSON:
            </Typography>
            <Button
              variant="outlined"
              component="label"
              fullWidth
              sx={{
                textTransform: 'none',
                fontSize: '11px',
                py: 1,
                borderColor: 'divider',
                color: 'text.secondary'
              }}
            >
              Choose File
              <input 
                type="file" 
                accept=".json" 
                hidden 
                onChange={handleImportJSON}
              />
            </Button>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 1 }}>
          <Button
            onClick={() => setShowImportDialog(false)}
            sx={{
              textTransform: 'none',
              color: 'text.secondary',
              fontWeight: 500,
              fontSize: '11px',
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* ═══ AI Flow Builder Dialog — 3D card design ═══ */}
      <Dialog
        open={showAIDialog}
        onClose={() => !aiGenerating && setShowAIDialog(false)}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: '20px',
              overflow: 'hidden',
              boxShadow: '0 30px 80px -20px rgba(124,58,237,0.45), 0 10px 30px rgba(0,0,0,0.25)',
              background: 'linear-gradient(180deg,#ffffff 0%,#faf8ff 100%)',
            },
          },
        }}
      >
        {/* ── Gradient 3D header ── */}
        <Box sx={{
          position: 'relative',
          px: 3, py: 2.5,
          background: 'linear-gradient(135deg,#7c3aed 0%,#a855f7 45%,#6366f1 100%)',
          overflow: 'hidden',
        }}>
          <Box sx={{ position: 'absolute', top: -40, right: -20, width: 140, height: 140, borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,255,255,0.35),transparent 70%)' }} />
          <Box sx={{ position: 'absolute', bottom: -50, left: 40, width: 120, height: 120, borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,255,255,0.18),transparent 70%)' }} />
          <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{
                width: 46, height: 46, borderRadius: '14px',
                background: 'linear-gradient(145deg,rgba(255,255,255,0.35),rgba(255,255,255,0.1))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.6), 0 6px 16px rgba(0,0,0,0.2)',
                border: '1px solid rgba(255,255,255,0.3)',
              }}>
                <AIIcon sx={{ color: '#fff', fontSize: 26 }} />
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: '17px', color: '#fff', lineHeight: 1.1, letterSpacing: '-0.2px' }}>
                  AI Flow Builder
                </Typography>
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, mt: 0.4, px: 0.9, py: 0.15, borderRadius: '6px', bgcolor: 'rgba(255,255,255,0.22)' }}>
                  <Typography sx={{ fontSize: '9.5px', fontWeight: 700, color: '#fff', letterSpacing: '0.5px' }}>BETA</Typography>
                </Box>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => !aiGenerating && setShowAIDialog(false)}
              sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.15)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' } }}>
              <CloseIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Box>
        </Box>

        <DialogContent sx={{
          p: 3, pt: 2.5,
          // Hide scrollbar but keep scrolling functional
          scrollbarWidth: 'none',          // Firefox
          msOverflowStyle: 'none',         // IE/Edge legacy
          '&::-webkit-scrollbar': { width: 0, height: 0, display: 'none' }, // Chrome/Safari/Edge
        }}>
          <Typography sx={{ color: '#6b7280', mb: 2.5, fontSize: '13px', textAlign: 'center' }}>
            Describe the flow you want and AI will build it for you ✨
          </Typography>

          {/* ── 3D Card: AI Configuration ── */}
          <Box sx={{
            p: 2.25, mb: 2, borderRadius: '16px',
            background: 'linear-gradient(145deg,#ffffff,#f3f0ff)',
            border: '1px solid #ece7fb',
            boxShadow: '0 8px 22px -10px rgba(124,58,237,0.28), inset 0 1px 0 rgba(255,255,255,0.9)',
          }}>
            <Typography sx={{ fontSize: '10.5px', fontWeight: 800, color: '#7c3aed', letterSpacing: '0.8px', textTransform: 'uppercase', mb: 1.5 }}>
              🤖 AI Configuration
            </Typography>

            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5, mb: 1.5 }}>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ fontSize: '12px' }}>AI Provider</InputLabel>
                <Select value={aiProvider} label="AI Provider"
                  onChange={(e) => { setAiProvider(e.target.value); setAiModel(AI_MODELS[e.target.value]?.[0]?.id || ''); }}
                  sx={{ fontSize: '12px', borderRadius: '10px', bgcolor: '#fff' }}>
                  <MenuItem value="openai"     sx={{ fontSize: '12px' }}>OpenAI</MenuItem>
                  <MenuItem value="gemini"     sx={{ fontSize: '12px' }}>Google Gemini</MenuItem>
                  <MenuItem value="deepseek"   sx={{ fontSize: '12px' }}>DeepSeek</MenuItem>
                  <MenuItem value="openrouter" sx={{ fontSize: '12px' }}>🔀 OpenRouter (multi-model)</MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ fontSize: '12px' }}>Model</InputLabel>
                {aiProvider === 'openrouter' ? (
                  <Select value={aiModel} label="Model" onChange={(e) => setAiModel(e.target.value)} sx={{ fontSize: '12px', borderRadius: '10px', bgcolor: '#fff' }}>
                    <MenuItem disabled sx={{ fontSize: '11px', color: '#888', fontStyle: 'italic', py: 0.5 }}>── Free tier ──</MenuItem>
                    {(AI_MODELS['openrouter'] || []).slice(0, 8).map((m: any) => (
                      <MenuItem key={m.id} value={m.id} sx={{ fontSize: '12px' }}>{m.label}</MenuItem>
                    ))}
                    <MenuItem disabled sx={{ fontSize: '11px', color: '#888', fontStyle: 'italic', py: 0.5 }}>── Paid ──</MenuItem>
                    {(AI_MODELS['openrouter'] || []).slice(8).map((m: any) => (
                      <MenuItem key={m.id} value={m.id} sx={{ fontSize: '12px' }}>{m.label}</MenuItem>
                    ))}
                    <MenuItem disabled sx={{ fontSize: '11px', color: '#888', fontStyle: 'italic', py: 0.5 }}>── Custom ──</MenuItem>
                    <MenuItem value="__custom__" sx={{ fontSize: '12px', color: '#7c3aed' }}>✏️ Enter model slug manually…</MenuItem>
                  </Select>
                ) : (
                  <Select value={aiModel} label="Model" onChange={(e) => setAiModel(e.target.value)} sx={{ fontSize: '12px', borderRadius: '10px', bgcolor: '#fff' }}>
                    {(AI_MODELS[aiProvider] || []).map((m: any) => (
                      <MenuItem key={m.id} value={m.id} sx={{ fontSize: '12px' }}>{m.label}</MenuItem>
                    ))}
                  </Select>
                )}
              </FormControl>
            </Box>

            {aiProvider === 'openrouter' && aiModel === '__custom__' && (
              <TextField fullWidth size="small" label="OpenRouter model slug"
                placeholder="e.g. mistralai/mixtral-8x7b-instruct"
                value={aiCustomModel} onChange={(e) => setAiCustomModel(e.target.value)}
                helperText={<span>Find any model at <a href="https://openrouter.ai/models" target="_blank" rel="noreferrer" style={{ color: '#7c3aed' }}>openrouter.ai/models</a></span>}
                sx={{ mb: 1.5, '& .MuiInputBase-root': { fontSize: '12px', borderRadius: '10px', bgcolor: '#fff' } }} />
            )}

            <TextField fullWidth size="small"
              label={aiProvider === 'openai' ? 'OpenAI API Key' : aiProvider === 'gemini' ? 'Gemini API Key' : aiProvider === 'openrouter' ? 'OpenRouter API Key' : 'DeepSeek API Key'}
              type="password"
              placeholder={aiProvider === 'openrouter' ? 'sk-or-v1-...' : 'sk-...'}
              value={aiApiKey} onChange={(e) => setAiApiKey(e.target.value)}
              helperText={aiProvider === 'openrouter'
                ? <span>Get your key at <a href="https://openrouter.ai/settings/keys" target="_blank" rel="noreferrer" style={{ color: '#7c3aed' }}>openrouter.ai/settings/keys</a></span>
                : 'Sent directly to the provider — never stored.'}
              sx={{ '& .MuiInputBase-root': { fontSize: '12px', borderRadius: '10px', bgcolor: '#fff' } }} />
          </Box>

          {/* ── 3D Card: Prompt ── */}
          <Box sx={{
            p: 2.25, mb: 2, borderRadius: '16px',
            background: 'linear-gradient(145deg,#ffffff,#f0f6ff)',
            border: '1px solid #e2ecfb',
            boxShadow: '0 8px 22px -10px rgba(59,130,246,0.22), inset 0 1px 0 rgba(255,255,255,0.9)',
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}>
              <Typography sx={{ fontSize: '10.5px', fontWeight: 800, color: '#2563eb', letterSpacing: '0.8px', textTransform: 'uppercase' }}>
                💬 Describe Your Flow
              </Typography>
              {aiApiKey && aiSettingsLoaded && (
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, px: 0.9, py: 0.25, borderRadius: '6px', bgcolor: '#dcfce7' }}>
                  <Typography sx={{ fontSize: '9.5px', color: '#16a34a', fontWeight: 700 }}>✓ KEY SAVED</Typography>
                </Box>
              )}
            </Box>
            <TextField fullWidth multiline rows={5}
              placeholder="Example: Ask the user for their name and email, save them, then send a personalised confirmation message…"
              value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)}
              sx={{ '& .MuiOutlinedInput-root': { fontSize: '12.5px', borderRadius: '12px', bgcolor: '#fff' } }} />

            <Box sx={{ mt: 1.5, display: 'flex', alignItems: 'center', gap: 0.75, cursor: 'pointer' }}
              onClick={() => setAiRememberKey(!aiRememberKey)}>
              <Box sx={{
                width: 34, height: 18, borderRadius: '10px', flexShrink: 0, position: 'relative',
                background: aiRememberKey ? 'linear-gradient(90deg,#7c3aed,#a855f7)' : '#d1d5db',
                transition: 'all 0.2s', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.2)',
              }}>
                <Box sx={{
                  position: 'absolute', top: 2, left: aiRememberKey ? 18 : 2,
                  width: 14, height: 14, borderRadius: '50%', bgcolor: '#fff',
                  transition: 'all 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                }} />
              </Box>
              <Typography sx={{ fontSize: '11.5px', color: '#4b5563', userSelect: 'none' }}>
                Remember my provider, model &amp; API key
              </Typography>
            </Box>
          </Box>

          <Box sx={{
            p: 1.5, borderRadius: '12px',
            background: 'linear-gradient(145deg,#fffbeb,#fef3c7)',
            border: '1px solid #fcd34d',
            display: 'flex', alignItems: 'center', gap: 1,
            boxShadow: '0 4px 12px -6px rgba(245,158,11,0.3)',
          }}>
            <Typography sx={{ fontSize: '15px' }}>⚠️</Typography>
            <Typography sx={{ fontSize: '11px', color: '#92400e', fontWeight: 500 }}>
              Beta Feature: AI-generated flows may need minor manual adjustments.
            </Typography>
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3, pt: 0, gap: 1 }}>
          <Button onClick={() => setShowAIDialog(false)} disabled={aiGenerating}
            sx={{ textTransform: 'none', color: '#6b7280', fontWeight: 600, fontSize: '12.5px', borderRadius: '10px', px: 2 }}>
            Cancel
          </Button>
          <Button variant="contained"
            disabled={aiGenerating || !aiPrompt.trim() || !aiApiKey.trim() || (aiProvider === 'openrouter' && aiModel === '__custom__' && !aiCustomModel.trim())}
            onClick={handleGenerateAIFlow}
            startIcon={aiGenerating ? <CircularProgress size={15} color="inherit" /> : <AIIcon sx={{ fontSize: 17 }} />}
            sx={{
              textTransform: 'none', fontWeight: 700, fontSize: '13px', borderRadius: '12px', px: 3, py: 1,
              background: 'linear-gradient(135deg,#7c3aed,#a855f7,#6366f1)',
              backgroundSize: '200% 200%',
              boxShadow: '0 8px 24px -6px rgba(124,58,237,0.55), inset 0 1px 0 rgba(255,255,255,0.3)',
              transition: 'all 0.25s',
              '&:hover': { boxShadow: '0 12px 30px -6px rgba(124,58,237,0.7)', transform: 'translateY(-1px)', backgroundPosition: 'right center' },
              '&:disabled': { background: '#e5e7eb', color: '#9ca3af', boxShadow: 'none' },
            }}>
            {aiGenerating ? 'Generating…' : 'Generate Flow'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ========== UX ENHANCEMENT DIALOGS ========== */}

      {/* Quick Start Templates Dialog */}
      <Dialog
        open={showQuickStart}
        onClose={() => setShowQuickStart(false)}
        maxWidth="md"
        fullWidth
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 3, pt: 2.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LightbulbIcon sx={{ color: '#f59e0b', fontSize: 20 }} />
            <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '14px', m: 0 }}>
              Quick Start Templates
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setShowQuickStart(false)}>
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
        <DialogContent sx={{ pt: 2 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3, fontSize: '12px' }}>
            Start with a pre-built template and customize it to your needs
          </Typography>
          
          <Box sx={{ display: 'grid', gap: 2 }}>
            {quickStartTemplates.map((template) => (
              <Card 
                key={template.id}
                sx={{ 
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  '&:hover': {
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    transform: 'translateY(-2px)'
                  }
                }}
                onClick={() => applyQuickStartTemplate(template.id)}
              >
                <CardContent sx={{ pb: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'start', gap: 2 }}>
                    <Box sx={{ 
                      p: 1.5, 
                      bgcolor: '#f0f9ff', 
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {React.cloneElement(template.icon, { sx: { fontSize: 24, color: '#0284c7' } })}
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography sx={{ fontWeight: 600, fontSize: '13px', mb: 0.5 }}>
                        {template.name}
                      </Typography>
                      <Typography sx={{ fontSize: '11px', color: 'text.secondary', mb: 1 }}>
                        {template.description}
                      </Typography>
                      <Chip 
                        label={`${template.nodes} nodes`} 
                        size="small" 
                        sx={{ 
                          height: 20,
                          fontSize: '10px',
                          bgcolor: '#e0f2fe',
                          color: '#0369a1'
                        }} 
                      />
                    </Box>
                  </Box>
                  <Box sx={{ 
                    mt: 2, 
                    pt: 2, 
                    borderTop: '1px solid',
                    borderColor: 'divider',
                    fontSize: '10px',
                    color: 'text.secondary',
                    fontStyle: 'italic'
                  }}>
                    {template.preview}
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 1 }}>
          <Button
            onClick={() => setShowQuickStart(false)}
            sx={{
              textTransform: 'none',
              color: 'text.secondary',
              fontWeight: 500,
              fontSize: '11px',
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Tutorial/Onboarding Dialog */}
      <Dialog
        open={showTutorial}
        onClose={() => {
          setShowTutorial(false);
          localStorage.setItem('flow_tutorial_seen', 'true');
        }}
        maxWidth="md"
        fullWidth
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 3, pt: 2.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '14px', m: 0 }}>
            Welcome to Flow Builder! 🎉
          </Typography>
          <IconButton size="small" onClick={() => {
            setShowTutorial(false);
            localStorage.setItem('flow_tutorial_seen', 'true');
          }}>
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
        <DialogContent sx={{ pt: 3 }}>
          <Stepper activeStep={tutorialStep} sx={{ mb: 3 }}>
            <Step><StepLabel>Basics</StepLabel></Step>
            <Step><StepLabel>Adding Nodes</StepLabel></Step>
            <Step><StepLabel>Connecting Flows</StepLabel></Step>
            <Step><StepLabel>Quick Start</StepLabel></Step>
          </Stepper>

          {tutorialStep === 0 && (
            <Box>
              <Typography sx={{ fontSize: '13px', fontWeight: 600, mb: 2 }}>
                What is a Flow?
              </Typography>
              <Typography sx={{ fontSize: '12px', color: 'text.secondary', mb: 2 }}>
                A flow is an automated conversation with your customers. It responds to messages, asks questions, saves information, and can transfer to human agents.
              </Typography>
              <Box sx={{ 
                p: 2, 
                bgcolor: '#f0f9ff', 
                borderRadius: '8px',
                border: '1px solid #bae6fd'
              }}>
                <Typography sx={{ fontSize: '11px', color: '#0369a1', fontWeight: 500 }}>
                  💡 Tip: Every flow starts with an "Initial Node" - this is where your automation begins!
                </Typography>
              </Box>
            </Box>
          )}

          {tutorialStep === 1 && (
            <Box>
              <Typography sx={{ fontSize: '13px', fontWeight: 600, mb: 2 }}>
                Adding Nodes to Your Flow
              </Typography>
              <Typography sx={{ fontSize: '12px', color: 'text.secondary', mb: 2 }}>
                Click the "Node Menu" button in the toolbar to see all available node types:
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'start' }}>
                  <MessageIcon sx={{ color: '#0284c7', fontSize: 20 }} />
                  <Box>
                    <Typography sx={{ fontSize: '11px', fontWeight: 600 }}>Message Nodes</Typography>
                    <Typography sx={{ fontSize: '10px', color: 'text.secondary' }}>Send messages, templates, or forms</Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'start' }}>
                  <SaveAltIcon sx={{ color: '#0284c7', fontSize: 20 }} />
                  <Box>
                    <Typography sx={{ fontSize: '11px', fontWeight: 600 }}>Input Nodes</Typography>
                    <Typography sx={{ fontSize: '10px', color: 'text.secondary' }}>Collect and save user responses</Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'start' }}>
                  <ConditionIcon sx={{ color: '#0284c7', fontSize: 20 }} />
                  <Box>
                    <Typography sx={{ fontSize: '11px', fontWeight: 600 }}>Logic Nodes</Typography>
                    <Typography sx={{ fontSize: '10px', color: 'text.secondary' }}>Add conditions, delays, and smart routing</Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'start' }}>
                  <HttpIcon sx={{ color: '#0284c7', fontSize: 20 }} />
                  <Box>
                    <Typography sx={{ fontSize: '11px', fontWeight: 600 }}>Request Nodes</Typography>
                    <Typography sx={{ fontSize: '10px', color: 'text.secondary' }}>Connect to external services and databases</Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          )}

          {tutorialStep === 2 && (
            <Box>
              <Typography sx={{ fontSize: '13px', fontWeight: 600, mb: 2 }}>
                Connecting Nodes
              </Typography>
              <Typography sx={{ fontSize: '12px', color: 'text.secondary', mb: 2 }}>
                Connect nodes to create the conversation flow:
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 2 }}>
                <Typography sx={{ fontSize: '11px' }}>
                  <strong>1.</strong> Drag from the <strong>blue dot</strong> at the bottom of one node
                </Typography>
                <Typography sx={{ fontSize: '11px' }}>
                  <strong>2.</strong> Drop on the <strong>blue dot</strong> at the top of another node
                </Typography>
                <Typography sx={{ fontSize: '11px' }}>
                  <strong>3.</strong> The arrow shows the conversation direction
                </Typography>
              </Box>
              <Box sx={{ 
                p: 2, 
                bgcolor: '#fef3c7', 
                borderRadius: '8px',
                border: '1px solid #fcd34d'
              }}>
                <Typography sx={{ fontSize: '11px', color: '#92400e', fontWeight: 500 }}>
                  ⚠️ Each node must be connected to work! Disconnected nodes won't run.
                </Typography>
              </Box>
            </Box>
          )}

          {tutorialStep === 3 && (
            <Box>
              <Typography sx={{ fontSize: '13px', fontWeight: 600, mb: 2 }}>
                Ready to Build!
              </Typography>
              <Typography sx={{ fontSize: '12px', color: 'text.secondary', mb: 2 }}>
                You're all set! Here are some helpful features:
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                  <Chip label="Ctrl+S" size="small" sx={{ fontFamily: 'monospace', fontSize: '10px' }} />
                  <Typography sx={{ fontSize: '11px' }}>Save your flow</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                  <Chip label="Ctrl+N" size="small" sx={{ fontFamily: 'monospace', fontSize: '10px' }} />
                  <Typography sx={{ fontSize: '11px' }}>Open node menu</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                  <Chip label="Delete" size="small" sx={{ fontFamily: 'monospace', fontSize: '10px' }} />
                  <Typography sx={{ fontSize: '11px' }}>Delete selected node</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                  <Chip label="Ctrl+/" size="small" sx={{ fontFamily: 'monospace', fontSize: '10px' }} />
                  <Typography sx={{ fontSize: '11px' }}>Show all shortcuts</Typography>
                </Box>
              </Box>
              <Button
                fullWidth
                variant="contained"
                startIcon={<LightbulbIcon />}
                onClick={() => {
                  setShowTutorial(false);
                  localStorage.setItem('flow_tutorial_seen', 'true');
                  setShowQuickStart(true);
                }}
                sx={{
                  mt: 3,
                  textTransform: 'none',
                  bgcolor: '#f59e0b',
                  fontWeight: 600,
                  fontSize: '12px',
                  py: 1.5,
                  '&:hover': { bgcolor: '#d97706' }
                }}
              >
                Start with a Template
              </Button>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 1, justifyContent: 'space-between' }}>
          <Button
            onClick={() => {
              setShowTutorial(false);
              localStorage.setItem('flow_tutorial_seen', 'true');
            }}
            sx={{
              textTransform: 'none',
              color: 'text.secondary',
              fontWeight: 500,
              fontSize: '11px',
            }}
          >
            Skip Tutorial
          </Button>
          <Box sx={{ display: 'flex', gap: 1 }}>
            {tutorialStep > 0 && (
              <Button
                onClick={() => setTutorialStep(tutorialStep - 1)}
                sx={{
                  textTransform: 'none',
                  color: 'text.secondary',
                  fontWeight: 500,
                  fontSize: '11px',
                }}
              >
                Back
              </Button>
            )}
            <Button
              variant="contained"
              onClick={() => {
                if (tutorialStep < 3) {
                  setTutorialStep(tutorialStep + 1);
                } else {
                  setShowTutorial(false);
                  localStorage.setItem('flow_tutorial_seen', 'true');
                  setShowQuickStart(true);
                }
              }}
              sx={{
                textTransform: 'none',
                bgcolor: '#1a1a1a',
                fontWeight: 600,
                fontSize: '11px',
                boxShadow: 'none',
                '&:hover': { bgcolor: '#000', boxShadow: 'none' },
              }}
            >
              {tutorialStep < 3 ? 'Next' : 'Get Started'}
            </Button>
          </Box>
        </DialogActions>
      </Dialog>

      {/* Keyboard Shortcuts Dialog */}
      <Dialog
        open={showKeyboardShortcuts}
        onClose={() => setShowKeyboardShortcuts(false)}
        maxWidth="sm"
        fullWidth
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 3, pt: 2.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <KeyboardIcon sx={{ fontSize: 20 }} />
            <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '14px', m: 0 }}>
              Keyboard Shortcuts
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setShowKeyboardShortcuts(false)}>
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
        <DialogContent sx={{ pt: 2 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            {[
              ['Save flow', 'Ctrl + S'],
              ['Add a step', 'Ctrl + K'],
              ['Undo / Redo', 'Ctrl + Z / Ctrl + Y'],
              ['Copy / Paste steps', 'Ctrl + C / Ctrl + V'],
              ['Duplicate selected', 'Ctrl + D'],
              ['Delete selected step or connection', 'Delete / Backspace'],
              ['Select several steps', 'Shift + drag'],
              ['Close panel', 'Esc'],
              ['Show shortcuts', 'Ctrl + /'],
            ].map(([label, keys]) => (
              <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography sx={{ fontSize: '12.5px' }}>{label}</Typography>
                <Chip label={keys} size="small" sx={{ fontFamily: 'monospace', fontSize: '10.5px' }} />
              </Box>
            ))}
            <Typography sx={{ fontSize: '11.5px', color: 'text.secondary', mt: 1 }}>
              Tip: drag from a step's output dot into empty space to add the next step already connected.
            </Typography>
          </Box>
        </DialogContent>
      </Dialog>

      {/* Unsaved-changes confirm */}
      <Dialog open={!!confirmState} onClose={() => { confirmState?.resolve(false); setConfirmState(null); }} slotProps={{ paper: { sx: { borderRadius: 3, maxWidth: 400 } } }}>
        <Box sx={{ p: 3 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 16, mb: 1 }}>{confirmState?.title}</Typography>
          <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>{confirmState?.text}</Typography>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2.5 }}>
            <Button onClick={() => { confirmState?.resolve(false); setConfirmState(null); }} sx={{ textTransform: 'none', fontWeight: 600 }}>
              Keep editing
            </Button>
            {currentFlowId && (
              <Button
                variant="outlined"
                onClick={async () => {
                  const ok = await handleSave();
                  confirmState?.resolve(ok);
                  setConfirmState(null);
                }}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Save first
              </Button>
            )}
            <Button
              variant="contained"
              color="error"
              disableElevation
              onClick={() => { confirmState?.resolve(true); setConfirmState(null); }}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              {confirmState?.ok}
            </Button>
          </Box>
        </Box>
      </Dialog>

      {/* Context Help Snackbar */}
      <Snackbar
        open={showHelp}
        autoHideDuration={5000}
        onClose={() => setShowHelp(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setShowHelp(false)} 
          severity="info" 
          sx={{ fontSize: '12px' }}
          icon={<InfoIcon sx={{ fontSize: 18 }} />}
        >
          {helpMessage}
        </Alert>
      </Snackbar>

      {/* ========== END UX ENHANCEMENT DIALOGS ========== */}
    </Box>
    </BuilderActionsContext.Provider>
  );
};

// useReactFlow() (drag-and-drop positions, fit view, quick-add) needs a provider.
const FlowBuilder = () => (
  <ReactFlowProvider>
    <FlowBuilderInner />
  </ReactFlowProvider>
);

export default FlowBuilder;
