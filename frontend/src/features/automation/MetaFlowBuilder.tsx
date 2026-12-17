import { useState, useEffect, useCallback } from 'react';
import {
  Box,
  IconButton,
  TextField,
  Typography,
  Button,
  Tooltip,
  Select,
  MenuItem,
  FormControl,
  InputAdornment,
  CircularProgress,
  useTheme,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Save as SaveIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
  FitScreen as FitScreenIcon,
  CloudUpload as UploadIcon,
  CloudDownload as DownloadIcon,
  PlayArrow as PlayIcon,
  AccountTree as FlowIcon,
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import ReactFlow, {
  Background,
  Controls,
  addEdge,
  useNodesState,
  useEdgesState,
  MarkerType,
  Connection,
  Edge,
  Node,
  Handle,
  Position,
  Panel,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { automationAPI } from '../../api/automation.service';
import toast from 'react-hot-toast';

const MetaInitialNode = ({ data }: any) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
  <Box
    sx={{
      bgcolor: 'background.paper',
      border: '1.5px solid #d7f0df',
      borderRadius: '14px',
      minWidth: 220,
      boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
      overflow: 'hidden',
    }}
  >
    <Box sx={{ height: 3, bgcolor: '#25d366' }} />
    <Handle type="source" position={Position.Right} style={{ background: '#25d366', width: 11, height: 11, border: `2px solid ${isDark ? '#1e2126' : 'white'}` }} />
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, px: 1.5, py: 1.25 }}>
      <Box sx={{ width: 22, height: 22, borderRadius: '6px', bgcolor: '#25d36622', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <FlowIcon sx={{ fontSize: 14, color: '#1a9c4e' }} />
      </Box>
      <Typography sx={{ fontWeight: 700, fontSize: '12.5px', color: 'text.primary' }}>
        {data?.label || 'Initial Node'}
      </Typography>
    </Box>
  </Box>
  );
};

