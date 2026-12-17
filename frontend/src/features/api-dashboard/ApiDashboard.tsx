import { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  CircularProgress,
  Alert,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Tooltip,
  Divider,
  Grid,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  ContentCopy as CopyIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Code as CodeIcon,
  Api as ApiIcon,
  BarChart as ChartIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiDashboardAPI } from '../../api/api-dashboard.service';
import toast from 'react-hot-toast';

const ApiDashboard = () => {
  const [showApiKey, setShowApiKey] = useState(false);
  const [showEmbedKey, setShowEmbedKey] = useState(false);
  const [jsCode, setJsCode] = useState('');
  const [response, setResponse] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data: keysData, isLoading: keysLoading } = useQuery({
    queryKey: ['embedKeys'],
    queryFn: apiDashboardAPI.getEmbedKeys,
  });

  const regenerateMutation = useMutation({
    mutationFn: apiDashboardAPI.generateApiKeys,
    onSuccess: () => {
      toast.success('API keys regenerated');
      queryClient.invalidateQueries({ queryKey: ['embedKeys'] });
    },
    onError: () => {
      toast.error('Failed to regenerate API keys');
    },
  });

  const tryJsMutation = useMutation({
    mutationFn: (code: string) => apiDashboardAPI.tryJs(code),
    onSuccess: (data) => {
      setResponse(data?.data || data);
    },
    onError: (err: any) => {
      setResponse({ error: err?.response?.data?.message || 'Execution failed' });
    },
  });

  if (keysLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  const keys = keysData?.data?.data || keysData?.data || {};
  const apiKey = keys.api_key || 'Not generated';
  const embedKey = keys.embed_key || 'Not generated';

  return (
    <Box>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        API Dashboard
      </Typography>

      <Grid container spacing={3} sx={{ mt: 1 }}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 4, borderRadius: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <ApiIcon color="primary" />
              <Typography variant="h6" fontWeight="bold">
                API Keys
              </Typography>
            </Box>
            <TextField
              fullWidth
              label="API Key"
              value={showApiKey ? apiKey : '••••••••••••••••'}
              type={showApiKey ? 'text' : 'password'}
              InputProps={{
                readOnly: true,
                endAdornment: (
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <IconButton onClick={() => setShowApiKey(!showApiKey)} size="small">
                      {showApiKey ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                    <IconButton
                      onClick={() => {
                        navigator.clipboard.writeText(apiKey);
                        toast.success('Copied to clipboard');
                      }}
                      size="small"
                    >
                      <CopyIcon />
                    </IconButton>
                  </Box>
                ),
              }}
              sx={{ mb: 2 }}
            />
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={() => {
                if (window.confirm('This will invalidate your current API key. Continue?')) {
                  regenerateMutation.mutate();
                }
              }}
              disabled={regenerateMutation.isPending}
            >
              Regenerate API Key
            </Button>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 4, borderRadius: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <CodeIcon color="primary" />
              <Typography variant="h6" fontWeight="bold">
                Embed Keys
              </Typography>
            </Box>
            <TextField
              fullWidth
              label="Embed Key"
              value={showEmbedKey ? embedKey : '••••••••••••••••'}
              type={showEmbedKey ? 'text' : 'password'}
              InputProps={{
                readOnly: true,
                endAdornment: (
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <IconButton onClick={() => setShowEmbedKey(!showEmbedKey)} size="small">
                      {showEmbedKey ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                    <IconButton
                      onClick={() => {
                        navigator.clipboard.writeText(embedKey);
                        toast.success('Copied to clipboard');
                      }}
                      size="small"
                    >
                      <CopyIcon />
                    </IconButton>
                  </Box>
                ),
              }}
              sx={{ mb: 2 }}
            />
            <Typography variant="body2" color="text.secondary">
              Use this key to embed WhatsApp chat widget on your website.
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <Paper sx={{ p: 4, borderRadius: 3, mt: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <ChartIcon color="primary" />
          <Typography variant="h6" fontWeight="bold">
            API Usage Stats
          </Typography>
        </Box>
        <Grid container spacing={3}>
          <Grid item xs={6} md={3}>
            <Paper sx={{ p: 3, textAlign: 'center', bgcolor: 'primary.main', color: 'white' }}>
              <Typography variant="h4" fontWeight="bold">1,234</Typography>
              <Typography variant="body2">API Calls Today</Typography>
            </Paper>
          </Grid>
          <Grid item xs={6} md={3}>
            <Paper sx={{ p: 3, textAlign: 'center', bgcolor: 'success.main', color: 'white' }}>
              <Typography variant="h4" fontWeight="bold">98%</Typography>
              <Typography variant="body2">Success Rate</Typography>
            </Paper>
          </Grid>
          <Grid item xs={6} md={3}>
            <Paper sx={{ p: 3, textAlign: 'center', bgcolor: 'warning.main', color: 'white' }}>
              <Typography variant="h4" fontWeight="bold">45ms</Typography>
              <Typography variant="body2">Avg Response</Typography>
            </Paper>
          </Grid>
          <Grid item xs={6} md={3}>
            <Paper sx={{ p: 3, textAlign: 'center', bgcolor: 'info.main', color: 'white' }}>
              <Typography variant="h4" fontWeight="bold">12</Typography>
              <Typography variant="body2">Active Endpoints</Typography>
            </Paper>
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 4, borderRadius: 3, mt: 3 }}>
        <Typography variant="h6" fontWeight="bold" gutterBottom>
          API Playground
        </Typography>
        <TextField
          fullWidth
          multiline
          rows={6}
          label="JavaScript Code"
          value={jsCode}
          onChange={(e) => setJsCode(e.target.value)}
          placeholder="// Test your API calls here"
          sx={{ fontFamily: 'monospace', mb: 2 }}
        />
        <Button
          variant="contained"
          onClick={() => tryJsMutation.mutate(jsCode)}
          disabled={tryJsMutation.isPending || !jsCode.trim()}
        >
          Run Code
        </Button>

        {response && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Response:
            </Typography>
            <Paper
              sx={{
                p: 2,
                bgcolor: 'grey.900',
                color: 'grey.100',
                fontFamily: 'monospace',
                whiteSpace: 'pre-wrap',
                overflow: 'auto',
                maxHeight: 300,
              }}
            >
              {typeof response === 'object' ? JSON.stringify(response, null, 2) : String(response)}
            </Paper>
          </Box>
        )}
      </Paper>
    </Box>
  );
};

export default ApiDashboard;
