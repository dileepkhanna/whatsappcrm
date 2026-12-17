import { useState, useEffect, useCallback } from 'react';
import {
  Box, Dialog, AppBar, Toolbar, Typography, Button, IconButton, TextField,
  Drawer, List, ListItemButton, ListItemIcon, ListItemText, Divider,
  FormControl, InputLabel, Select, MenuItem, CircularProgress, Alert,
  Chip, Paper,
} from '@mui/material';
import type { TransitionProps } from '@mui/material/transitions';
import {
  Close as CloseIcon, Save as SaveIcon, Add as AddIcon, Delete as DeleteIcon,
  WavingHand as GreetingIcon, Campaign as SayIcon, Hearing as AskIcon,
  SmartToy as AiIcon, CallSplit as ConditionIcon, CallEnd as HangupIcon,
  GraphicEq as VoiceIcon, Menu as MenuIcon, ArrowBack as BackIcon,
  Edit as EditIcon,
} from '@mui/icons-material';
import { Slide } from '@mui/material';
import { forwardRef } from 'react';
import { v4 as uuid } from 'uuid';
import ReactFlow, {
  Background, Controls, MiniMap, addEdge, useNodesState, useEdgesState,
  MarkerType, Handle, Position,
} from 'reactflow';
import type { Connection, Edge, Node } from 'reactflow';
import 'reactflow/dist/style.css';
import toast from 'react-hot-toast';
import { callFlowAPI } from '../../api/callFlow.service';
import type { VoiceSettings, VoiceProvider } from '../../api/callFlow.service';
import { client } from '../../api/client';

