/**
 * FlowCanvas Component
 * 
 * Wraps React Flow with mini-map, controls, and background grid
 * Provides the main canvas interface for the chatbot flow builder
 * 
 * Features:
 * - Drag and drop nodes from palette
 * - Connect nodes to create flows
 * - Zoom and pan navigation
 * - Snap to grid for alignment
 * - Mini-map for large flows
 * - Background grid for visual guidance
 */

import { useCallback, DragEvent } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
  Connection,
  useNodesState,
  useEdgesState,
  addEdge,
  BackgroundVariant,
  OnNodesChange,
  OnEdgesChange,
  OnConnect,
  NodeTypes,
} from '@xyflow/react';
import { Box, useTheme } from '@mui/material';
import '@xyflow/react/dist/style.css';

// Import custom node components
import {
  TextMessageNode,
  QuestionNode,
  ConditionalNode,
  DelayNode,
  MediaNode,
  ApiCallNode,
  TransferNode,
} from './nodes';

// Register custom node types with React Flow
const nodeTypes: NodeTypes = {
  text: TextMessageNode,
  question: QuestionNode,
  conditional: ConditionalNode,
  delay: DelayNode,
  media: MediaNode,
  api: ApiCallNode,
  transfer: TransferNode,
};

interface FlowCanvasProps {
  initialNodes?: Node[];
  initialEdges?: Edge[];
  onNodesChange?: (nodes: Node[]) => void;
  onEdgesChange?: (edges: Edge[]) => void;
}

const FlowCanvas = ({
  initialNodes = [],
  initialEdges = [],
  onNodesChange: onNodesChangeProp,
  onEdgesChange: onEdgesChangeProp,
}: FlowCanvasProps) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  // State for nodes and edges
  const [nodes, setNodes, onNodesChangeInternal] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChangeInternal] = useEdgesState(initialEdges);

  // Combine internal and external node change handlers
  const handleNodesChange: OnNodesChange = useCallback(
    (changes) => {
      onNodesChangeInternal(changes);
      if (onNodesChangeProp) {
        // Get updated nodes after applying changes
        setNodes((currentNodes) => {
          onNodesChangeProp(currentNodes);
          return currentNodes;
        });
      }
    },
    [onNodesChangeInternal, onNodesChangeProp, setNodes]
  );

  // Combine internal and external edge change handlers
  const handleEdgesChange: OnEdgesChange = useCallback(
    (changes) => {
      onEdgesChangeInternal(changes);
      if (onEdgesChangeProp) {
        setEdges((currentEdges) => {
          onEdgesChangeProp(currentEdges);
          return currentEdges;
        });
      }
    },
    [onEdgesChangeInternal, onEdgesChangeProp, setEdges]
  );

  // Handle new connections between nodes
  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => addEdge(connection, eds));
    },
    [setEdges]
  );

  // Handle drop event when dragging a node from palette
  const onDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();

      const reactFlowBounds = event.currentTarget.getBoundingClientRect();
      const type = event.dataTransfer.getData('application/reactflow');

      // Check if type is valid
      if (!type || !nodeTypes[type as keyof typeof nodeTypes]) {
        return;
      }

      // Calculate position relative to the canvas
      const position = {
        x: event.clientX - reactFlowBounds.left,
        y: event.clientY - reactFlowBounds.top,
      };

      // Create new node
      const newNode: Node = {
        id: `${type}-${Date.now()}`,
        type,
        position,
        data: {},
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [setNodes]
  );

  // Allow drop on canvas
  const onDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        position: 'relative',
        backgroundColor: isDark ? '#0f1114' : '#fafafa',
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={onConnect}
        onDrop={onDrop}
        onDragOver={onDragOver}
        nodeTypes={nodeTypes}
        fitView
        snapToGrid
        snapGrid={[15, 15]}
        defaultEdgeOptions={{
          animated: false,
          style: { stroke: '#b1b1b7', strokeWidth: 2 },
        }}
        deleteKeyCode="Delete"
        selectionKeyCode="Shift"
        multiSelectionKeyCode="Shift"
      >
        {/* Background grid for visual guidance */}
        <Background
          variant={BackgroundVariant.Dots}
          gap={15}
          size={1}
          color={isDark ? '#2a2f36' : '#ddd'}
        />

        {/* Zoom and pan controls */}
        <Controls
          showZoom
          showFitView
          showInteractive
          position="bottom-right"
        />

        {/* Mini-map for navigation in large flows */}
        <MiniMap
          nodeColor={(node) => {
            // Color nodes based on their type
            switch (node.type) {
              case 'text':
                return '#4CAF50';
              case 'question':
                return '#2196F3';
              case 'conditional':
                return '#FF9800';
              case 'delay':
                return '#9C27B0';
              case 'media':
                return '#F44336';
              case 'api':
                return '#00BCD4';
              case 'transfer':
                return '#795548';
              default:
                return '#9E9E9E';
            }
          }}
          nodeStrokeWidth={3}
          zoomable
          pannable
          position="bottom-left"
          style={{
            backgroundColor: isDark ? '#1a1d21' : '#f5f5f5',
            border: isDark ? '1px solid #2a2f36' : '1px solid #ddd',
          }}
        />
      </ReactFlow>
    </Box>
  );
};

export default FlowCanvas;
