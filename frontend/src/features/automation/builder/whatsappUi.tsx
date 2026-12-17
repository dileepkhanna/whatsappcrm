import { Fragment, useRef } from 'react';
import type { ReactNode } from 'react';
import { Box, Chip, IconButton, TextField, Tooltip, Typography } from '@mui/material';
import {
  FormatBold as BoldIcon,
  FormatItalic as ItalicIcon,
  StrikethroughS as StrikeIcon,
  Code as MonoIcon,
  Image as ImageIcon,
  Videocam as VideoIcon,
  Audiotrack as AudioIcon,
  InsertDriveFile as DocIcon,
  FormatListBulleted as ListIcon,
  Reply as ReplyIcon,
} from '@mui/icons-material';

// Render WhatsApp formatting (*bold*, _italic_, ~strike~, ```mono```) and
// highlight {{variables}}.
export function waFormat(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\{\{\{?\s*[\w.]+\s*\}?\}\}|```[^`]+```|\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(<Fragment key={k++}>{text.slice(last, m.index)}</Fragment>);
    const t = m[0];
    if (t.startsWith('{{')) {
      out.push(
        <Box key={k++} component="span" sx={{ bgcolor: '#e0f2fe', color: '#0369a1', borderRadius: '4px', px: 0.4, fontFamily: 'monospace', fontSize: '0.92em' }}>
          {t}
        </Box>,
      );
    } else if (t.startsWith('```')) out.push(<code key={k++}>{t.slice(3, -3)}</code>);
    else if (t[0] === '*') out.push(<b key={k++}>{t.slice(1, -1)}</b>);
    else if (t[0] === '_') out.push(<i key={k++}>{t.slice(1, -1)}</i>);
    else out.push(<s key={k++}>{t.slice(1, -1)}</s>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(<Fragment key={k++}>{text.slice(last)}</Fragment>);
  return out;
}

const Bubble = ({ children }: { children: ReactNode }) => (
  <Box
    sx={{
      bgcolor: '#fff',
      color: '#111b21',
      borderRadius: '0 10px 10px 10px',
      boxShadow: '0 1px 0.5px rgba(11,20,26,.13)',
      maxWidth: '92%',
      fontSize: 13,
      lineHeight: 1.45,
      overflow: 'hidden',
      position: 'relative',
    }}
  >
    {children}
  </Box>
);

const MEDIA_ICON: Record<string, ReactNode> = {
  image: <ImageIcon />,
  video: <VideoIcon />,
  audio: <AudioIcon />,
  document: <DocIcon />,
};

