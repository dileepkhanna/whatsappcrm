import { Box, Handle, Position, Chip, Typography, TextField, Divider, FormControl, InputLabel, Select, useTheme } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';

export const InitialNode = ({ data }: any) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '8px',
        p: 2,
        minWidth: 220,
        maxWidth: 220,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        position: 'relative',
      }}
    >
      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          background: '#666',
          width: 8,
          height: 8,
          border: `2px solid ${isDark ? '#1e2126' : 'white'}`,
          boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}`,
        }}
      />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5 }}>
        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'text.primary', flexShrink: 0 }} />
        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '11px', color: 'text.primary', letterSpacing: '0.3px' }}>
          Initial Node
        </Typography>
      </Box>

      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.75, fontSize: '10px', fontWeight: 500 }}>
        Source
      </Typography>

      <Box
        sx={{
          bgcolor: 'action.hover',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '4px',
          px: 1.25,
          py: 0.75,
          mb: 1.5,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Typography sx={{ fontSize: '11px', color: 'text.primary', fontWeight: 500 }}>
          {data.source || 'Chatbot'}
        </Typography>
        <Box component="span" sx={{ fontSize: '10px', color: 'text.secondary', transform: 'rotate(90deg)', display: 'inline-block', fontWeight: 700 }}>
          ❯
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.75, cursor: 'pointer' }}>
        <Box
          sx={{
            width: 14,
            height: 14,
            borderRadius: '50%',
            border: '2px solid #1976d2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'background.paper',
            flexShrink: 0,
          }}
        >
          <Typography sx={{ fontSize: '8px', color: '#1976d2', fontWeight: 700, lineHeight: 1 }}>
            i
          </Typography>
        </Box>
        <Typography variant="caption" sx={{ fontSize: '10px', color: '#1976d2', fontWeight: 600 }}>
          Available Variables
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
        {['{{senderName}}', '{{senderMessage}}', '{{senderMobile}}'].map((v: string, i: number) => (
          <Box
            key={i}
            sx={{
              bgcolor: 'action.hover',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: '3px',
              px: 0.75,
              py: 0.25,
              fontSize: '9px',
              fontFamily: 'monospace',
              color: 'text.primary',
              fontWeight: 500,
            }}
          >
            {v}
          </Box>
        ))}
      </Box>
    </Box>
  );
};

export const MessageNode = ({ data }: any) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '8px',
        p: 2,
        minWidth: 220,
        maxWidth: 220,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        position: 'relative',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}` }} />
      <Handle type="source" position={Position.Bottom} style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}` }} />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5 }}>
        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#4caf50', flexShrink: 0 }} />
        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '11px', color: 'text.primary', letterSpacing: '0.3px' }}>
          Send Message
        </Typography>
      </Box>

      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.75, fontSize: '10px', fontWeight: 500 }}>
        Message
      </Typography>

      <Box
        sx={{
          bgcolor: 'action.hover',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '4px',
          p: 1.25,
          minHeight: 60,
          fontSize: '11px',
          color: 'text.primary',
          lineHeight: 1.5,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {data.message || 'Type your message...'}
      </Box>
    </Box>
  );
};

export const QuestionNode = ({ data }: any) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '8px',
        p: 2,
        minWidth: 220,
        maxWidth: 220,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        position: 'relative',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}` }} />
      <Handle type="source" position={Position.Bottom} style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}` }} />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5 }}>
        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#ff9800', flexShrink: 0 }} />
        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '11px', color: 'text.primary', letterSpacing: '0.3px' }}>
          Ask Question
        </Typography>
      </Box>

      <Box
        sx={{
          bgcolor: '#fff8e1',
          border: '1px solid #ffecb3',
          borderRadius: '4px',
          p: 1.25,
          minHeight: 50,
          fontSize: '11px',
          color: '#666',
          lineHeight: 1.5,
        }}
      >
        {data.question || 'Enter your question...'}
      </Box>
    </Box>
  );
};

export const ConditionNode = ({ data }: any) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '8px',
        p: 2,
        minWidth: 240,
        maxWidth: 240,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        position: 'relative',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}` }} />
      <Handle type="source" position={Position.Bottom} id="a" style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}`, left: '30%' }} />
      <Handle type="source" position={Position.Bottom} id="b" style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}`, left: '70%' }} />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5 }}>
        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#9c27b0', flexShrink: 0 }} />
        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '11px', color: 'text.primary', letterSpacing: '0.3px' }}>
          Condition Router
        </Typography>
      </Box>

      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.75, fontSize: '10px', fontWeight: 500 }}>
        ● Custom Input
      </Typography>

      <Typography variant="body2" sx={{ fontSize: '11px', color: 'text.primary', fontWeight: 600, mb: 1 }}>
        {data.conditionLabel || 'Condition 1'}
      </Typography>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
        <Chip
          label={data.matchType || 'Exact Match'}
          size="small"
          sx={{
            height: 24,
            fontSize: '10px',
            bgcolor: 'action.hover',
            border: '1px solid',
            borderColor: 'divider',
            '& .MuiChip-label': { px: 0.75 },
          }}
        />
      </Box>

      <TextField
        size="small"
        placeholder="Value to compare"
        value={data.conditionValue || ''}
        fullWidth
        sx={{
          mb: 1.5,
          '& .MuiOutlinedInput-root': {
            fontSize: '11px',
            bgcolor: 'action.hover',
            height: 32,
            '& fieldset': { borderColor: 'divider' },
          },
        }}
      />

      <Divider sx={{ my: 1.5 }} />

      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1, fontSize: '10px', fontWeight: 500 }}>
        Default Path
      </Typography>

      <Box sx={{ mt: 1.25, p: 0.75, bgcolor: 'action.hover', borderRadius: '4px', border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '9px', fontWeight: 500 }}>
          Fallback route
        </Typography>
      </Box>
    </Box>
  );
};

