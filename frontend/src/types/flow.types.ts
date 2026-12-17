// Flow Types for React Flow Chatbot Builder

import { Node, Edge } from 'reactflow';

// ============================================================================
// Base Flow Types
// ============================================================================

export interface ChatbotFlow {
  id: number;
  uid: string;
  flow_id: string;
  name: string;
  source: FlowSource;
  data: FlowData;
  createdAt: string;
}

export interface FlowData {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export type FlowSource = 
  | 'wa_chatbot' 
  | 'webhook_flow' 
  | 'webhook_automation' 
  | 'telegram_chatbot' 
  | 'instagram_chatbot' 
  | 'instagram_comment';

// ============================================================================
// Flow Node Types (React Flow compatible)
// ============================================================================

export type FlowNode = Node<FlowNodeData, FlowNodeType>;

export type FlowNodeType = 
  | 'text'
  | 'question'
  | 'conditional'
  | 'delay'
  | 'media'
  | 'api'
  | 'transfer'
  | 'button'
  | 'list'
  | 'mysql'
  | 'aiBot';

export interface FlowNodeData {
  label?: string;
  type?: FlowNodeContentType;
  content?: NodeContent;
  moveToNextNode?: boolean;
  [key: string]: any; // Allow additional properties for extensibility
}

// ============================================================================
// Node Content Types
// ============================================================================

export interface FlowNodeContentType {
  type: string;
  [key: string]: any;
}

export type NodeContent = 
  | TextNodeContent
  | QuestionNodeContent
  | ConditionalNodeContent
  | DelayNodeContent
  | MediaNodeContent
  | ApiNodeContent
  | TransferNodeContent
  | ButtonNodeContent
  | ListNodeContent
  | MysqlNodeContent
  | AiBotNodeContent;

// ============================================================================
// Text Node
// ============================================================================

export interface TextNodeContent {
  type: 'text';
  text: string;
  mediaUrl?: string;
  caption?: string;
  moveToNextNode?: boolean;
}

export interface TextNodeData extends FlowNodeData {
  content: TextNodeContent;
}

// ============================================================================
// Question Node
// ============================================================================

export interface QuestionNodeContent {
  type: 'question';
  text: string;
  variableName: string;
  validation?: {
    type: 'text' | 'number' | 'email' | 'phone';
    errorMessage?: string;
  };
  saveToPhonebook?: boolean;
  phonebookField?: string;
}

export interface QuestionNodeData extends FlowNodeData {
  content: QuestionNodeContent;
}

// ============================================================================
// Conditional Node
// ============================================================================

export interface ConditionalNodeContent {
  type: 'conditional';
  variable: string;
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'not_equals';
  value: string | number;
  trueNode?: string;
  falseNode?: string;
}

export interface ConditionalNodeData extends FlowNodeData {
  content: ConditionalNodeContent;
}

// ============================================================================
// Delay Node
// ============================================================================

export interface DelayNodeContent {
  type: 'delay';
  duration: number;
  unit: 'seconds' | 'minutes' | 'hours' | 'days';
  moveToNextNode?: boolean;
}

export interface DelayNodeData extends FlowNodeData {
  content: DelayNodeContent;
}

// ============================================================================
// Media Node
// ============================================================================

export interface MediaNodeContent {
  type: 'media';
  mediaType: 'image' | 'video' | 'audio' | 'document';
  url: string;
  caption?: string;
  filename?: string;
  moveToNextNode?: boolean;
}

export interface MediaNodeData extends FlowNodeData {
  content: MediaNodeContent;
}

// ============================================================================
// API Node
// ============================================================================

export interface ApiNodeContent {
  type: 'api';
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  url: string;
  headers?: Record<string, string>;
  body?: any;
  responseVariable?: string;
  onSuccess?: string; // Next node ID on success
  onError?: string;   // Next node ID on error
  moveToNextNode?: boolean;
}

export interface ApiNodeData extends FlowNodeData {
  content: ApiNodeContent;
}

// ============================================================================
// Transfer Node
// ============================================================================

export interface TransferNodeContent {
  type: 'transfer';
  transferTo: 'agent' | 'department' | 'flow';
  targetId?: string;
  message?: string;
}

export interface TransferNodeData extends FlowNodeData {
  content: TransferNodeContent;
}

// ============================================================================
// Button Node (Interactive)
// ============================================================================

export interface ButtonNodeContent {
  type: 'button' | 'interactive';
  interactive?: {
    type: 'button';
    body: {
      text: string;
    };
    action: {
      buttons: ButtonOption[];
    };
  };
  buttons?: ButtonOption[];
  text?: string;
}

export interface ButtonOption {
  id: string;
  title: string;
  targetNode?: string;
}

export interface ButtonNodeData extends FlowNodeData {
  content: ButtonNodeContent;
}

// ============================================================================
// List Node (Interactive)
// ============================================================================

export interface ListNodeContent {
  type: 'list' | 'interactive';
  interactive?: {
    type: 'list';
    body: {
      text: string;
    };
    action: {
      button: string;
      sections: ListSection[];
    };
  };
  text?: string;
  buttonText?: string;
  sections?: ListSection[];
}

export interface ListSection {
  title: string;
  rows: ListRow[];
}

export interface ListRow {
  id: string;
  title: string;
  description?: string;
  targetNode?: string;
}

export interface ListNodeData extends FlowNodeData {
  content: ListNodeContent;
}

// ============================================================================
// MySQL Node
// ============================================================================

export interface MysqlNodeContent {
  type: 'mysql';
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  query: string;
  responseVariable?: string;
  moveToNextNode?: boolean;
}

export interface MysqlNodeData extends FlowNodeData {
  content: MysqlNodeContent;
}

// ============================================================================
// AI Bot Node
// ============================================================================

export interface AiBotNodeContent {
  type: 'aiBot';
  provider: 'openai' | 'gemini' | 'deepseek';
  model: string;
  apiKey: string;
  systemPrompt?: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  responseVariable?: string;
  moveToNextNode?: boolean;
}

export interface AiBotNodeData extends FlowNodeData {
  content: AiBotNodeContent;
}

// ============================================================================
// Flow Edge Types (React Flow compatible)
// ============================================================================

export type FlowEdge = Edge<FlowEdgeData>;

export interface FlowEdgeData {
  label?: string;
  condition?: string;
  [key: string]: any;
}

// ============================================================================
// Chatbot Instance Types
// ============================================================================

export interface Chatbot {
  id: number;
  uid: string;
  title: string;
  source: FlowSource;
  flow_id: string;
  origin: ChatbotOrigin;
  origin_id: string;
  active: boolean;
  createdAt: string;
}

export interface ChatbotOrigin {
  title: string;
  code: OriginCode;
  data: OriginData;
}

export type OriginCode = 
  | 'META' 
  | 'QR' 
  | 'TELEGRAM' 
  | 'INSTAGRAM' 
  | 'INSTAGRAM_COMMENT' 
  | 'WEBHOOK_AUTOMATION';

export interface OriginData {
  uniqueId?: string;
  session_id?: string;
  id?: string;
  user_id?: string;
  [key: string]: any;
}

// ============================================================================
// Flow Session Types
// ============================================================================

export interface FlowSession {
  id: number;
  uid: string;
  flow_id: string;
  sender_mobile: string;
  sender_name?: string;
  data: FlowSessionData;
  createdAt: string;
  updatedAt: string;
}

export interface FlowSessionData {
  currentNode?: string;
  variables?: Record<string, any>;
  disableChat?: {
    node: any;
    timestamp: number;
  };
  [key: string]: any;
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface CreateFlowRequest {
  name: string;
  flow_id: string;
  source: FlowSource;
  data: FlowData;
}

export interface UpdateFlowRequest {
  name?: string;
  source?: FlowSource;
  data?: FlowData;
}

export interface CreateChatbotRequest {
  title: string;
  origin: ChatbotOrigin;
  flow: {
    id: string;
    flow_id: string;
  };
}

export interface UpdateChatbotRequest {
  title?: string;
  active?: boolean;
}

export interface TestFlowRequest {
  flow_id: string;
  testData: {
    senderNumber: string;
    senderName: string;
    message: string;
    variables?: Record<string, any>;
  };
}

export interface FlowTestResponse {
  success: boolean;
  msg?: string;
  data?: {
    currentNode?: string;
    nextNode?: string;
    response?: string;
    variables?: Record<string, any>;
  };
}

// ============================================================================
// Flow Template Types
// ============================================================================

export interface FlowTemplate {
  id: number;
  title: string;
  description?: string;
  source: FlowSource;
  data: FlowData;
  createdAt: string;
}
