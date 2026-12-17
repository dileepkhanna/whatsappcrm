import type { Edge, Node } from 'reactflow';
import { isInitial, isInputType, UNSUPPORTED_TYPES } from './flowUtils';

// Client-side flow simulator. It follows the same routing rules as the live
// engine (automation/automation.js, automation/functions.js, automation/nodes.js):
// start at the Start node's first edge, run "instant" nodes with the incoming
// text, stop at nodes that wait for a reply, and pick edges by sourceHandle.
// Side-effect nodes (HTTP, email, sheets, labels, agents…) are NOT executed.

export type SimOption = { id: string; title: string; description?: string };
export type SimMsg = {
  id: string;
  from: 'bot' | 'user' | 'system';
  kind: 'text' | 'buttons' | 'list' | 'media' | 'template' | 'note' | 'warn';
  text?: string;
  header?: string;
  footer?: string;
  options?: SimOption[];
  buttonText?: string;
  mediaType?: string;
  url?: string;
  nodeId?: string;
};

export type SimState = {
  status: 'idle' | 'waiting' | 'ended' | 'stopped';
  awaiting: { nodeId: string; kind: 'options' | 'input' | 'saver'; retries: number } | null;
  variables: Record<string, string>;
  currentNodeId: string | null;
  path: string[]; // node ids visited in this run (for canvas highlight)
  edgePath: string[]; // edge ids taken
};

export const initialSimState = (): SimState => ({
  status: 'idle',
  awaiting: null,
  variables: { senderName: 'Test User', senderMobile: '919999999999' },
  currentNodeId: null,
  path: [],
  edgePath: [],
});

let seq = 0;
const mid = () => `m${Date.now().toString(36)}${seq++}`;

const norm = (v: any) =>
  String(v ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const cleanVar = (v: any) => String(v || '').trim().replace(/[^a-zA-Z0-9_]/g, '_');

export function resolveVars(text: any, vars: Record<string, string>) {
  return String(text ?? '').replace(/\{\{\{?\s*([\w.]+)\s*\}?\}\}/g, (m, name) =>
    vars[name] !== undefined && vars[name] !== '' ? String(vars[name]) : m,
  );
}

// ── Engine helpers (mirrors automation/nodes.js) ─────────────────────────────
function edgeFrom(edges: Edge[], nodeId: string, handleId?: string | null) {
  const out = edges.filter((e) => e.source === nodeId);
  if (handleId === undefined || handleId === null) return out.find((e) => !e.sourceHandle) || out[0] || null;
  return out.find((e) => e.sourceHandle === handleId) || null;
}

const LIMITS = { maxButtons: 3, maxRows: 10, buttonTitle: 20, rowTitle: 24 };

function buildOptions(kind: 'buttons' | 'list', d: any, vars: Record<string, string>): SimOption[] {
  const raw = (kind === 'buttons' ? d.buttons : d.rows) || [];
  const limit = kind === 'buttons' ? LIMITS.maxButtons : LIMITS.maxRows;
  const max = kind === 'buttons' ? LIMITS.buttonTitle : LIMITS.rowTitle;
  return raw
    .filter((o: any) => o && String(o.title || '').trim())
    .slice(0, limit)
    .map((o: any, i: number) => ({
      id: String(o.id || `opt_${i + 1}`),
      title: resolveVars(o.title, vars).slice(0, max),
      description: o.description ? resolveVars(o.description, vars) : '',
    }));
}

export function matchOption(options: SimOption[], reply: string) {
  const r = norm(reply);
  if (!r) return null;
  const exact = options.find((o) => norm(o.title) === r);
  if (exact) return exact;
  const num = r.match(/^(?:option\s*)?(\d{1,2})[.)]?$/);
  if (num && options[parseInt(num[1], 10) - 1]) return options[parseInt(num[1], 10) - 1];
  const partial = options.filter((o) => norm(o.title).length >= 2 && (r.includes(norm(o.title)) || norm(o.title).includes(r)));
  return partial.length === 1 ? partial[0] : null;
}

const pad2 = (n: number) => String(n).padStart(2, '0');
function parseDate(t: string) {
  let y, m, d;
  let mt = t.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (mt) [d, m, y] = [+mt[1], +mt[2], +mt[3]];
  else if ((mt = t.match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/))) [y, m, d] = [+mt[1], +mt[2], +mt[3]];
  else return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return { y, m, d, date: dt };
}

const INPUT_KIND: Record<string, string> = { inputName: 'name', inputEmail: 'email', inputPhone: 'phone', inputNumber: 'number', inputDate: 'date' };