const MetaFlowBuilder = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { flowId } = useParams();
  const [flowName, setFlowName] = useState('Untitled Flow');
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (flowId) {
      loadFlowData(flowId);
    } else {
      const initialNode: Node = {
        id: 'initial-1',
        type: 'initial',
        position: { x: 400, y: 200 },
        data: {
          label: 'Start',
          source: 'wa_chatbot',
          variables: ['{{senderName}}', '{{senderMessage}}', '{{senderMobile}}']
        },
      };
      setNodes([initialNode]);
      setEdges([]);
    }
  }, [flowId]);

  const loadFlowData = async (id: string) => {
    try {
      setLoading(true);
      const response = await automationAPI.getBetaFlows('all');
      if (response.data.success) {
        const flows = response.data.data || [];
        const currentFlow = flows.find((f: any) => f.flow_id === id);
        if (currentFlow) {
          setFlowName(currentFlow.name);
          if (currentFlow.data) {
            const flowData = typeof currentFlow.data === 'string'
              ? JSON.parse(currentFlow.data)
              : currentFlow.data;
            if (flowData.nodes) setNodes(flowData.nodes);
            if (flowData.edges) setEdges(flowData.edges);
          }
        }
      }
    } catch (error) {
      console.error('Failed to load flow:', error);
      toast.error('Failed to load flow');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    const idToSave = flowId;
    if (!idToSave) {
      toast.error('No flow ID provided');
      return;
    }

    try {
      setSaving(true);
      const flowData = { nodes, edges };
      const response = await automationAPI.insertFlowBeta({
        name: flowName,
        flow_id: idToSave,
        data: flowData,
        source: 'wa_chatbot',
      });

      if (response.data.success) {
        toast.success('Flow saved successfully');
      } else {
        toast.error(response.data.msg || 'Failed to save flow');
      }
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save flow');
    } finally {
      setSaving(false);
    }
  };

  const onConnect = useCallback((params: Connection) => {
    if (!params.source || !params.target) return;
    const newEdge: Edge = {
      ...params,
      id: `edge-${params.source}-${params.target}`,
      source: params.source,
      target: params.target,
      type: 'smoothstep',
      animated: true,
      markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12, color: '#1877f2' },
      style: { stroke: '#1877f2', strokeWidth: 2 },
    };
    setEdges((eds) => addEdge(newEdge, eds));
  }, [setEdges]);

  const onNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
  }, []);

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#f0f2f5' }}>
      {loading && (
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            bgcolor: 'rgba(240, 242, 245, 0.8)',
          }}
        >
          <CircularProgress />
        </Box>
      )}

      {/* Top Header - Meta Style */}
      <Box
        sx={{
          bgcolor: 'background.paper',
          borderBottom: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 2,
          py: 1.5,
          zIndex: 10,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton
            onClick={() => navigate('/user/automation-flows')}
            sx={{
              color: '#050505',
              '&:hover': { bgcolor: '#f0f2f5' },
            }}
          >
            <BackIcon />
          </IconButton>
          <TextField
            value={flowName}
            onChange={(e) => setFlowName(e.target.value)}
            variant="standard"
            sx={{
              '& .MuiInput-input': {
                fontSize: '16px',
                fontWeight: 600,
                color: '#050505',
                padding: '4px 8px',
              },
              '& .MuiInput-underline:before': {
                borderBottom: 'none',
              },
              '& .MuiInput-underline:hover:not(.Mui-disabled):before': {
                borderBottom: '1px solid #e4e6eb',
              },
              '& .MuiInput-underline:after': {
                borderBottom: '2px solid #1877f2',
              },
            }}
          />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Tooltip title="Test Flow">
            <IconButton sx={{ color: '#65676b', '&:hover': { bgcolor: '#f0f2f5' } }}>
              <PlayIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
            onClick={handleSave}
            disabled={saving}
            sx={{
              textTransform: 'none',
              bgcolor: '#1877f2',
              fontWeight: 600,
              fontSize: '14px',
              px: 3,
              py: 1,
              boxShadow: 'none',
              '&:hover': {
                bgcolor: '#166fe5',
                boxShadow: 'none',
              },
            }}
          >
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </Box>
      </Box>

      {/* Main Content Area */}
      <Box sx={{ flex: 1, display: 'flex', position: 'relative' }}>
        {/* Left Sidebar - Meta Style */}
        <Box
          sx={{
            width: 56,
            bgcolor: 'background.paper',
            borderRight: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            py: 2,
            gap: 1,
          }}
        >
          <Tooltip title="Home" placement="right">
            <IconButton sx={{ color: '#65676b', '&:hover': { bgcolor: '#f0f2f5' } }}>
              <BackIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Flows" placement="right">
            <IconButton
              onClick={() => navigate('/user/automation-flows')}
              sx={{ color: '#1877f2', bgcolor: '#e7f3ff', '&:hover': { bgcolor: '#e7f3ff' } }}
            >
              <FlowIcon />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Canvas Area */}
        <Box sx={{ flex: 1, position: 'relative' }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            nodeTypes={{ initial: MetaInitialNode }}
            fitView
            style={{ background: isDark ? '#0f1114' : '#f0f2f5' }}
          >
            <Background color={isDark ? '#2a2f36' : '#d1d5db'} gap={16} size={1} />

            {/* Bottom Controls Panel */}
            <Panel position="bottom-center">
              <Box
                sx={{
                  bgcolor: 'background.paper',
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  px: 1,
                  py: 0.5,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                }}
              >
                <Tooltip title="Zoom In">
                  <IconButton size="small" sx={{ color: '#65676b' }}>
                    <ZoomInIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Zoom Out">
                  <IconButton size="small" sx={{ color: '#65676b' }}>
                    <ZoomOutIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Fit View">
                  <IconButton size="small" sx={{ color: '#65676b' }}>
                    <FitScreenIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Panel>
          </ReactFlow>
        </Box>
      </Box>
    </Box>
  );
};

export default MetaFlowBuilder;
