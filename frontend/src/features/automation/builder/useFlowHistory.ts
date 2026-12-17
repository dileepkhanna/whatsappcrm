import { useCallback, useEffect, useRef, useState } from 'react';
import type { Edge, Node } from 'reactflow';
import { stripEdge, stripNode } from './flowUtils';

type Snap = { sig: string; nodes: Node[]; edges: Edge[] };

// Undo/redo by watching the saved shape of the flow (`sig`). Changes are
// grouped: a burst of edits within `delay` ms (typing, a drag) is one step.
export function useFlowHistory({
  sig,
  nodes,
  edges,
  setNodes,
  setEdges,
  paused,
  delay = 400,
}: {
  sig: string;
  nodes: Node[];
  edges: Edge[];
  setNodes: (n: Node[]) => void;
  setEdges: (e: Edge[]) => void;
  paused: boolean;
  delay?: number;
}) {
  const past = useRef<Snap[]>([]);
  const future = useRef<Snap[]>([]);
  const last = useRef<Snap | null>(null);
  const skipNext = useRef(false);
  const live = useRef({ nodes, edges, sig, paused });
  live.current = { nodes, edges, sig, paused };
  const [, force] = useState(0);

  const take = (): Snap => ({
    sig: live.current.sig,
    nodes: live.current.nodes.map(stripNode),
    edges: live.current.edges.map(stripEdge),
  });

  useEffect(() => {
    const t = setTimeout(() => {
      if (live.current.paused) return; // e.g. mid-drag: record when it ends
      if (skipNext.current) {
        skipNext.current = false;
        last.current = take();
        return;
      }
      if (!last.current) {
        last.current = take();
        return;
      }
      if (last.current.sig === live.current.sig) return;
      past.current.push(last.current);
      if (past.current.length > 100) past.current.shift();
      future.current = [];
      last.current = take();
      force((x) => x + 1);
    }, delay);
    return () => clearTimeout(t);
  }, [sig, paused, delay]);

  const restore = (s: Snap) => {
    if (s.sig !== live.current.sig) skipNext.current = true;
    setNodes(s.nodes);
    setEdges(s.edges);
    last.current = s;
    force((x) => x + 1);
  };

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(last.current || take());
    restore(prev);
  }, []);

  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(last.current || take());
    restore(next);
  }, []);

  // Start a fresh history (after loading a different flow).
  const reset = useCallback(() => {
    past.current = [];
    future.current = [];
    last.current = null;
    skipNext.current = false;
    force((x) => x + 1);
  }, []);

  return { undo, redo, reset, canUndo: past.current.length > 0, canRedo: future.current.length > 0 };
}
