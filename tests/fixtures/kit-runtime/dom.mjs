// SPDX-License-Identifier: MIT
// Just enough of a page to run the kit's loader and a few of its parts in Node: elements with attributes, classes,
// datasets and simple selectors, observers the test fires by hand, and a GSAP that writes down what it was asked.
// What only a real page shows (layout, WebGL, real tweens) is tested in a browser instead.

const kebab = (k) => 'data-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const matchOne = (el, sel) => {
  const m = /^([a-z0-9]+|\*)?((?:\[[^\]]+\]|\.[\w-]+)*)$/i.exec(sel.trim());
  if (!m) return false;
  if (m[1] && m[1] !== '*' && m[1].toLowerCase() !== el.tagName.toLowerCase()) return false;
  return (m[2].match(/\[[^\]]+\]|\.[\w-]+/g) || []).every((p) => {
    if (p[0] === '.') return el.classList.contains(p.slice(1));
    const [, name, value] = /^\[([\w-]+)(?:="?([^"\]]*)"?)?\]$/.exec(p);
    return el.hasAttribute(name) && (value === undefined || el.getAttribute(name) === value);
  });
};

export class El extends EventTarget {
  constructor(tag = 'div', attrs = {}, children = []) {
    super();
    this.tagName = tag.toUpperCase(); this.nodeType = 1; this.attrs = new Map(); this.children = []; this.parentElement = null;
    this.style = { setProperty(k, v) { this[k] = v; } }; this.rect = { left: 0, top: 0, width: 100, height: 40 };
    const el = this;
    this.classList = { list: new Set(), add(...c) { c.forEach((x) => this.list.add(x)); }, remove(...c) { c.forEach((x) => this.list.delete(x)); }, contains(c) { return this.list.has(c); },
      toggle(c, on = !this.list.has(c)) { on ? this.list.add(c) : this.list.delete(c); return on; } };
    this.dataset = new Proxy({}, {
      get: (_, k) => el.attrs.get(kebab(k)), has: (_, k) => el.attrs.has(kebab(k)),
      set: (_, k, v) => { el.setAttribute(kebab(k), v); return true; }, deleteProperty: (_, k) => { el.removeAttribute(kebab(k)); return true; },
    });
    for (const [k, v] of Object.entries(attrs)) this.setAttribute(k, v);
    this.append(...children);
  }
  setAttribute(k, v) { this.attrs.set(k, String(v)); for (const o of observers) if (o.target === this && (!o.filter || o.filter.includes(k))) queueMicrotask(() => o.fn([{ attributeName: k }])); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  hasAttribute(k) { return this.attrs.has(k); }
  removeAttribute(k) { this.attrs.delete(k); for (const o of observers) if (o.target === this && (!o.filter || o.filter.includes(k))) queueMicrotask(() => o.fn([{ attributeName: k }])); }
  get src() { return this.getAttribute('src') || ''; } set src(v) { this.setAttribute('src', v); }
  get content() { return this.getAttribute('content') || ''; }
  get isConnected() { let n = this; while (n.parentElement) n = n.parentElement; return n === document.documentElement; }
  append(...n) { for (const c of n) { if (typeof c === 'string') { this.textContent = c; continue; } c.remove(); c.parentElement = this; this.children.push(c); } }
  prepend(...n) { this.append(...n); }
  appendChild(c) { this.append(c); if (c.tagName === 'SCRIPT' && document.onscript) document.onscript(c); return c; }
  replaceChildren(...n) { [...this.children].forEach((c) => c.remove()); this.append(...n); }
  remove() { if (!this.parentElement) return; this.parentElement.children = this.parentElement.children.filter((c) => c !== this); this.parentElement = null; }
  contains(n) { for (let e = n; e; e = e.parentElement) if (e === this) return true; return false; }
  matches(sel) { return sel.split(',').some((s) => matchOne(this, s)); }
  closest(sel) { for (let e = this; e; e = e.parentElement) if (e.matches(sel)) return e; return null; }
  querySelectorAll(sel) { const out = []; const walk = (n) => n.children.forEach((c) => { if (c.matches(sel)) out.push(c); walk(c); }); walk(this); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  getClientRects() { return [this.getBoundingClientRect()]; }
  getBoundingClientRect() { const r = this.rect; return { ...r, right: r.left + r.width, bottom: r.top + r.height }; }
}

const observers = [];
export const env = { reduced: false, css: {}, seen: new Map() };
export const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

// Puts the page on globalThis. Returns <body>; env.css is what getComputedStyle answers, env.reduced the system setting.
export function page({ scripts = [], metas = {}, attrs = {} } = {}) {
  const head = new El('head'), body = new El('body'), html = new El('html', attrs, [head, body]);
  const document = new EventTarget();
  Object.assign(document, { documentElement: html, head, body, baseURI: 'http://site.test/', readyState: 'complete', scripts: [],
    querySelector: (s) => html.querySelector(s), querySelectorAll: (s) => html.querySelectorAll(s), createElement: (t) => new El(t), contains: (n) => n === document || html.contains(n) });
  document.onscript = (s) => document.scripts.push(s);
  for (const src of scripts) head.append(new El('script', { type: 'module', src }));
  for (const [name, content] of Object.entries(metas)) head.append(new El('meta', { name, content }));
  const media = new EventTarget();
  const bus = new EventTarget();
  globalThis.window = globalThis;
  Object.assign(globalThis, {
    document, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 3,
    addEventListener: bus.addEventListener.bind(bus), removeEventListener: bus.removeEventListener.bind(bus), dispatchEvent: bus.dispatchEvent.bind(bus),
    matchMedia: (q) => ({ get matches() { return q.includes('prefers-reduced-motion: reduce') ? env.reduced : q.includes('hover: hover'); }, addEventListener: media.addEventListener.bind(media), removeEventListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: (n) => env.css[n] || '', position: 'static' }),
    CustomEvent: globalThis.CustomEvent || class extends Event { constructor(t, o = {}) { super(t); this.detail = o.detail; } },
    MutationObserver: class { constructor(fn) { this.fn = fn; } observe(target, { attributeFilter } = {}) { observers.push({ target, fn: this.fn, filter: attributeFilter }); } disconnect() { const i = observers.findIndex((o) => o.fn === this.fn); if (i >= 0) observers.splice(i, 1); } },
    IntersectionObserver: class { constructor(fn) { this.fn = fn; } observe(el) { env.seen.set(el, (v) => this.fn([{ isIntersecting: v, target: el }])); } disconnect() { for (const [el] of env.seen) env.seen.delete(el); } },
    ResizeObserver: class { observe() {} disconnect() {} },
  });
  return body;
}

// A GSAP that only writes down: calls holds { kind, target, vars } and every tween knows whether it was killed or paused.
export function fakeGsap() {
  const calls = [], tickers = new Set(), tweens = [];
  const tween = (kind, targets, vars) => {
    const list = [].concat(targets);
    const t = { kind, vars, killed: false, held: !!(vars && vars.paused), parent: {}, targets: () => list, repeat: () => (vars && vars.repeat) || 0,
      kill() { this.killed = true; this.parent = null; }, pause() { this.held = true; }, play() { this.held = false; }, resume() { this.held = false; }, paused(v) { if (v === undefined) return this.held; this.held = v; return this; } };
    calls.push(t); tweens.push(t);
    return t;
  };
  return {
    calls, tickers, lag: null,
    registerPlugin() {}, set: (t, vars) => calls.push({ kind: 'set', targets: () => [].concat(t), vars }),
    to: (t, v) => tween('to', t, v), from: (t, v) => tween('from', t, v), fromTo: (t, a, v) => tween('fromTo', t, v),
    quickTo(t, p, v) { const q = tween('quickTo', t, v); const f = (x) => { q.value = x; }; f.tween = q; return f; },
    killTweensOf(list) { const all = [].concat(list); tweens.forEach((t) => { if (t.targets().some((n) => all.includes(n))) t.kill(); }); },
    globalTimeline: { getChildren: () => tweens.filter((t) => !t.killed) },
    ticker: { add: (f) => tickers.add(f), remove: (f) => tickers.delete(f), lagSmoothing(...a) { this.lag = a; } },
  };
}
export const fakeScrollTrigger = () => ({ batches: [], update() {}, sort() {}, refresh() {},
  create: (v) => ({ ...v, kill() {} }), batch(items, vars) { const t = { kill() { this.killed = true; } }; this.batches.push({ items, vars, t }); return [t]; } });