export function validateInput(kind: string, raw: string, d: any = {}): { ok: boolean; value?: string } {
  const text = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return { ok: false };
  switch (kind) {
    case 'name':
      return /^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,59}$/u.test(text) ? { ok: true, value: text } : { ok: false };
    case 'email': {
      const v = text.toLowerCase();
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? { ok: true, value: v } : { ok: false };
    }
    case 'phone': {
      let digits = text.replace(/[^\d]/g, '');
      const cc = String(d.defaultCountryCode || '').replace(/[^\d]/g, '');
      if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
      if (cc && digits.length === 10) digits = cc + digits;
      return digits.length >= 10 && digits.length <= 15 ? { ok: true, value: digits } : { ok: false };
    }
    case 'number': {
      const t = text.replace(/,/g, '').replace(/^₹\s*/, '');
      if (!/^-?\d+(\.\d+)?$/.test(t)) return { ok: false };
      const n = Number(t);
      const min = d.min === '' || d.min == null ? null : Number(d.min);
      const max = d.max === '' || d.max == null ? null : Number(d.max);
      if (min !== null && Number.isFinite(min) && n < min) return { ok: false };
      if (max !== null && Number.isFinite(max) && n > max) return { ok: false };
      return { ok: true, value: t };
    }
    case 'date': {
      const p = parseDate(text);
      if (!p) return { ok: false };
      const now = new Date();
      const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      if (d.dateRule === 'future' && p.date.getTime() < today) return { ok: false };
      if (d.dateRule === 'past' && p.date.getTime() > today) return { ok: false };
      return { ok: true, value: d.dateFormat === 'YYYY-MM-DD' ? `${p.y}-${pad2(p.m)}-${pad2(p.d)}` : `${pad2(p.d)}/${pad2(p.m)}/${p.y}` };
    }
    default:
      return { ok: true, value: text };
  }
}

function caseMatches(matchType: string, text: string, value: string) {
  const t = norm(text);
  const v = norm(value);
  switch (matchType) {
    case 'contains':
      return v !== '' && t.includes(v);
    case 'starts_with':
      return v !== '' && t.startsWith(v);
    case 'ends_with':
      return v !== '' && t.endsWith(v);
    case 'greater_than':
    case 'less_than': {
      const a = Number(String(text).replace(/,/g, ''));
      const b = Number(String(value).replace(/,/g, ''));
      if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
      return matchType === 'greater_than' ? a > b : a < b;
    }
    case 'is_empty':
      return t === '';
    default:
      return t === v;
  }
}

function keywordMatches(d: any, text: string) {
  const kws = String(d?.keywords || '')
    .split(',')
    .map(norm)
    .filter(Boolean);
  if (!kws.length) return true;
  const t = norm(text);
  if (!t) return false;
  return d?.keywordMatch === 'contains' ? kws.some((k) => t.includes(k)) : kws.some((k) => t === k);
}

const DEFAULT_QUESTIONS: Record<string, string> = {
  name: 'Please type your full name.',
  email: 'Please type your email address.',
  phone: 'Please type your mobile number.',
  number: 'Please type a number.',
  date: 'Please type the date (DD/MM/YYYY).',
};
const DEFAULT_ERRORS: Record<string, string> = {
  name: "That doesn't look like a name. Please try again.",
  email: "That doesn't look like a valid email. Please try again.",
  phone: "That doesn't look like a valid phone number. Please try again.",
  number: 'Please type a valid number.',
  date: 'Please type a valid date (DD/MM/YYYY).',
};

// ── Runner ───────────────────────────────────────────────────────────────────
type Ctx = { nodes: Node[]; edges: Edge[]; labelOf: (n: Node) => string };

function cloneState(s: SimState): SimState {
  return { ...s, variables: { ...s.variables }, path: [...s.path], edgePath: [...s.edgePath], awaiting: s.awaiting ? { ...s.awaiting } : null };
}

// Follow an edge: record it and return the target node id (or null).
function follow(ctx: Ctx, st: SimState, edge: Edge | null) {
  if (!edge) return null;
  if (!ctx.nodes.some((n) => n.id === edge.target)) return null;
  st.edgePath.push(edge.id);
  return edge.target;
}

