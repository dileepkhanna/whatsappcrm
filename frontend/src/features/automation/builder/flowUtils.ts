import type { Edge, Node } from 'reactflow';

// ── Identity / ids ───────────────────────────────────────────────────────────
export const INITIAL_ID = 'initialNode';
export const uid = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 8)}`;

export const isInitial = (n?: Node | null) => !!n && (n.id === INITIAL_ID || String(n.type || '').toLowerCase() === 'initial');

export const blankInitialNode = (): Node => ({
  id: INITIAL_ID,
  type: 'initial',
  position: { x: 80, y: 200 },
  data: {
    label: 'Start',
    source: 'Chatbot',
    variables: ['{{senderName}}', '{{senderMessage}}', '{{senderMobile}}'],
  },
});

// ── Serialization (dirty tracking / history) ─────────────────────────────────
// Only the parts that are saved; ReactFlow's runtime fields (width, selected,
// dragging, positionAbsolute…) are ignored so they never mark the flow dirty.
export const stripNode = (n: Node): Node => ({
  id: n.id,
  type: n.type,
  position: { x: Math.round(n.position?.x || 0), y: Math.round(n.position?.y || 0) },
  data: n.data,
});

export const stripEdge = (e: Edge): Edge => {
  const out: Edge = { id: e.id, source: e.source, target: e.target };
  if (e.sourceHandle) out.sourceHandle = e.sourceHandle;
  if (e.targetHandle) out.targetHandle = e.targetHandle;
  return out;
};

export const serializeFlow = (name: string, nodes: Node[], edges: Edge[]) =>
  JSON.stringify({ name: name || '', nodes: nodes.map(stripNode), edges: edges.map(stripEdge) });

// ── Outputs of a node (for labels, validation, cloning) ──────────────────────
export type Output = { id: string | null; label: string; optional?: boolean };

const OPTION_KEYS: Record<string, { key: string; prefix: string }> = {
  buttons: { key: 'buttons', prefix: 'btn' },
  list: { key: 'rows', prefix: 'row' },
  switch: { key: 'cases', prefix: 'case' },
  randomSplit: { key: 'branches', prefix: 'br' },
};

const SWITCH_OPS: Record<string, string> = {
  equals: '=',
  contains: 'contains',
  starts_with: 'starts with',
  ends_with: 'ends with',
  greater_than: '>',
  less_than: '<',
  is_empty: 'is empty',
};

const INPUT_TYPES = new Set(['inputName', 'inputEmail', 'inputPhone', 'inputNumber', 'inputDate']);
export const isInputType = (t?: string) => INPUT_TYPES.has(String(t || ''));

export function outputsOf(n: Node): Output[] {
  const d: any = n.data || {};
  switch (n.type) {
    case 'buttons':
      return [...(d.buttons || []).filter((b: any) => b?.id).map((b: any) => ({ id: b.id, label: b.title || 'Button' })), { id: 'invalid', label: 'No match', optional: true }];
    case 'list':
      return [...(d.rows || []).filter((r: any) => r?.id).map((r: any) => ({ id: r.id, label: r.title || 'Option' })), { id: 'invalid', label: 'No match', optional: true }];
    case 'switch':
      return [
        ...(d.cases || []).filter((c: any) => c?.id).map((c: any) => ({
          id: c.id,
          label: `${SWITCH_OPS[c.matchType] || '='}${c.matchType === 'is_empty' ? '' : ` ${c.value || '…'}`}`,
        })),
        { id: 'default', label: 'Default', optional: true },
      ];
    case 'randomSplit':
      return (d.branches || []).filter((b: any) => b?.id).map((b: any) => ({ id: b.id, label: b.label || 'Branch' }));
    case 'condition':
      return [
        { id: 'a', label: 'Match' },
        { id: 'b', label: 'Else', optional: true },
      ];
    case 'end':
      return [];
    default:
      if (isInputType(n.type)) {
        return [
          { id: 'valid', label: 'Valid' },
          { id: 'invalid', label: 'Invalid', optional: true },
        ];
      }
      return [{ id: null, label: '' }];
  }
}

export function handleLabel(n: Node | undefined, handleId?: string | null): string {
  if (!n || !handleId) return '';
  return outputsOf(n).find((o) => o.id === handleId)?.label || '';
}

// ── Clone (duplicate / paste) ────────────────────────────────────────────────
// Option ids double as source-handle ids, so copies get fresh ids and the
// edges inside the copied group are re-pointed at the new handles.
export function cloneNodes(src: Node[], srcEdges: Edge[], offset = { x: 40, y: 40 }) {
  const idMap = new Map<string, string>();
  const handleMap = new Map<string, Map<string, string>>();

  const nodes: Node[] = src
    .filter((n) => !isInitial(n))
    .map((n) => {
      const newId = `${n.type}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      idMap.set(n.id, newId);
      const data = JSON.parse(JSON.stringify(n.data || {}));
      const opt = OPTION_KEYS[String(n.type)];
      if (opt && Array.isArray(data[opt.key])) {
        const hm = new Map<string, string>();
        data[opt.key] = data[opt.key].map((o: any) => {
          const nid = uid(opt.prefix);
          if (o?.id) hm.set(o.id, nid);
          return { ...o, id: nid };
        });
        handleMap.set(n.id, hm);
      }
      return {
        id: newId,
        type: n.type,
        position: { x: (n.position?.x || 0) + offset.x, y: (n.position?.y || 0) + offset.y },
        data,
        selected: true,
      } as Node;
    });

  const edges: Edge[] = srcEdges
    .filter((e) => idMap.has(e.source) && idMap.has(e.target))
    .map((e) => {
      const source = idMap.get(e.source)!;
      const target = idMap.get(e.target)!;
      const sourceHandle = e.sourceHandle ? handleMap.get(e.source)?.get(e.sourceHandle) || e.sourceHandle : null;
      return { id: `edge-${source}-${sourceHandle || 'out'}-${target}`, source, target, sourceHandle } as Edge;
    });

  return { nodes, edges };
}

