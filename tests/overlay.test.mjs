import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

class MockNode {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.attributes = new Map();
    this.listeners = new Map();
    this.className = '';
    this.id = '';
    this._textContent = '';
    this.dataset = {};
    this.classList = {
      _set: new Set(),
      contains(k) { return this._set.has(k); },
      add(k) { this._set.add(k); },
    };
    this.shadowRoot = null;
    this.isConnected = false;
  }
  get textContent() {
    if (this.children.length === 0) return this._textContent;
    return this._textContent + this.children.map((c) => c.textContent).join(' ');
  }
  set textContent(v) {
    this._textContent = String(v);
    if (v === '') this.children = [];
  }
  setAttribute(k, v) { this.attributes.set(k, String(v)); }
  getAttribute(k) { return this.attributes.get(k) ?? null; }
  addEventListener(evt, fn) {
    const arr = this.listeners.get(evt) || [];
    arr.push(fn);
    this.listeners.set(evt, arr);
  }
  dispatchEvent(evt) {
    for (const fn of this.listeners.get(evt) || []) fn({ target: this });
  }
  append(...nodes) {
    for (const n of nodes) {
      n.parentNode = this;
      n.isConnected = true;
      this.children.push(n);
    }
  }
  prepend(n) {
    n.parentNode = this;
    n.isConnected = true;
    this.children.unshift(n);
  }
  insertAdjacentElement(pos, n) {
    if (pos === 'afterend' && this.parentNode) {
      const idx = this.parentNode.children.indexOf(this);
      n.parentNode = this.parentNode;
      n.isConnected = true;
      this.parentNode.children.splice(idx + 1, 0, n);
    }
  }
  remove() {
    if (this.parentNode) {
      this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
      this.parentNode = null;
    }
    this.isConnected = false;
  }
  closest(sel) {
    let cur = this;
    while (cur) {
      if (cur.tagName === sel.toUpperCase()) return cur;
      cur = cur.parentNode;
    }
    return null;
  }
  querySelectorAll(sel) {
    const tags = sel.split(',').map((s) => s.trim().toUpperCase());
    const out = [];
    const walk = (node) => {
      for (const c of node.children) {
        if (tags.includes(c.tagName)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  attachShadow() {
    this.shadowRoot = new MockNode('#shadow-root');
    this.shadowRoot.adoptedStyleSheets = [];
    return this.shadowRoot;
  }
}

function buildMockEnv(urlString, headingText, configResponse) {
  const rootHtml = new MockNode('html');
  const head = new MockNode('head');
  const titleNode = new MockNode('title');
  titleNode.textContent = headingText;
  head.append(titleNode);

  const body = new MockNode('body');
  const main = new MockNode('main');
  const header = new MockNode('header');
  const h1 = new MockNode('h1');
  h1.textContent = headingText;
  header.append(h1);
  main.append(header);
  body.append(main);
  rootHtml.append(head, body);

  const findById = (node, id) => {
    if (node.id === id) return node;
    for (const c of node.children) {
      const hit = findById(c, id);
      if (hit) return hit;
    }
    return null;
  };

  let fetchedUrl = null;
  const mockDocument = {
    documentElement: rootHtml,
    head,
    body,
    title: headingText,
    createElement: (tag) => new MockNode(tag),
    getElementById: (id) => findById(rootHtml, id),
    querySelector: (sel) => {
      if (sel === 'main h1' || sel === 'h1') return h1;
      if (sel === 'main') return main;
      if (sel === 'head > title') return titleNode;
      return null;
    },
  };

  const mockWindow = {
    location: new URL(urlString),
    requestAnimationFrame: (cb) => { cb(); return 1; },
    setTimeout,
    clearTimeout,
    addEventListener: () => {},
    matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
  };

  const sandbox = {
    window: mockWindow,
    document: mockDocument,
    URL,
    URLSearchParams,
    AbortController,
    CSSStyleSheet: class { replaceSync(css) { this.css = css; } },
    MutationObserver: class { observe() {} disconnect() {} },
    fetch: async (url) => {
      fetchedUrl = url;
      if (!configResponse) return { ok: false, status: 404 };
      return { ok: true, json: async () => configResponse };
    },
  };

  return { sandbox, mockDocument, getFetchedUrl: () => fetchedUrl };
}

test('content.js mounts isolated Shadow DOM bar on HF model page, updates from config.json, and dismisses cleanly', async () => {
  const contentJs = fs.readFileSync(path.join(ROOT, 'content.js'), 'utf8');
  const { sandbox, mockDocument, getFetchedUrl } = buildMockEnv(
    'https://huggingface.co/Qwen/Qwen2.5-Coder-32B-Instruct',
    'Qwen/Qwen2.5-Coder-32B-Instruct',
    { num_hidden_layers: 64, num_attention_heads: 40, num_key_value_heads: 8, hidden_size: 5120 },
  );

  vm.runInNewContext(contentJs, sandbox);
  await new Promise((r) => setTimeout(r, 25));

  assert.equal(getFetchedUrl(), 'https://huggingface.co/Qwen/Qwen2.5-Coder-32B-Instruct/raw/main/config.json');
  const host = mockDocument.getElementById('nodebudget-vram-bar-host');
  assert.ok(host && host.shadowRoot, 'bar should mount inside isolated Shadow DOM');
  const text = host.shadowRoot.textContent;
  assert.match(text, /Est\. VRAM \(32k Q8 KV\):/);
  assert.match(text, /25\.5 GB/);
  assert.match(text, /Exact KV/);
  assert.match(text, /M4 Pro 48G:/);
  assert.match(text, /Strix Halo 128G:/);
  assert.match(text, /Full Break-Even & Ollama Flags/);

  const closeBtn = host.shadowRoot.querySelectorAll('button').find((b) => b.className === 'nb-close');
  assert.ok(closeBtn);
  closeBtn.dispatchEvent('click');
  assert.equal(mockDocument.getElementById('nodebudget-vram-bar-host'), null);
});

test('content.js skips Hugging Face /spaces/* and falls back silently on 404 config.json', async () => {
  const contentJs = fs.readFileSync(path.join(ROOT, 'content.js'), 'utf8');

  const spacesEnv = buildMockEnv('https://huggingface.co/spaces/Qwen/Qwen3-Demo', 'Qwen3-Demo', null);
  vm.runInNewContext(contentJs, spacesEnv.sandbox);
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(spacesEnv.mockDocument.getElementById('nodebudget-vram-bar-host'), null);
  assert.equal(spacesEnv.getFetchedUrl(), null);

  const gatedEnv = buildMockEnv('https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct', 'Llama-3.3-70B-Instruct', null);
  vm.runInNewContext(contentJs, gatedEnv.sandbox);
  await new Promise((r) => setTimeout(r, 25));
  const host = gatedEnv.mockDocument.getElementById('nodebudget-vram-bar-host');
  assert.ok(host, 'bar should remain visible with fallback heuristic KV on gated/404 config.json');
  assert.match(host.shadowRoot.textContent, /OOM/);
  assert.match(host.shadowRoot.textContent, /PASS/);
});