function run(ctx: Ctx, st: SimState, startId: string | null, text: string, out: SimMsg[]) {
  const v = st.variables;
  const push = (m: Omit<SimMsg, 'id'>) => out.push({ id: mid(), ...m });
  const stopNoNext = (n: Node) => {
    st.status = 'stopped';
    st.currentNodeId = n.id;
    push({ from: 'system', kind: 'note', text: 'Nothing is connected after this step, so the conversation stops here.', nodeId: n.id });
  };

  let cur = startId;
  for (let steps = 0; cur && steps < 60; steps++) {
    const node = ctx.nodes.find((n) => n.id === cur);
    if (!node) break;
    st.currentNodeId = node.id;
    st.path.push(node.id);
    const d: any = node.data || {};
    const name = ctx.labelOf(node);
    const next = (handle?: string | null) => follow(ctx, st, edgeFrom(ctx.edges, node.id, handle));

    if (UNSUPPORTED_TYPES.has(String(node.type))) {
      st.status = 'stopped';
      push({ from: 'system', kind: 'warn', text: `“${name}” isn't run by the live chatbot engine, so a real conversation stops here.`, nodeId: node.id });
      return;
    }

    switch (node.type) {
      case 'message': {
        push({ from: 'bot', kind: 'text', text: resolveVars(d.message, v) || '(empty message)', nodeId: node.id });
        // The engine takes the first edge out of a message node.
        const e = ctx.edges.find((x) => x.source === node.id) || null;
        const target = e ? ctx.nodes.find((n) => n.id === e.target) : null;
        if (!target) return stopNoNext(node);
        st.edgePath.push(e!.id);
        if (target.type === 'responseSaver') {
          st.status = 'waiting';
          st.awaiting = { nodeId: target.id, kind: 'saver', retries: 0 };
          st.currentNodeId = target.id;
          return;
        }
        cur = target.id;
        continue;
      }
      case 'responseSaver': {
        const vn = cleanVar(d.variableName);
        if (vn) v[vn] = text;
        push({ from: 'system', kind: 'note', text: vn ? `Saved {{${vn}}} = "${text}"` : 'Response saved', nodeId: node.id });
        cur = next();
        if (!cur) return stopNoNext(node);
        continue;
      }
      case 'buttons':
      case 'list': {
        const kind = node.type as 'buttons' | 'list';
        push({
          from: 'bot',
          kind,
          text: resolveVars(d.body, v) || 'Please choose an option',
          header: d.header ? resolveVars(d.header, v) : '',
          footer: d.footer ? resolveVars(d.footer, v) : '',
          options: buildOptions(kind, d, v),
          buttonText: d.buttonText || 'View options',
          nodeId: node.id,
        });
        st.status = 'waiting';
        st.awaiting = { nodeId: node.id, kind: 'options', retries: 0 };
        return;
      }
      case 'condition': {
        const subject = d.variable?.active ? resolveVars(d.variable?.message, v) : text;
        const cmpText = resolveVars(subject, v).toLowerCase();
        const cmpVal = resolveVars(d.conditionValue ?? d.value ?? '', v).toLowerCase();
        const mt = String(d.matchType || 'Contains').toLowerCase();
        let matched = false;
        if (cmpVal) {
          if (mt.includes('exact')) matched = cmpText === cmpVal;
          else if (mt.includes('start')) matched = cmpText.startsWith(cmpVal);
          else if (mt.includes('end')) matched = cmpText.endsWith(cmpVal);
          else matched = cmpText.includes(cmpVal);
        }
        push({ from: 'system', kind: 'note', text: `${name}: "${subject}" ${matched ? 'matched' : 'did not match'} → ${matched ? 'Match' : 'Else'}`, nodeId: node.id });
        const outs = ctx.edges.filter((e) => e.source === node.id);
        const edge = matched
          ? outs.find((e) => e.sourceHandle === 'a') || null
          : outs.find((e) => e.sourceHandle === 'b') || outs.find((e) => e.sourceHandle === 'default') || outs.find((e) => !e.sourceHandle) || null;
        cur = follow(ctx, st, edge);
        if (!cur) return stopNoNext(node);
        continue;
      }
      case 'switch': {
        const vn = cleanVar(d.variable);
        const subject = d.source === 'variable' && vn ? String(v[vn] ?? '') : text;
        let edge: Edge | null = null;
        let label = 'Default';
        for (const c of d.cases || []) {
          if (c?.id && caseMatches(c.matchType, subject, resolveVars(c.value, v))) {
            edge = edgeFrom(ctx.edges, node.id, c.id);
            if (edge) {
              label = `${c.matchType} "${c.value ?? ''}"`;
              break;
            }
          }
        }
        if (!edge) edge = edgeFrom(ctx.edges, node.id, 'default') || edgeFrom(ctx.edges, node.id);
        push({ from: 'system', kind: 'note', text: `${name}: "${subject}" → ${label}`, nodeId: node.id });
        cur = follow(ctx, st, edge);
        if (!cur) return stopNoNext(node);
        continue;
      }
      case 'randomSplit': {
        const branches = (d.branches || []).filter((b: any) => b?.id && edgeFrom(ctx.edges, node.id, b.id));
        if (!branches.length) return stopNoNext(node);
        const weights = branches.map((b: any) => Math.max(0, Number(b.weight) || 0));
        const total = weights.reduce((a: number, b: number) => a + b, 0);
        let pick = branches[branches.length - 1];
        let r = Math.random() * (total || branches.length);
        for (let i = 0; i < branches.length; i++) {
          r -= total ? weights[i] : 1;
          if (r < 0) {
            pick = branches[i];
            break;
          }
        }
        const vn = cleanVar(d.variableName);
        if (vn) v[vn] = pick.label || pick.id;
        push({ from: 'system', kind: 'note', text: `${name} picked branch “${pick.label || pick.id}”`, nodeId: node.id });
        cur = next(pick.id);
        continue;
      }
      case 'delay':
        push({ from: 'system', kind: 'note', text: `Waits ${d.seconds || 5}s (skipped in test)`, nodeId: node.id });
        cur = next();
        if (!cur) return stopNoNext(node);
        continue;
      case 'media':
        push({ from: 'bot', kind: 'media', mediaType: d.mediaType || 'image', url: resolveVars(d.url, v), text: d.caption ? resolveVars(d.caption, v) : '', nodeId: node.id });
        cur = next();
        if (!cur) return stopNoNext(node);
        continue;
      case 'waTemplate':
        push({ from: 'bot', kind: 'template', text: d.templateName || 'Template', nodeId: node.id });
        cur = next();
        if (!cur) return stopNoNext(node);
        continue;
      case 'aiResponse': {
        if (d.sendReply !== false) push({ from: 'bot', kind: 'text', text: '🤖 (AI writes a reply here — not generated in test mode)', nodeId: node.id });
        const vn = cleanVar(d.variableName);
        if (vn) v[vn] = '[AI reply]';
        cur = next();
        if (!cur) return stopNoNext(node);
        continue;
      }
      case 'end':
        st.status = 'ended';
        st.awaiting = null;
        push({ from: 'system', kind: 'note', text: 'Flow ended. The next message starts it again.', nodeId: node.id });
        return;
      case 'resetSession':
        st.status = 'ended';
        st.awaiting = null;
        push({ from: 'system', kind: 'note', text: 'Session reset. The next message starts the flow again.', nodeId: node.id });
        return;
      default: {
        if (isInputType(node.type)) {
          const kind = INPUT_KIND[String(node.type)];
          push({ from: 'bot', kind: 'text', text: resolveVars(d.question, v) || DEFAULT_QUESTIONS[kind], nodeId: node.id });
          st.status = 'waiting';
          st.awaiting = { nodeId: node.id, kind: 'input', retries: 0 };
          return;
        }
        // Side-effect nodes: not executed in test, the flow continues.
        const detail =
          node.type === 'updateContact'
            ? ` (name: ${resolveVars(d.name, v) || '—'})`
            : node.type === 'waForm'
              ? ` (${d.formName || 'form'})`
              : '';
        push({ from: 'system', kind: 'note', text: `⚙ ${name}${detail} runs here — not executed in test mode.`, nodeId: node.id });
        cur = next();
        if (!cur) return stopNoNext(node);
      }
    }
  }
  if (cur) {
    st.status = 'stopped';
    push({ from: 'system', kind: 'warn', text: 'Stopped: the flow ran 60 steps without waiting for a reply (possible loop).' });
  }
}