// ── Validation ───────────────────────────────────────────────────────────────
export type Issue = { id: string; nodeId?: string; level: 'error' | 'warning'; text: string };

const blank = (v: any) => !String(v ?? '').trim();
// Node types the live engine does not execute (flow silently stops there).
export const UNSUPPORTED_TYPES = new Set(['question', 'action', 'aiTransfer']);

export function validateFlow(nodes: Node[], edges: Edge[], labelOf: (n: Node) => string): Issue[] {
  const issues: Issue[] = [];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out = (id: string) => edges.filter((e) => e.source === id && byId.has(e.target));
  const add = (level: Issue['level'], text: string, nodeId?: string) =>
    issues.push({ id: `${level}-${nodeId || 'flow'}-${issues.length}`, nodeId, level, text });

  const start = nodes.find(isInitial);
  if (!start) {
    add('error', 'The flow has no Start node.');
    return issues;
  }
  if (out(start.id).length === 0) add('error', 'Start is not connected to a first step.', start.id);
  if (start.data?.triggerType === 'keyword' && blank(start.data?.keywords)) {
    add('error', 'Start is set to keywords, but no keywords are entered.', start.id);
  }

  // Reachability from Start.
  const reach = new Set<string>([start.id]);
  const queue = [start.id];
  while (queue.length) {
    const id = queue.shift()!;
    for (const e of out(id)) {
      if (!reach.has(e.target)) {
        reach.add(e.target);
        queue.push(e.target);
      }
    }
  }

  for (const n of nodes) {
    if (isInitial(n)) continue;
    const d: any = n.data || {};
    const name = `“${labelOf(n)}”`;
    if (!reach.has(n.id)) add('warning', `${name} can't be reached from Start.`, n.id);

    if (UNSUPPORTED_TYPES.has(String(n.type))) {
      add('error', `${name} isn't run by the live chatbot engine, so the flow stops here. Replace it (e.g. Ask Name/Number, Buttons or a Send Message + Response Saver).`, n.id);
      continue;
    }

    switch (n.type) {
      case 'message':
        if (blank(d.message)) add('error', `${name} has no message text.`, n.id);
        break;
      case 'buttons':
      case 'list': {
        const opts = (n.type === 'buttons' ? d.buttons : d.rows) || [];
        if (blank(d.body)) add('error', `${name} has no message text.`, n.id);
        if (!opts.some((o: any) => !blank(o?.title))) add('error', `${name} needs at least one option.`, n.id);
        const titles = opts.map((o: any) => String(o?.title || '').trim().toLowerCase()).filter(Boolean);
        if (new Set(titles).size !== titles.length) add('warning', `${name} has two options with the same title.`, n.id);
        break;
      }
      case 'media':
        if (blank(d.url)) add('error', `${name} has no media file or URL.`, n.id);
        break;
      case 'waTemplate':
        if (blank(d.templateName) && blank(d.templateId)) add('error', `${name} has no template selected.`, n.id);
        break;
      case 'waForm':
        if (blank(d.formId) && blank(d.formName)) add('error', `${name} has no form selected.`, n.id);
        break;
      case 'condition':
        if (blank(d.conditionValue) && !(d.conditions || []).length) add('warning', `${name} has no value to compare, so it never matches.`, n.id);
        break;
      case 'switch':
        if (!(d.cases || []).length) add('warning', `${name} has no cases.`, n.id);
        break;
      case 'httpRequest':
        if (blank(d.url)) add('error', `${name} has no URL.`, n.id);
        break;
      default:
        if (isInputType(n.type) && blank(d.question)) add('warning', `${name} has no question text; a default one is used.`, n.id);
    }

    // Unconnected required outputs.
    for (const o of outputsOf(n)) {
      if (o.optional) continue;
      const connected = o.id === null ? out(n.id).length > 0 : out(n.id).some((e) => e.sourceHandle === o.id);
      if (!connected && n.type !== 'end') {
        if (o.id === null) {
          // A dead end is fine for the last step, just say so softly.
          if (reach.has(n.id) && n.type !== 'resetSession') {
            add('warning', `${name} has no next step; the conversation stops there. Add an End node to make that explicit.`, n.id);
          }
        } else {
          add('warning', `${name}: output “${o.label}” isn't connected.`, n.id);
        }
      }
    }
  }
  return issues;
}

