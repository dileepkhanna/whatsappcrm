/**
 * NodeShowcase Example
 * 
 * This file demonstrates how to use all seven custom node components
 * It serves as a reference implementation for the chatbot flow builder
 * 
 * NOTE: This is an example file for documentation purposes.
 * It should not be imported or used in production code.
 */

import { ReactFlow, Background, Controls, MiniMap } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  TextMessageNode,
  QuestionNode,
  ConditionalNode,
  DelayNode,
  MediaNode,
  ApiCallNode,
  TransferNode,
} from './index';

// Register all custom node types
const nodeTypes = {
  text: TextMessageNode,
  question: QuestionNode,
  conditional: ConditionalNode,
  delay: DelayNode,
  media: MediaNode,
  api: ApiCallNode,
  transfer: TransferNode,
};

// Example flow: Customer support chatbot
const exampleNodes = [
  // 1. Welcome message
  {
    id: '1',
    type: 'text',
    position: { x: 250, y: 0 },
    data: {
      message: 'Welcome to WhatsCRM Support! How can we help you today?',
    },
  },
  // 2. Ask for user's issue
  {
    id: '2',
    type: 'question',
    position: { x: 250, y: 150 },
    data: {
      question: 'Please select your issue:',
      responseType: 'choice',
      options: ['Technical Support', 'Billing', 'General Inquiry'],
      saveAs: 'issueType',
    },
  },
  // 3. Conditional branch based on issue type
  {
    id: '3',
    type: 'conditional',
    position: { x: 250, y: 350 },
    data: {
      condition: {
        variable: 'issueType',
        operator: 'equals',
        value: 'Technical Support',
      },
    },
  },
  // 4a. Technical support path - Send helpful image
  {
    id: '4a',
    type: 'media',
    position: { x: 50, y: 500 },
    data: {
      mediaType: 'image',
      fileName: 'troubleshooting-guide.png',
      caption: 'Here is our troubleshooting guide',
    },
  },
  // 5a. Ask for more details
  {
    id: '5a',
    type: 'question',
    position: { x: 50, y: 700 },
    data: {
      question: 'Please describe your technical issue in detail:',
      responseType: 'text',
      saveAs: 'technicalDetails',
    },
  },
  // 6a. Make API call to create support ticket
  {
    id: '6a',
    type: 'api',
    position: { x: 50, y: 900 },
    data: {
      url: 'https://api.example.com/tickets',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: {
        type: 'technical',
        description: '{{technicalDetails}}',
      },
      saveResponseAs: 'ticketId',
    },
  },
  // 7a. Transfer to technical agent
  {
    id: '7a',
    type: 'transfer',
    position: { x: 50, y: 1100 },
    data: {
      department: 'Technical Support',
      agentName: 'Next available technician',
      message: 'Transferring you to our technical support team...',
    },
  },
  // 4b. Billing path - Add small delay
  {
    id: '4b',
    type: 'delay',
    position: { x: 450, y: 500 },
    data: {
      duration: 2,
      unit: 'seconds',
    },
  },
  // 5b. Billing message
  {
    id: '5b',
    type: 'text',
    position: { x: 450, y: 650 },
    data: {
      message: 'I can help you with billing questions.',
    },
  },
  // 6b. Transfer to billing
  {
    id: '6b',
    type: 'transfer',
    position: { x: 450, y: 800 },
    data: {
      department: 'Billing',
      agentName: 'Billing specialist',
      message: 'Connecting you with our billing department...',
    },
  },
];

const exampleEdges = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e2-3', source: '2', target: '3' },
  // Technical support path (TRUE branch)
  { id: 'e3-4a', source: '3', sourceHandle: 'true', target: '4a' },
  { id: 'e4a-5a', source: '4a', target: '5a' },
  { id: 'e5a-6a', source: '5a', target: '6a' },
  { id: 'e6a-7a', source: '6a', target: '7a' },
  // Billing path (FALSE branch)
  { id: 'e3-4b', source: '3', sourceHandle: 'false', target: '4b' },
  { id: 'e4b-5b', source: '4b', target: '5b' },
  { id: 'e5b-6b', source: '5b', target: '6b' },
];

/**
 * NodeShowcase Component
 * Demonstrates all custom node types in a complete flow
 */
const NodeShowcase = () => {
  return (
    <div style={{ width: '100%', height: '100vh' }}>
      <ReactFlow
        nodes={exampleNodes}
        edges={exampleEdges}
        nodeTypes={nodeTypes}
        fitView
        defaultEdgeOptions={{
          animated: true,
          style: { stroke: '#1976d2', strokeWidth: 2 },
        }}
      >
        <Background />
        <Controls />
        <MiniMap
          nodeColor={(node) => {
            switch (node.type) {
              case 'text':
                return '#1976d2';
              case 'question':
                return '#2e7d32';
              case 'conditional':
                return '#ed6c02';
              case 'delay':
                return '#0288d1';
              case 'media':
                return '#9c27b0';
              case 'api':
                return '#9c27b0';
              case 'transfer':
                return '#d32f2f';
              default:
                return '#999';
            }
          }}
        />
      </ReactFlow>
    </div>
  );
};

export default NodeShowcase;
