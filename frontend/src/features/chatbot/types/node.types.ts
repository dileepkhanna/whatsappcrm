/**
 * Type definitions for chatbot flow nodes
 * Defines the data structure for each node type
 */

import { Node as ReactFlowNode, Edge as ReactFlowEdge } from '@xyflow/react';

/**
 * Base node type that extends React Flow's Node
 */
export type FlowNode = ReactFlowNode<NodeData>;

/**
 * Base edge type that extends React Flow's Edge
 */
export type FlowEdge = ReactFlowEdge;

/**
 * Union type of all possible node data types
 */
export type NodeData =
  | TextMessageNodeData
  | QuestionNodeData
  | ConditionalNodeData
  | DelayNodeData
  | MediaNodeData
  | ApiCallNodeData
  | TransferNodeData;

/**
 * Node type identifiers
 */
export type NodeType =
  | 'text'
  | 'question'
  | 'conditional'
  | 'delay'
  | 'media'
  | 'api'
  | 'transfer';

/**
 * Text Message Node - Sends text messages to users
 */
export interface TextMessageNodeData {
  message?: string;
  variables?: Record<string, string>;
}

/**
 * Question Node - Collects user input
 */
export interface QuestionNodeData {
  question?: string;
  responseType?: 'text' | 'number' | 'choice';
  options?: string[]; // For choice type
  saveAs?: string; // Variable name to store response
}

/**
 * Conditional Node - Implements if/else branching logic
 */
export interface ConditionalNodeData {
  condition?: {
    variable: string;
    operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than';
    value: any;
  };
}

/**
 * Delay Node - Implements time-based pauses
 */
export interface DelayNodeData {
  duration?: number;
  unit?: 'seconds' | 'minutes' | 'hours' | 'days';
}

/**
 * Media Node - Sends media files (images, videos, documents)
 */
export interface MediaNodeData {
  mediaType?: 'image' | 'video' | 'document';
  mediaUrl?: string;
  caption?: string;
  fileName?: string;
}

/**
 * API Call Node - Integrates with external APIs
 */
export interface ApiCallNodeData {
  url?: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: any;
  saveResponseAs?: string; // Variable name to store API response
}

/**
 * Transfer Node - Transfers conversation to a human agent
 * This is typically a terminal node (no output connections)
 */
export interface TransferNodeData {
  agentName?: string;
  department?: string;
  message?: string; // Message to display to user during transfer
}

/**
 * Complete chatbot flow structure
 */
export interface ChatbotFlow {
  id: string;
  name: string;
  description: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  status: 'draft' | 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

/**
 * Node palette item for the node selection sidebar
 */
export interface NodePaletteItem {
  type: NodeType;
  label: string;
  icon: React.ReactNode;
  description: string;
  color: string;
}