// ── Tidy layout (left → right layers from Start) ────────────────────────────
export function tidyLayout(nodes: Node[], edges: Edge[]): Node[] {
  const start = nodes.find(isInitial);
  if (!start) return nodes;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const depth = new Map<string, number>([[start.id, 0]]);
  const order: string[] = [start.id];
  const queue = [start.id];
  while (queue.length) {
    const id = queue.shift()!;
    const node = byId.get(id)!;
    // Children in the order of the node's outputs, so branches stack top→bottom.
    const outs = outputsOf(node).map((o) => o.id);
    const kids = edges
      .filter((e) => e.source === id && byId.has(e.target))
      .sort((a, b) => outs.indexOf(a.sourceHandle || null) - outs.indexOf(b.sourceHandle || null));
    for (const e of kids) {
      if (!depth.has(e.target)) {
        depth.set(e.target, (depth.get(id) || 0) + 1);
        order.push(e.target);
        queue.push(e.target);
      }
    }
  }
  const maxDepth = Math.max(0, ...depth.values());
  for (const n of nodes) {
    if (!depth.has(n.id)) {
      depth.set(n.id, maxDepth + 1);
      order.push(n.id);
    }
  }

  const COL = 340;
  const GAP = 48;
  const colY = new Map<number, number>();
  const pos = new Map<string, { x: number; y: number }>();
  for (const id of order) {
    const n = byId.get(id)!;
    const d = depth.get(id) || 0;
    const y = colY.get(d) || 0;
    pos.set(id, { x: d * COL, y });
    colY.set(d, y + (n.height || 140) + GAP);
  }
  // Centre each column vertically.
  const tallest = Math.max(...colY.values());
  return nodes.map((n) => {
    const p = pos.get(n.id)!;
    const d = depth.get(n.id) || 0;
    const shift = (tallest - (colY.get(d) || 0)) / 2;
    return { ...n, position: { x: p.x, y: p.y + shift } };
  });
}

// ── Variables available for {{…}} insertion ─────────────────────────────────
export function collectVariables(nodes: Node[]): string[] {
  const set = new Set<string>(['senderName', 'senderMobile', 'senderMessage']);
  for (const n of nodes) {
    const d: any = n.data || {};
    if (d.variableName) set.add(String(d.variableName));
    if (Array.isArray(d.variables)) {
      for (const v of d.variables) {
        const name = typeof v === 'string' ? v.replace(/[{}]/g, '') : v?.varName;
        if (name) set.add(String(name));
      }
    }
  }
  return [...set].filter((v) => /^[\w.]+$/.test(v));
}