// Send a customer message into the simulated conversation.
export function simSend(nodes: Node[], edges: Edge[], prev: SimState, text: string, labelOf: (n: Node) => string) {
  const ctx: Ctx = { nodes, edges, labelOf };
  const st = cloneState(prev);
  const out: SimMsg[] = [];
  st.variables.senderMessage = text;

  // Continue a waiting step.
  if (st.status === 'waiting' && st.awaiting) {
    const node = nodes.find((n) => n.id === st.awaiting!.nodeId);
    if (!node) {
      st.status = 'stopped';
      out.push({ id: mid(), from: 'system', kind: 'warn', text: 'The step this conversation was waiting on was deleted. Restart the test.' });
      return { state: st, msgs: out };
    }
    const d: any = node.data || {};
    const name = labelOf(node);

    if (st.awaiting.kind === 'saver') {
      st.awaiting = null;
      st.status = 'idle';
      run(ctx, st, node.id, text, out);
      return { state: st, msgs: out };
    }

    if (st.awaiting.kind === 'options') {
      const options = buildOptions(node.type as 'buttons' | 'list', d, st.variables);
      const opt = matchOption(options, text);
      if (opt) {
        const vn = cleanVar(d.variableName);
        if (vn) st.variables[vn] = opt.title;
        st.awaiting = null;
        st.status = 'idle';
        const target = follow(ctx, st, edgeFrom(edges, node.id, opt.id));
        if (!target) {
          st.status = 'stopped';
          out.push({ id: mid(), from: 'system', kind: 'warn', text: `${name}: option “${opt.title}” isn't connected to a next step.`, nodeId: node.id });
          return { state: st, msgs: out };
        }
        run(ctx, st, target, text, out);
        return { state: st, msgs: out };
      }
      st.awaiting.retries += 1;
      const max = Number.isFinite(Number(d.maxRetries)) ? Number(d.maxRetries) : 2;
      if (st.awaiting.retries > max) {
        const inv = follow(ctx, st, edgeFrom(edges, node.id, 'invalid'));
        if (inv) {
          st.awaiting = null;
          st.status = 'idle';
          run(ctx, st, inv, text, out);
          return { state: st, msgs: out };
        }
      }
      out.push({ id: mid(), from: 'bot', kind: 'text', text: resolveVars(d.invalidMessage, st.variables) || 'Please choose one of the options.', nodeId: node.id });
      return { state: st, msgs: out };
    }

    // Typed input
    const kind = INPUT_KIND[String(node.type)] || 'name';
    const res = validateInput(kind, text, d);
    if (res.ok) {
      const vn = cleanVar(d.variableName) || kind;
      st.variables[vn] = res.value || '';
      out.push({ id: mid(), from: 'system', kind: 'note', text: `Saved {{${vn}}} = "${res.value}"`, nodeId: node.id });
      st.awaiting = null;
      st.status = 'idle';
      const target = follow(ctx, st, edgeFrom(edges, node.id, 'valid') || edgeFrom(edges, node.id));
      if (!target) {
        st.status = 'stopped';
        out.push({ id: mid(), from: 'system', kind: 'note', text: 'Nothing is connected after this step, so the conversation stops here.', nodeId: node.id });
        return { state: st, msgs: out };
      }
      run(ctx, st, target, text, out);
      return { state: st, msgs: out };
    }
    st.awaiting.retries += 1;
    const max = Number.isFinite(Number(d.maxRetries)) ? Number(d.maxRetries) : 2;
    if (st.awaiting.retries > max) {
      const inv = follow(ctx, st, edgeFrom(edges, node.id, 'invalid'));
      if (inv) {
        st.awaiting = null;
        st.status = 'idle';
        run(ctx, st, inv, text, out);
        return { state: st, msgs: out };
      }
    }
    out.push({ id: mid(), from: 'bot', kind: 'text', text: resolveVars(d.errorMessage, st.variables) || DEFAULT_ERRORS[kind], nodeId: node.id });
    return { state: st, msgs: out };
  }

  // Start (or restart) the flow.
  const start = nodes.find(isInitial);
  st.path = [];
  st.edgePath = [];
  st.awaiting = null;
  if (!start) {
    st.status = 'stopped';
    out.push({ id: mid(), from: 'system', kind: 'warn', text: 'This flow has no Start node.' });
    return { state: st, msgs: out };
  }
  st.path.push(start.id);
  if (start.data?.triggerType === 'keyword' && !keywordMatches(start.data, text)) {
    st.status = 'idle';
    out.push({ id: mid(), from: 'system', kind: 'note', text: `This message doesn't match the start keywords (${start.data?.keywords || '—'}), so the flow wouldn't start.`, nodeId: start.id });
    return { state: st, msgs: out };
  }
  const first = follow(ctx, st, ctx.edges.find((e) => e.source === start.id) || null);
  if (!first) {
    st.status = 'stopped';
    out.push({ id: mid(), from: 'system', kind: 'warn', text: 'Start is not connected to a first step.', nodeId: start.id });
    return { state: st, msgs: out };
  }
  st.status = 'idle';
  run(ctx, st, first, text, out);
  return { state: st, msgs: out };
}
