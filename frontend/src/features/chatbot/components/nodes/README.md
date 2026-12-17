# Custom React Flow Node Components

This directory contains seven custom node components for the chatbot flow builder using React Flow.

## Node Components

### 1. TextMessageNode
**Purpose**: Send text messages to users  
**Color**: Blue (Primary)  
**Data Interface**:
```typescript
{
  message?: string;
  variables?: Record<string, string>;
}
```

### 2. QuestionNode
**Purpose**: Collect user input  
**Color**: Green (Success)  
**Data Interface**:
```typescript
{
  question?: string;
  responseType?: 'text' | 'number' | 'choice';
  options?: string[];
  saveAs?: string;
}
```

### 3. ConditionalNode
**Purpose**: Implement if/else branching logic  
**Color**: Orange (Warning)  
**Special**: Has two output handles (true/false)  
**Data Interface**:
```typescript
{
  condition?: {
    variable: string;
    operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than';
    value: any;
  };
}
```

### 4. DelayNode
**Purpose**: Time-based pauses  
**Color**: Light Blue (Info)  
**Data Interface**:
```typescript
{
  duration?: number;
  unit?: 'seconds' | 'minutes' | 'hours' | 'days';
}
```

### 5. MediaNode
**Purpose**: Send images, videos, or documents  
**Color**: Purple/Pink (varies by media type)  
**Data Interface**:
```typescript
{
  mediaType?: 'image' | 'video' | 'document';
  mediaUrl?: string;
  caption?: string;
  fileName?: string;
}
```

### 6. ApiCallNode
**Purpose**: External API integration  
**Color**: Purple (Secondary)  
**Data Interface**:
```typescript
{
  url?: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: any;
  saveResponseAs?: string;
}
```

### 7. TransferNode
**Purpose**: Transfer to human agent  
**Color**: Red (Error)  
**Special**: Terminal node (no output handle)  
**Data Interface**:
```typescript
{
  agentName?: string;
  department?: string;
  message?: string;
}
```

## Usage Example

```typescript
import { ReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  TextMessageNode,
  QuestionNode,
  ConditionalNode,
  DelayNode,
  MediaNode,
  ApiCallNode,
  TransferNode,
} from './components/nodes';

// Register node types
const nodeTypes = {
  text: TextMessageNode,
  question: QuestionNode,
  conditional: ConditionalNode,
  delay: DelayNode,
  media: MediaNode,
  api: ApiCallNode,
  transfer: TransferNode,
};

// Example node data
const initialNodes = [
  {
    id: '1',
    type: 'text',
    position: { x: 250, y: 0 },
    data: { message: 'Welcome to our chatbot!' },
  },
  {
    id: '2',
    type: 'question',
    position: { x: 250, y: 150 },
    data: {
      question: 'What is your name?',
      responseType: 'text',
      saveAs: 'userName',
    },
  },
  {
    id: '3',
    type: 'delay',
    position: { x: 250, y: 300 },
    data: { duration: 2, unit: 'seconds' },
  },
];

const initialEdges = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e2-3', source: '2', target: '3' },
];

function FlowCanvas() {
  return (
    <div style={{ width: '100%', height: '600px' }}>
      <ReactFlow
        nodes={initialNodes}
        edges={initialEdges}
        nodeTypes={nodeTypes}
        fitView
      />
    </div>
  );
}
```

## Features

All node components include:

✅ **React Flow Handles**: Connection points for linking nodes  
✅ **TypeScript Interfaces**: Strongly-typed data props  
✅ **Material-UI Styling**: Consistent with project design system  
✅ **Selection Feedback**: Visual highlighting when selected  
✅ **Hover Effects**: Enhanced UX with smooth transitions  
✅ **Configuration Summary**: Displays key node settings at a glance  
✅ **Responsive Design**: Works across different screen sizes  
✅ **Memo Optimization**: Performance optimized with React.memo  

## Color Scheme

- **TextMessage**: Blue (`#1976d2`) - Primary communication
- **Question**: Green (`#2e7d32`) - Input collection
- **Conditional**: Orange (`#ed6c02`) - Decision logic
- **Delay**: Light Blue (`#0288d1`) - Time control
- **Media**: Purple/Pink - Content delivery
- **ApiCall**: Purple (`#9c27b0`) - External integration
- **Transfer**: Red (`#d32f2f`) - Escalation

## Requirements Fulfilled

- ✅ FR-1: Chatbot Flow Builder
- ✅ SR-1.2: Node Types (all seven types implemented)
- ✅ Each node renders connection handles
- ✅ Each node displays configuration summary
- ✅ TypeScript type safety
- ✅ Material-UI consistent styling