// What the customer sees in WhatsApp for one step.
export const WaMessagePreview = ({
  kind,
  text,
  header,
  footer,
  options,
  buttonText,
  mediaType,
  url,
}: {
  kind: 'text' | 'buttons' | 'list' | 'media' | 'template';
  text?: string;
  header?: string;
  footer?: string;
  options?: { id: string; title: string; description?: string }[];
  buttonText?: string;
  mediaType?: string;
  url?: string;
}) => {
  const body = (
    <Box sx={{ px: 1.1, py: 0.75, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
      {header && <Typography sx={{ fontWeight: 700, fontSize: 13.5, mb: 0.25 }}>{header}</Typography>}
      {text ? waFormat(text) : <Box component="span" sx={{ color: '#8696a0' }}>(no text)</Box>}
      {footer && <Typography sx={{ fontSize: 11.5, color: '#667781', mt: 0.5 }}>{footer}</Typography>}
    </Box>
  );
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.4, width: '100%' }}>
      <Bubble>
        {kind === 'media' && (
          <Box sx={{ p: 0.5 }}>
            {mediaType === 'image' && url && !url.includes('{{') ? (
              <Box component="img" src={url} alt="" sx={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: '7px', display: 'block' }} />
            ) : (
              <Box sx={{ height: 72, borderRadius: '7px', bgcolor: '#f0f2f5', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, color: '#54656f', '& svg': { fontSize: 26 } }}>
                {MEDIA_ICON[mediaType || 'image']}
                <Typography sx={{ fontSize: 11.5, maxWidth: 160 }} noWrap>
                  {url || `No ${mediaType || 'media'} yet`}
                </Typography>
              </Box>
            )}
          </Box>
        )}
        {kind === 'template' ? (
          <Box sx={{ px: 1.1, py: 0.75 }}>
            <Typography sx={{ fontSize: 10.5, color: '#667781', fontWeight: 700, textTransform: 'uppercase' }}>Template</Typography>
            <Typography sx={{ fontSize: 13 }}>{text || 'No template selected'}</Typography>
          </Box>
        ) : kind === 'media' && !text ? null : (
          body
        )}
        {kind === 'list' && (
          <Box sx={{ borderTop: '1px solid #e9edef', py: 0.75, textAlign: 'center', color: '#027eb5', fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
            <ListIcon sx={{ fontSize: 16 }} />
            {buttonText || 'View options'}
          </Box>
        )}
      </Bubble>
      {kind === 'buttons' &&
        (options || []).map((o) => (
          <Box
            key={o.id}
            sx={{ bgcolor: '#fff', borderRadius: '8px', boxShadow: '0 1px 0.5px rgba(11,20,26,.13)', width: '92%', py: 0.6, textAlign: 'center', color: '#027eb5', fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}
          >
            <ReplyIcon sx={{ fontSize: 15 }} />
            {o.title || '(untitled)'}
          </Box>
        ))}
      {kind === 'list' && (options || []).length > 0 && (
        <Box sx={{ bgcolor: '#fff', borderRadius: '8px', width: '92%', boxShadow: '0 1px 0.5px rgba(11,20,26,.13)', overflow: 'hidden' }}>
          {(options || []).map((o, i) => (
            <Box key={o.id} sx={{ px: 1.1, py: 0.6, borderTop: i ? '1px solid #f0f2f5' : 'none' }}>
              <Typography sx={{ fontSize: 12.5, color: '#111b21' }}>{o.title || '(untitled)'}</Typography>
              {o.description && <Typography sx={{ fontSize: 11, color: '#667781' }}>{o.description}</Typography>}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};

// Chat wallpaper frame used by the settings preview and the simulator.
export const WaWallpaper = ({ children, sx }: { children: ReactNode; sx?: any }) => (
  <Box
    sx={{
      bgcolor: '#efeae2',
      backgroundImage: 'radial-gradient(rgba(0,0,0,0.035) 1px, transparent 1px)',
      backgroundSize: '14px 14px',
      ...sx,
    }}
  >
    {children}
  </Box>
);

// Build the preview props for a node, or null if it sends nothing.
export function previewForNode(n: { type?: string; data?: any }) {
  const d = n.data || {};
  const opts = (arr: any[]) => (arr || []).filter((o) => o?.id).map((o) => ({ id: o.id, title: o.title, description: o.description }));
  switch (n.type) {
    case 'message':
      return { kind: 'text' as const, text: d.message };
    case 'buttons':
      return { kind: 'buttons' as const, text: d.body, header: d.header, footer: d.footer, options: opts(d.buttons) };
    case 'list':
      return { kind: 'list' as const, text: d.body, header: d.header, footer: d.footer, options: opts(d.rows), buttonText: d.buttonText };
    case 'media':
      return { kind: 'media' as const, text: d.mediaType === 'audio' ? '' : d.caption, mediaType: d.mediaType, url: d.url };
    case 'waTemplate':
      return { kind: 'template' as const, text: d.templateName };
    case 'inputName':
    case 'inputEmail':
    case 'inputPhone':
    case 'inputNumber':
    case 'inputDate':
      return { kind: 'text' as const, text: d.question };
    default:
      return null;
  }
}

// Message text box with WhatsApp formatting buttons and {{variable}} chips.
export const WaTextField = ({
  label,
  value,
  onChange,
  variables,
  rows = 5,
  max = 4096,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  variables: string[];
  rows?: number;
  max?: number;
  placeholder?: string;
}) => {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const apply = (fn: (sel: string) => string, fallback: string) => {
    const el = ref.current;
    const v = value || '';
    const start = el?.selectionStart ?? v.length;
    const end = el?.selectionEnd ?? v.length;
    const sel = v.slice(start, end);
    const insert = sel ? fn(sel) : fallback;
    const next = v.slice(0, start) + insert + v.slice(end);
    onChange(next.slice(0, max));
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const caret = start + insert.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const wrap = (mark: string, title: string, icon: ReactNode) => (
    <Tooltip title={title}>
      <IconButton size="small" onMouseDown={(e) => e.preventDefault()} onClick={() => apply((s) => `${mark}${s}${mark}`, `${mark}text${mark}`)} sx={{ width: 28, height: 28 }}>
        {icon}
      </IconButton>
    </Tooltip>
  );

  const len = String(value || '').length;
  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25, mb: 0.5 }}>
        <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary', flex: 1 }}>{label}</Typography>
        {wrap('*', 'Bold', <BoldIcon sx={{ fontSize: 17 }} />)}
        {wrap('_', 'Italic', <ItalicIcon sx={{ fontSize: 17 }} />)}
        {wrap('~', 'Strikethrough', <StrikeIcon sx={{ fontSize: 17 }} />)}
        {wrap('```', 'Monospace', <MonoIcon sx={{ fontSize: 17 }} />)}
      </Box>
      <TextField
        fullWidth
        multiline
        rows={rows}
        size="small"
        value={value || ''}
        placeholder={placeholder}
        inputRef={ref}
        onChange={(e) => onChange(e.target.value.slice(0, max))}
        helperText={`${len}/${max}`}
        sx={{ '& .MuiOutlinedInput-root': { fontSize: 13, borderRadius: '8px' }, '& .MuiFormHelperText-root': { textAlign: 'right', mr: 0 } }}
      />
      {variables.length > 0 && (
        <Box sx={{ mt: 0.75 }}>
          <Typography sx={{ fontSize: 11, color: 'text.secondary', mb: 0.5 }}>Insert variable</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {variables.map((v) => (
              <Chip
                key={v}
                label={`{{${v}}}`}
                size="small"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => apply(() => `{{${v}}}`, `{{${v}}}`)}
                sx={{ height: 22, fontSize: 11, fontFamily: 'monospace', bgcolor: '#e0f2fe', color: '#0369a1', cursor: 'pointer', '&:hover': { bgcolor: '#bae6fd' } }}
              />
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
};