const Transition = forwardRef(function Transition(
  props: TransitionProps & { children: React.ReactElement },
  ref: React.Ref<unknown>,
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

// ── Node type metadata ────────────────────────────────────────────────────────
type CallNodeType = 'start' | 'say' | 'askListen' | 'aiResponse' | 'condition' | 'hangup';

const NODE_META: Record<CallNodeType, { label: string; hint: string; icon: any; color: string; bg: string }> = {
  start:      { label: 'Start / Greeting', hint: 'First message the caller hears when the call connects',   icon: <GreetingIcon />, color: '#10b981', bg: '#ecfdf5' },
  say:        { label: 'Say Message',      hint: 'Speak a fixed line to the caller (no response needed)',    icon: <SayIcon />,      color: '#3b82f6', bg: '#eff6ff' },
  askListen:  { label: 'Ask & Listen',     hint: 'Ask a question, listen for the reply, and converse with AI', icon: <AskIcon />,   color: '#f59e0b', bg: '#fffbeb' },
  aiResponse: { label: 'AI Response',      hint: 'AI generates a reply based on the conversation so far',    icon: <AiIcon />,      color: '#a855f7', bg: '#faf5ff' },
  condition:  { label: 'Condition / Branch', hint: 'Branch the flow based on what the caller said',          icon: <ConditionIcon />,color: '#9c27b0', bg: '#fdf4ff' },
  hangup:     { label: 'End Call',         hint: 'Speak a closing message and hang up the call',             icon: <HangupIcon />,   color: '#ef4444', bg: '#fef2f2' },
};

// ── Node rendering ────────────────────────────────────────────────────────────
const NodeShell = ({ meta, children, showTarget = true, showSource = true, sourceHandles, selected: sel }: any) => (
  <Box sx={{
    bgcolor: 'background.paper',
    border: `2px solid ${sel ? meta.color : 'rgba(0,0,0,0.08)'}`,
    borderRadius: '12px', minWidth: 200, maxWidth: 200,
    boxShadow: sel ? `0 0 0 3px ${meta.color}33` : '0 4px 14px rgba(0,0,0,0.08)',
    position: 'relative', overflow: 'visible',
    transition: 'box-shadow 0.15s, border-color 0.15s',
  }}>
    <Box sx={{ height: 4, bgcolor: meta.color, borderRadius: '10px 10px 0 0' }} />
    {showTarget && <Handle type="target" position={Position.Left} style={{ background: meta.color, width: 11, height: 11, border: '2px solid white' }} />}
    {showSource && !sourceHandles && <Handle type="source" position={Position.Right} style={{ background: meta.color, width: 11, height: 11, border: '2px solid white' }} />}
    {sourceHandles && sourceHandles.map((h: any) => (
      <Handle key={h.id} id={h.id} type="source" position={Position.Right}
        style={{ background: meta.color, width: 11, height: 11, border: '2px solid white', top: h.top }} />
    ))}
    <Box sx={{ px: 1.25, pt: 1, pb: 0.5, display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Box sx={{ width: 24, height: 24, borderRadius: '6px', bgcolor: meta.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: meta.color, flexShrink: 0, '& svg': { fontSize: 15 } }}>
        {meta.icon}
      </Box>
      <Typography sx={{ fontWeight: 700, fontSize: '12px', color: meta.color }} noWrap>{meta.label}</Typography>
    </Box>
    <Box sx={{ px: 1.25, pb: 1.25 }}>{children}</Box>
  </Box>
);

const previewBox = (text: string, placeholder: string) => (
  <Box sx={{ bgcolor: 'action.hover', borderRadius: '8px', p: '6px 8px', minHeight: 30, fontSize: '11px', color: 'text.primary', whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.4 }}>
    {text || <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>{placeholder}</span>}
  </Box>
);

const StartNode     = ({ data, selected }: any) => <NodeShell meta={NODE_META.start} showTarget={false} selected={selected}>{previewBox(data?.msgContent?.text || data?.text || '', 'Greeting message…')}</NodeShell>;
const SayNode       = ({ data, selected }: any) => <NodeShell meta={NODE_META.say} selected={selected}>{previewBox(data?.msgContent?.text || data?.text || '', 'Message to speak…')}</NodeShell>;
const AskListenNode = ({ data, selected }: any) => <NodeShell meta={NODE_META.askListen} selected={selected}>{previewBox(data?.msgContent?.text || data?.text || '', 'Question to ask…')}</NodeShell>;
const AiResponseNode = ({ selected }: any) => (
  <NodeShell meta={NODE_META.aiResponse} selected={selected}>
    <Typography sx={{ fontSize: 11, color: 'text.secondary', fontStyle: 'italic' }}>AI generates a reply…</Typography>
  </NodeShell>
);
const ConditionNode = ({ data, selected }: any) => (
  <NodeShell meta={NODE_META.condition} showSource={false} selected={selected}
    sourceHandles={[{ id: 'a', top: '42%' }, { id: 'b', top: '72%' }]}>
    <Box sx={{ fontSize: 11, color: 'text.secondary' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.25 }}>
        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#10b981' }} />
        <span>Contains "{data?.msgContent?.keyword || data?.keyword || '…'}"</span>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#ef4444' }} />
        <span>Otherwise</span>
      </Box>
    </Box>
  </NodeShell>
);
const HangupNode = ({ data, selected }: any) => <NodeShell meta={NODE_META.hangup} showSource={false} selected={selected}>{previewBox(data?.msgContent?.text || data?.text || '', 'Goodbye message…')}</NodeShell>;

const nodeTypes = {
  start: StartNode, say: SayNode, askListen: AskListenNode,
  aiResponse: AiResponseNode, condition: ConditionNode, hangup: HangupNode,
};
const defaultEdgeOptions = {
  type: 'smoothstep', animated: false,
  style: { stroke: '#94a3b8', strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: '#94a3b8' },
};

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initial?: { flow_id: string; name: string; data: any } | null;
}

// Right panel tabs
type RightTab = 'voice' | 'node';

const CallFlowBuilder = ({ open, onClose, onSaved, initial }: Props) => {
  const [name, setName] = useState('');
  const [voice, setVoice] = useState<VoiceSettings>({ provider: 'elevenlabs', apiKey: '', voiceId: '', voiceName: '' });
  const [voices, setVoices] = useState<any[]>([]);
  const [loadingVoices, setLoadingVoices] = useState(false);
  const [savedKeys, setSavedKeys] = useState<any>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selected, setSelected] = useState<Node | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rightTab, setRightTab] = useState<RightTab>('voice');

  // Load initial flow or seed starter graph.
  useEffect(() => {
    if (!open) return;
    if (initial) {
      setName(initial.name || '');
      setVoice(initial.data?.voice?.provider ? initial.data.voice : { provider: 'elevenlabs', apiKey: '', voiceId: '', voiceName: '', ...(initial.data?.voice || {}) });
      if (Array.isArray(initial.data?.nodes) && initial.data.nodes.length) {
        setNodes(initial.data.nodes);
        setEdges(initial.data.edges || []);
      } else {
        seedFromSteps(initial.data);
      }
    } else {
      setName('');
      setVoice({ provider: 'elevenlabs', apiKey: '', voiceId: '', voiceName: '' });
      const s = mkNode('start',      { x: 80,  y: 160 }, 'Hello! Thanks for calling. How can I help you today?');
      const a = mkNode('askListen',  { x: 360, y: 160 }, 'Please tell me what you need.');
      const h = mkNode('hangup',     { x: 640, y: 160 }, 'Thank you for calling. Goodbye!');
      setNodes([s, a, h]);
      setEdges([
        { id: `e-${s.id}-${a.id}`, source: s.id, target: a.id, ...defaultEdgeOptions },
        { id: `e-${a.id}-${h.id}`, source: a.id, target: h.id, ...defaultEdgeOptions },
      ]);
    }
    setSelected(null);
    setVoices([]);
    setRightTab('voice');
  }, [open, initial]);

  // Fetch saved global keys.
  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const res = await client.get('/api/wa_call/lead/settings');
        const s = res.data?.data || {};
        setSavedKeys(s);
        setVoice((v) => ({
          ...v,
          provider: v.provider || s.voice_provider || 'elevenlabs',
          language: (v as any).language || s.default_language || 'en',
          voiceId: v.voiceId || s.default_voice_id || '',
        } as any));
      } catch { setSavedKeys({}); }
    })();
  }, [open]);

  const seedFromSteps = (data: any) => {
    const steps = Array.isArray(data?.steps) ? data.steps : [];
    if (!steps.length) { setNodes([]); setEdges([]); return; }
    const typeMap: Record<string, CallNodeType> = { greeting: 'start', message: 'say', gather: 'askListen', hangup: 'hangup' };
    const ns: Node[] = steps.map((s: any, i: number) => mkNode(typeMap[s.type] || 'say', { x: 80 + i * 280, y: 160 }, s.text || '', s.gatherHint));
    const es: Edge[] = [];
    for (let i = 0; i < ns.length - 1; i++) es.push({ id: `e-${ns[i].id}-${ns[i + 1].id}`, source: ns[i].id, target: ns[i + 1].id, ...defaultEdgeOptions });
    setNodes(ns); setEdges(es);
  };

  function mkNode(type: CallNodeType, position: { x: number; y: number }, text = '', gatherHint = ''): Node {
    return {
      id: `${type}-${uuid().slice(0, 8)}`,
      type,
      position,
      data: { label: NODE_META[type].label, stepType: type, msgContent: { callStep: type, text, gatherHint, keyword: '' } },
    };
  }

  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge({ ...params, ...defaultEdgeOptions, id: `e-${params.source}-${params.target}-${params.sourceHandle || 'n'}` } as Edge, eds));
  }, [setEdges]);

  const onNodeClick = useCallback((_e: React.MouseEvent, node: Node) => {
    setSelected(node);
    setRightTab('node'); // Auto-switch panel to node editor
  }, []);

  // Click on empty canvas → deselect and return to voice tab
  const onPaneClick = useCallback(() => {
    setSelected(null);
    setRightTab('voice');
  }, []);

  const addNode = (type: CallNodeType) => {
    const n = mkNode(type, { x: 120 + nodes.length * 50, y: 80 + (nodes.length % 3) * 120 });
    setNodes((nds) => [...nds, n]);
    setSelected(n);
    setRightTab('node');
    setPaletteOpen(false);
  };

  const updateSelected = (patch: any) => {
    if (!selected) return;
    setNodes((nds) => nds.map((n) => n.id === selected.id
      ? { ...n, data: { ...n.data, msgContent: { ...n.data.msgContent, ...patch } } }
      : n));
    setSelected((s) => s ? { ...s, data: { ...s.data, msgContent: { ...s.data.msgContent, ...patch } } } : s);
  };

  const deleteSelected = () => {
    if (!selected) return;
    setNodes((nds) => nds.filter((n) => n.id !== selected.id));
    setEdges((eds) => eds.filter((e) => e.source !== selected.id && e.target !== selected.id));
    setSelected(null);
    setRightTab('voice');
  };

  const loadVoices = async () => {
    const provider = (voice.provider || 'elevenlabs') as VoiceProvider;
    setLoadingVoices(true);
    try {
      const savedKey = provider === 'elevenlabs' ? (savedKeys?.eleven_api_key || '') : (savedKeys?.gemini_api_key || '');
      const keyForVoices = (savedKey || (voice as any).elevenApiKey || voice.apiKey || '') as string;
      const res = await callFlowAPI.fetchVoices(keyForVoices.trim(), provider);
      const list = res.data?.voices || res.data?.data?.voices || res.data?.data || [];
      if (Array.isArray(list) && list.length) { setVoices(list); toast.success(`Loaded ${list.length} voices`); }
      else toast.error(res.data?.msg || 'No voices returned.');
    } catch { toast.error('Failed to fetch voices'); }
    finally { setLoadingVoices(false); }
  };

  const handleSave = async () => {
    if (!name.trim()) { toast.error('Enter a flow name'); return; }
    if (nodes.length < 1) { toast.error('Add at least one node'); return; }
    const flow_id = initial?.flow_id || uuid();
    setSaving(true);
    try {
      const res = await callFlowAPI.insertFlow({ name: name.trim(), flow_id, data: { nodes, edges, voice } });
      if (res.data?.success) { toast.success(initial ? 'Flow updated' : 'Flow created'); onSaved(); onClose(); }
      else toast.error(res.data?.msg || 'Failed to save');
    } catch { toast.error('Something went wrong'); }
    finally { setSaving(false); }
  };

  const provider = voice.provider || 'elevenlabs';
  const selMeta = selected ? NODE_META[(selected.type as CallNodeType)] : null;
  const hasKeys = !!(savedKeys?.eleven_api_key || savedKeys?.gemini_api_key || savedKeys?.openrouter_api_key);

  // ── VOICE panel (right side when no node selected) ─────────────────────────
  const VoicePanel = () => (
    <Box sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <VoiceIcon fontSize="small" color="action" />
        <Typography variant="subtitle1" fontWeight={700}>Voice Settings</Typography>
      </Box>

      {savedKeys !== null && (
        <Alert severity={hasKeys ? 'success' : 'warning'} sx={{ mb: 2, borderRadius: 2 }}>
          {hasKeys
            ? 'Using your saved API keys.'
            : <>No API keys saved. Go to <strong>Lead Auto-Call → AI Calling API Keys</strong> to save them once.</>}
        </Alert>
      )}

      <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
        <InputLabel>Language</InputLabel>
        <Select value={(voice as any).language || 'en'} label="Language"
          onChange={(e) => setVoice((v) => ({ ...v, language: e.target.value } as any))}>
          <MenuItem value="en">English</MenuItem>
          <MenuItem value="te">Telugu (తెలుగు)</MenuItem>
          <MenuItem value="hi">Hindi (हिन्दी)</MenuItem>
        </Select>
      </FormControl>

      <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
        <InputLabel>Voice Provider</InputLabel>
        <Select value={provider} label="Voice Provider"
          onChange={(e) => { setVoice((v) => ({ ...v, provider: e.target.value as any, voiceId: '', voiceName: '' })); setVoices([]); }}>
          <MenuItem value="elevenlabs">ElevenLabs (Premium)</MenuItem>
          <MenuItem value="gemini">Google Gemini (Free)</MenuItem>
        </Select>
      </FormControl>

      <Button fullWidth variant="outlined" onClick={loadVoices} disabled={loadingVoices} sx={{ mb: 1.5, textTransform: 'none' }}>
        {loadingVoices ? <CircularProgress size={16} sx={{ mr: 1 }} /> : null}
        {loadingVoices ? 'Loading voices…' : 'Load Voices'}
      </Button>

      {voices.length > 0 && (
        <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
          <InputLabel>Select Voice</InputLabel>
          <Select value={voice.voiceId || ''} label="Select Voice"
            onChange={(e) => {
              const v = voices.find((x: any) => (x.voice_id || x.id) === e.target.value);
              setVoice((prev) => ({ ...prev, voiceId: e.target.value as string, voiceName: v?.name || '' }));
            }}>
            {voices.map((v: any) => <MenuItem key={v.voice_id || v.id} value={v.voice_id || v.id}>{v.name}</MenuItem>)}
          </Select>
        </FormControl>
      )}

      <Divider sx={{ my: 2 }} />

      <Typography variant="caption" color="text.secondary">
        <strong>How to build:</strong> Click <strong>+ Add Node</strong> in the toolbar to add steps. Click any node on the canvas to edit its text. Drag from the colored dot on a node's edge to connect nodes.
      </Typography>
    </Box>
  );

  // ── NODE editor panel (right side when a node is selected) ──────────────────
  const NodePanel = () => {
    if (!selected || !selMeta) return null;
    return (
      <Box sx={{ p: 2 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <IconButton size="small" onClick={() => { setSelected(null); setRightTab('voice'); }}>
            <BackIcon fontSize="small" />
          </IconButton>
          <Box sx={{ width: 28, height: 28, borderRadius: '8px', bgcolor: selMeta.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: selMeta.color, '& svg': { fontSize: 18 } }}>
            {selMeta.icon}
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle1" fontWeight={700}>{selMeta.label}</Typography>
            <Typography variant="caption" color="text.secondary">{selMeta.hint}</Typography>
          </Box>
          <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={deleteSelected}
            sx={{ textTransform: 'none', fontWeight: 600 }}>
            Delete
          </Button>
        </Box>

        <Divider sx={{ mb: 2 }} />

        {/* Fields by node type */}
        {(selected.type === 'start' || selected.type === 'say' || selected.type === 'hangup') && (
          <TextField fullWidth multiline minRows={3} maxRows={8} size="small" sx={{ mb: 1.5 }}
            label={selected.type === 'hangup' ? 'Goodbye message' : selected.type === 'start' ? 'Opening greeting' : 'Message to speak'}
            placeholder={selected.type === 'hangup' ? 'Thank you for calling. Goodbye!' : selected.type === 'start' ? 'Hello! Thanks for calling…' : 'Type what the AI should say…'}
            value={selected.data?.msgContent?.text || ''}
            onChange={(e) => updateSelected({ text: e.target.value })}
            helperText="The AI will speak this text verbatim using your selected voice."
          />
        )}

        {selected.type === 'askListen' && (
          <>
            <TextField fullWidth multiline minRows={3} size="small" sx={{ mb: 1.5 }}
              label="Question to ask the caller"
              placeholder="e.g. What is your name? / আপনার নাম কী?"
              value={selected.data?.msgContent?.text || ''}
              onChange={(e) => updateSelected({ text: e.target.value })}
              helperText="The AI speaks this, then listens for a reply."
            />
            <TextField fullWidth size="small" sx={{ mb: 1.5 }}
              label="What to collect (hint)"
              placeholder="e.g. customer_name, loan_amount, city"
              value={selected.data?.msgContent?.gatherHint || ''}
              onChange={(e) => updateSelected({ gatherHint: e.target.value })}
              helperText="Describe what you're capturing so the AI understands the context."
            />
          </>
        )}

        {selected.type === 'aiResponse' && (
          <Alert severity="info" sx={{ borderRadius: 2 }}>
            The AI automatically generates a reply based on the full conversation so far — no text needed here. It uses your saved OpenRouter/Gemini key as the brain.
          </Alert>
        )}

        {selected.type === 'condition' && (
          <>
            <TextField fullWidth size="small" sx={{ mb: 1.5 }}
              label="Keyword to match"
              placeholder="e.g. loan, price, cancel"
              value={selected.data?.msgContent?.keyword || ''}
              onChange={(e) => updateSelected({ keyword: e.target.value })}
              helperText='If the caller says this word → top branch (✅). Otherwise → bottom branch (🔴).'
            />
            <Alert severity="info" sx={{ borderRadius: 2 }}>
              <strong>Top handle:</strong> caller said the keyword<br />
              <strong>Bottom handle:</strong> anything else<br />
              Drag edges from each dot to the next node.
            </Alert>
          </>
        )}

        {/* Node type chip */}
        <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Chip size="small" label={`Node: ${selected.type}`} sx={{ bgcolor: selMeta.bg, color: selMeta.color, fontWeight: 600 }} />
          <Chip size="small" label={`ID: ${selected.id.slice(-8)}`} variant="outlined" />
        </Box>
      </Box>
    );
  };

  return (
    <Dialog fullScreen open={open} onClose={onClose} TransitionComponent={Transition}>
      {/* Top bar */}
      <AppBar sx={{ position: 'relative', bgcolor: '#ec4899' }} elevation={0}>
        <Toolbar sx={{ gap: 1 }}>
          <IconButton edge="start" color="inherit" onClick={onClose}><CloseIcon /></IconButton>
          <TextField
            value={name} onChange={(e) => setName(e.target.value)}
            placeholder="Flow name" variant="standard"
            sx={{ input: { color: '#fff', fontWeight: 600, fontSize: 16 }, '& .MuiInput-underline:before': { borderColor: 'rgba(255,255,255,0.4)' }, '& .MuiInput-underline:after': { borderColor: '#fff' }, minWidth: 240 }}
          />
          <Box sx={{ flex: 1 }} />
          {/* Node count badge */}
          <Chip label={`${nodes.length} node${nodes.length !== 1 ? 's' : ''}`} size="small"
            sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', fontWeight: 600 }} />
          <Button color="inherit" startIcon={<AddIcon />} onClick={() => setPaletteOpen(true)}
            sx={{ fontWeight: 700, bgcolor: 'rgba(255,255,255,0.15)', borderRadius: 2, '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' } }}>
            Add Node
          </Button>
          <Button variant="contained" startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
            onClick={handleSave} disabled={saving}
            sx={{ bgcolor: '#fff', color: '#ec4899', fontWeight: 700, '&:hover': { bgcolor: '#fce7f3' }, '&:disabled': { bgcolor: 'rgba(255,255,255,0.5)' } }}>
            Save
          </Button>
        </Toolbar>
      </AppBar>

      <Box sx={{ display: 'flex', height: 'calc(100vh - 64px)' }}>
        {/* Canvas */}
        <Box sx={{ flex: 1, position: 'relative', bgcolor: '#f8fafc' }}>
          <ReactFlow
            nodes={nodes} edges={edges}
            onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
            onConnect={onConnect} onNodeClick={onNodeClick} onPaneClick={onPaneClick}
            nodeTypes={nodeTypes} defaultEdgeOptions={defaultEdgeOptions}
            fitView fitViewOptions={{ padding: 0.3 }}
          >
            <Background gap={20} size={1} color="#e2e8f0" />
            <Controls />
            <MiniMap
              nodeColor={(n) => NODE_META[(n.type as CallNodeType)]?.color || '#999'}
              style={{ backgroundColor: '#f1f5f9', border: '1px solid #e2e8f0' }}
            />
          </ReactFlow>

          {/* Floating hint when canvas is empty */}
          {nodes.length === 0 && (
            <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center', pointerEvents: 'none' }}>
              <Typography variant="h6" color="text.disabled" gutterBottom>No nodes yet</Typography>
              <Typography variant="body2" color="text.disabled">Click <strong>Add Node</strong> in the toolbar to start building your call flow</Typography>
            </Box>
          )}
        </Box>

        {/* Right panel — Voice settings or Node editor */}
        <Paper elevation={0} sx={{ width: 340, borderLeft: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {/* Tab strip */}
          <Box sx={{ display: 'flex', borderBottom: '1px solid', borderColor: 'divider' }}>
            <Box onClick={() => { setRightTab('voice'); setSelected(null); }}
              sx={{ flex: 1, py: 1.25, textAlign: 'center', cursor: 'pointer', fontWeight: 700, fontSize: 13,
                color: rightTab === 'voice' ? '#ec4899' : 'text.secondary',
                borderBottom: rightTab === 'voice' ? '2px solid #ec4899' : '2px solid transparent',
                transition: 'color 0.15s', '&:hover': { color: '#ec4899' } }}>
              <VoiceIcon sx={{ fontSize: 15, mr: 0.5, verticalAlign: 'middle' }} />Voice
            </Box>
            <Box onClick={() => { if (selected) setRightTab('node'); }}
              sx={{ flex: 1, py: 1.25, textAlign: 'center', cursor: selected ? 'pointer' : 'default', fontWeight: 700, fontSize: 13,
                color: rightTab === 'node' && selected ? '#ec4899' : selected ? 'text.secondary' : 'text.disabled',
                borderBottom: rightTab === 'node' && selected ? '2px solid #ec4899' : '2px solid transparent',
                transition: 'color 0.15s', '&:hover': selected ? { color: '#ec4899' } : {} }}>
              <EditIcon sx={{ fontSize: 15, mr: 0.5, verticalAlign: 'middle' }} />
              {selected ? selMeta?.label || 'Edit Node' : 'Edit Node'}
            </Box>
          </Box>

          {rightTab === 'voice' ? <VoicePanel /> : <NodePanel />}
        </Paper>
      </Box>

      {/* Node palette drawer — z-index above Dialog */}
      <Drawer anchor="bottom" open={paletteOpen} onClose={() => setPaletteOpen(false)}
        sx={{ zIndex: (theme) => theme.zIndex.modal + 2 }}
        PaperProps={{ sx: { zIndex: (theme) => theme.zIndex.modal + 2, borderRadius: '16px 16px 0 0', maxHeight: '60vh' } }}>
        <Box sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
            <Typography variant="h6" fontWeight={700}>Add a node</Typography>
            <IconButton size="small" onClick={() => setPaletteOpen(false)}><CloseIcon /></IconButton>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 1.5 }}>
            {(Object.keys(NODE_META) as CallNodeType[]).map((t) => (
              <Box key={t}
                onClick={() => addNode(t)}
                sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, p: 1.5, borderRadius: 2,
                  border: '1.5px solid', borderColor: 'divider', cursor: 'pointer',
                  transition: 'border-color 0.15s, background 0.15s',
                  '&:hover': { borderColor: NODE_META[t].color, bgcolor: NODE_META[t].bg } }}>
                <Box sx={{ width: 36, height: 36, borderRadius: '10px', bgcolor: NODE_META[t].bg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: NODE_META[t].color, flexShrink: 0, '& svg': { fontSize: 20 } }}>
                  {NODE_META[t].icon}
                </Box>
                <Box>
                  <Typography fontWeight={700} fontSize={14}>{NODE_META[t].label}</Typography>
                  <Typography variant="caption" color="text.secondary">{NODE_META[t].hint}</Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Drawer>
    </Dialog>
  );
};

export default CallFlowBuilder;
