/**
 * Barrel export for all React Flow custom node components
 * 
 * Usage:
 * import { TextMessageNode, QuestionNode, ... } from './components/nodes';
 * 
 * Or for registering node types with React Flow:
 * import * as NodeComponents from './components/nodes';
 * const nodeTypes = {
 *   text: NodeComponents.TextMessageNode,
 *   question: NodeComponents.QuestionNode,
 *   ...
 * };
 */

export { default as TextMessageNode } from './TextMessageNode';
export { default as QuestionNode } from './QuestionNode';
export { default as ConditionalNode } from './ConditionalNode';
export { default as DelayNode } from './DelayNode';
export { default as MediaNode } from './MediaNode';
export { default as ApiCallNode } from './ApiCallNode';
export { default as TransferNode } from './TransferNode';

/**
 * Node type registry for React Flow
 * Maps node type strings to their respective components
 */
export const nodeTypes = {
  text: require('./TextMessageNode').default,
  question: require('./QuestionNode').default,
  conditional: require('./ConditionalNode').default,
  delay: require('./DelayNode').default,
  media: require('./MediaNode').default,
  api: require('./ApiCallNode').default,
  transfer: require('./TransferNode').default,
};
