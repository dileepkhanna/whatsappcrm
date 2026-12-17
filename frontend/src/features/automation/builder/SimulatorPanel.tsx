import { useEffect, useRef, useState } from 'react';
import { Box, Button, Chip, Collapse, IconButton, InputBase, Tooltip, Typography } from '@mui/material';
import {
  Close as CloseIcon,
  Send as SendIcon,
  RestartAlt as RestartIcon,
  DataObject as VarsIcon,
  WarningAmber as WarnIcon,
  FormatListBulleted as ListIcon,
  PlayArrow as PlayIcon,
} from '@mui/icons-material';
import type { Edge, Node } from 'reactflow';
import { initialSimState, simSend } from './simulator';
import type { SimMsg, SimState } from './simulator';
import { WaMessagePreview, WaWallpaper } from './whatsappUi';

export const SimulatorPanel = ({
  nodes,
  edges,
  labelOf,
  onClose,
  onStateChange,
  onFocusNode,
}: {
  nodes: Node[];
  edges: Edge[];
  labelOf: (n: Node) => string;
  onClose: () => void;
  onStateChange: (s: SimState | null) => void;
  onFocusNode: (id: string) => void;
}) => {
  const [state, setState] = useState<SimState>(initialSimState);
  const [msgs, setMsgs] = useState<SimMsg[]>([]);
  const [text, setText] = useState('');
  const [showVars, setShowVars] = useState(false);
  const [openList, setOpenList] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onStateChange(state);
  }, [state, onStateChange]);
  useEffect(() => () => onStateChange(null), [onStateChange]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [msgs]);

  const send = (value: string) => {
    const t = value.trim();
    if (!t) return;
    const res = simSend(nodes, edges, state, t, labelOf);
    setMsgs((m) => [...m, { id: `u${Date.now()}`, from: 'user', kind: 'text', text: t }, ...res.msgs]);
    setState(res.state);
    setText('');
    setOpenList(null);
  };

  const restart = () => {
    setState(initialSimState());
    setMsgs([]);
    setText('');
  };

  // Only the most recent interactive message is tappable.
  const lastInteractive = [...msgs].reverse().find((m) => m.kind === 'buttons' || m.kind === 'list');
  const canTap = (m: SimMsg) => state.status === 'waiting' && m.id === lastInteractive?.id;

  const statusChip = {
    idle: { label: msgs.length ? 'Ready' : 'Not started', color: '#64748b' },
    waiting: { label: 'Waiting for reply', color: '#0284c7' },
    ended: { label: 'Ended', color: '#16a34a' },
    stopped: { label: 'Stopped', color: '#dc2626' },
  }[state.status];

  const vars = Object.entries(state.variables);

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ bgcolor: '#008069', color: '#fff', px: 1.5, py: 1.1, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ width: 34, height: 34, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <PlayIcon sx={{ fontSize: 20 }} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 14 }}>Test flow</Typography>
          <Typography sx={{ fontSize: 11, opacity: 0.85 }} noWrap>
            Runs the canvas as it is now · nothing is sent
          </Typography>
        </Box>
        <Tooltip title="Variables">
          <IconButton size="small" onClick={() => setShowVars((s) => !s)} sx={{ color: '#fff' }}>
            <VarsIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Restart">
          <IconButton size="small" onClick={restart} sx={{ color: '#fff' }}>
            <RestartIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </Tooltip>
        <IconButton size="small" onClick={onClose} sx={{ color: '#fff' }}>
          <CloseIcon sx={{ fontSize: 19 }} />
        </IconButton>
      </Box>

      <Box sx={{ px: 1.5, py: 0.75, display: 'flex', alignItems: 'center', gap: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Chip size="small" label={statusChip.label} sx={{ height: 20, fontSize: 10.5, fontWeight: 700, bgcolor: `${statusChip.color}18`, color: statusChip.color }} />
        <Typography sx={{ fontSize: 11, color: 'text.secondary' }} noWrap>
          {state.currentNodeId ? `At: ${labelOf(nodes.find((n) => n.id === state.currentNodeId) || ({} as Node)) || '—'}` : 'Send a message to start'}
        </Typography>
      </Box>

      <Collapse in={showVars}>
        <Box sx={{ px: 1.5, py: 1, borderBottom: '1px solid', borderColor: 'divider', maxHeight: 160, overflowY: 'auto' }}>
          {vars.map(([k, v]) => (
            <Box key={k} sx={{ display: 'flex', gap: 1, fontSize: 11.5, fontFamily: 'monospace', py: 0.15 }}>
              <Box sx={{ color: '#0369a1', minWidth: 110 }}>{`{{${k}}}`}</Box>
              <Box sx={{ color: 'text.primary', wordBreak: 'break-all' }}>{v || '—'}</Box>
            </Box>
          ))}
        </Box>
      </Collapse>

      {/* Conversation */}
      <WaWallpaper sx={{ flex: 1, overflowY: 'auto', px: 1.25, py: 1.5, display: 'flex', flexDirection: 'column', gap: 0.9 }}>
        {msgs.length === 0 && (
          <Box sx={{ textAlign: 'center', mt: 4, px: 2 }}>
            <Typography sx={{ fontSize: 12.5, color: '#54656f', mb: 1.5 }}>
              Type what a customer would send (for example “Hi”) to start the flow.
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.75, justifyContent: 'center', flexWrap: 'wrap' }}>
              {['Hi', 'Hello', 'Menu'].map((s) => (
                <Chip key={s} label={s} size="small" onClick={() => send(s)} sx={{ bgcolor: '#fff', cursor: 'pointer' }} />
              ))}
            </Box>
          </Box>
        )}

        {msgs.map((m) => {
          if (m.from === 'user') {
            return (
              <Box key={m.id} sx={{ alignSelf: 'flex-end', maxWidth: '85%', bgcolor: '#d9fdd3', color: '#111b21', borderRadius: '10px 0 10px 10px', px: 1.1, py: 0.6, fontSize: 13, boxShadow: '0 1px 0.5px rgba(11,20,26,.13)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {m.text}
              </Box>
            );
          }
          if (m.from === 'system') {
            const warn = m.kind === 'warn';
            return (
              <Box
                key={m.id}
                onClick={() => m.nodeId && onFocusNode(m.nodeId)}
                sx={{
                  alignSelf: 'center',
                  maxWidth: '92%',
                  textAlign: 'center',
                  fontSize: 11,
                  px: 1,
                  py: 0.4,
                  borderRadius: '7px',
                  bgcolor: warn ? '#fef2f2' : 'rgba(255,255,255,0.85)',
                  color: warn ? '#b91c1c' : '#54656f',
                  border: warn ? '1px solid #fecaca' : 'none',
                  cursor: m.nodeId ? 'pointer' : 'default',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                }}
              >
                {warn && <WarnIcon sx={{ fontSize: 14 }} />}
                {m.text}
              </Box>
            );
          }
          const tappable = canTap(m);
          return (
            <Box key={m.id} sx={{ alignSelf: 'flex-start', width: '88%' }} onDoubleClick={() => m.nodeId && onFocusNode(m.nodeId)}>
              <WaMessagePreview
                kind={m.kind === 'buttons' || m.kind === 'list' || m.kind === 'media' || m.kind === 'template' ? m.kind : 'text'}
                text={m.text}
                header={m.header}
                footer={m.footer}
                options={m.kind === 'buttons' ? m.options : undefined}
                buttonText={m.buttonText}
                mediaType={m.mediaType}
                url={m.url}
              />
              {/* Tappable replies */}
              {m.kind === 'buttons' && tappable && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                  {(m.options || []).map((o) => (
                    <Chip key={o.id} label={`Tap “${o.title}”`} size="small" onClick={() => send(o.title)} sx={{ bgcolor: '#fff', color: '#027eb5', fontWeight: 600, cursor: 'pointer' }} />
                  ))}
                </Box>
              )}
              {m.kind === 'list' && tappable && (
                <Box sx={{ mt: 0.5 }}>
                  <Button size="small" startIcon={<ListIcon />} onClick={() => setOpenList(openList === m.id ? null : m.id)} sx={{ textTransform: 'none', bgcolor: '#fff', color: '#027eb5', fontWeight: 600, '&:hover': { bgcolor: '#f5f5f5' } }}>
                    {openList === m.id ? 'Hide options' : m.buttonText || 'View options'}
                  </Button>
                  <Collapse in={openList === m.id}>
                    <Box sx={{ mt: 0.5, bgcolor: '#fff', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 0.5px rgba(11,20,26,.13)' }}>
                      {(m.options || []).map((o, i) => (
                        <Box key={o.id} onClick={() => send(o.title)} sx={{ px: 1.25, py: 0.75, borderTop: i ? '1px solid #f0f2f5' : 'none', cursor: 'pointer', '&:hover': { bgcolor: '#f5f6f6' } }}>
                          <Typography sx={{ fontSize: 12.5 }}>{o.title}</Typography>
                          {o.description && <Typography sx={{ fontSize: 11, color: '#667781' }}>{o.description}</Typography>}
                        </Box>
                      ))}
                    </Box>
                  </Collapse>
                </Box>
              )}
            </Box>
          );
        })}

        {(state.status === 'ended' || state.status === 'stopped') && msgs.length > 0 && (
          <Box sx={{ alignSelf: 'center', mt: 0.5 }}>
            <Button size="small" startIcon={<RestartIcon />} onClick={restart} sx={{ textTransform: 'none', bgcolor: '#fff', color: '#008069', fontWeight: 600, '&:hover': { bgcolor: '#f5f5f5' } }}>
              Restart test
            </Button>
          </Box>
        )}
        <div ref={endRef} />
      </WaWallpaper>

      {/* Composer */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, bgcolor: '#f0f2f5' }}>
        <InputBase
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send(text);
            }
          }}
          placeholder={state.status === 'waiting' ? 'Type a reply…' : 'Type a message to start…'}
          sx={{ flex: 1, bgcolor: '#fff', borderRadius: '20px', px: 1.75, py: 0.6, fontSize: 13.5 }}
        />
        <IconButton onClick={() => send(text)} disabled={!text.trim()} sx={{ bgcolor: '#008069', color: '#fff', width: 38, height: 38, '&:hover': { bgcolor: '#006854' }, '&.Mui-disabled': { bgcolor: '#9ccfc4', color: '#fff' } }}>
          <SendIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Box>
    </Box>
  );
};