export const ActionNode = ({ data }: any) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '8px',
        p: 2,
        minWidth: 200,
        maxWidth: 200,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        position: 'relative',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}` }} />
      <Handle type="source" position={Position.Bottom} style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}` }} />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5 }}>
        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#f44336', flexShrink: 0 }} />
        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '11px', color: 'text.primary', letterSpacing: '0.3px' }}>
          Action
        </Typography>
      </Box>

      <Typography variant="body2" sx={{ fontSize: '11px', color: 'text.secondary', lineHeight: 1.5 }}>
        {data.action || 'Configure action...'}
      </Typography>
    </Box>
  );
};

export const WATemplateNode = ({ data }: any) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <Box sx={{
      bgcolor: 'background.paper',
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: '8px',
      p: 2,
      minWidth: 220,
      maxWidth: 220,
      boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
      position: 'relative',
    }}>
      <Handle type="target" position={Position.Top} style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}` }} />
      <Handle type="source" position={Position.Bottom} style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}` }} />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5 }}>
        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#25d366', flexShrink: 0 }} />
        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '11px', color: 'text.primary', letterSpacing: '0.3px' }}>
          Send WA Template
        </Typography>
      </Box>

      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.75, fontSize: '10px', fontWeight: 500 }}>
        Template
      </Typography>

      <Box sx={{
        bgcolor: 'action.hover',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '4px',
        p: 1.25,
        fontSize: '11px',
        color: 'text.primary',
      }}>
        {data.templateName || 'Select template...'}
      </Box>
    </Box>
  );
};

export const DelayNode = ({ data }: any) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <Box sx={{
      bgcolor: 'background.paper',
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: '8px',
      p: 2,
      minWidth: 200,
      maxWidth: 200,
      boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
      position: 'relative',
    }}>
      <Handle type="target" position={Position.Top} style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}` }} />
      <Handle type="source" position={Position.Bottom} style={{ background: '#666', width: 8, height: 8, border: `2px solid ${isDark ? '#1e2126' : 'white'}`, boxShadow: `0 0 0 1px ${isDark ? '#2a2f36' : '#e0e0e0'}` }} />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5 }}>
        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#ffc107', flexShrink: 0 }} />
        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '11px', color: 'text.primary', letterSpacing: '0.3px' }}>
          Delay
        </Typography>
      </Box>

      <Box sx={{
        bgcolor: '#fffbf0',
        border: '1px solid #ffe9a0',
        borderRadius: '4px',
        p: 1.25,
        textAlign: 'center',
      }}>
        <Typography sx={{ fontSize: '20px', fontWeight: 700, color: '#f57c00', mb: 0.25 }}>
          {data.seconds || '5'}
        </Typography>
        <Typography variant="caption" sx={{ fontSize: '10px', color: '#999' }}>
          seconds
        </Typography>
      </Box>
    </Box>
  );
};

export const nodeTypes = {
  initial: InitialNode,
  message: MessageNode,
  question: QuestionNode,
  condition: ConditionNode,
  action: ActionNode,
  waTemplate: WATemplateNode,
  delay: DelayNode,
};
