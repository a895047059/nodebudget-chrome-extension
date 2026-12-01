import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const encoder = new TextEncoder();

function buildMinimalGgufV3() {
  const parts = [];
  const pushU32 = (v) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v, true); parts.push(b); };
  const pushU64 = (v) => { const b = new Uint8Array(8); new DataView(b.buffer).setUint32(0, v, true); parts.push(b); };
  const pushStr = (s) => { const raw = encoder.encode(s); pushU64(raw.byteLength); parts.push(raw); };
  const kvs = [
    ['general.architecture', 8, 'qwen2'],
    ['general.size_label', 8, '7B'],
    ['qwen2.block_count', 4, 28],
    ['qwen2.embedding_length', 4, 3584],
    ['qwen2.attention.head_count', 4, 28],
    ['qwen2.attention.head_count_kv', 4, 4],
    ['qwen2.context_length', 4, 32768],
  ];
  parts.push(encoder.encode('GGUF'));
  pushU32(3);
  pushU64(339);
  pushU64(kvs.length);
  for (const [k, t, v] of kvs) {
    pushStr(k);
    pushU32(t);
    if (t === 4) pushU32(v);
    else pushStr(v);
  }
  const len = parts.reduce((s, c) => s + c.byteLength, 0);
  const out = new Uint8Array(len);
  let off = 0;
  for (const c of parts) { out.set(c, off); off += c.byteLength; }
  return out.buffer;
}

class MockNode {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.attributes = new Map();
    this.listeners = new Map();
    this.className = '';
    this.id = '';
    this.value = '';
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
  removeAttribute(k) { this.attributes.delete(k); }
  addEventListener(evt, fn) {
    const arr = this.listeners.get(evt) || [];
    arr.push(fn);
    this.listeners.set(evt, arr);
  }
  dispatchEvent(evt) {
    for (const fn of this.listeners.get(evt) || []) {
      fn({ target: this, preventDefault: () => {}, stopPropagation: () => {} });
    }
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
  querySelector(sel) {
    return this.querySelectorAll(sel)[0] || null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (node) => {
      for (const c of node.children) {
        if (sel === '.nb-gguf-row-host') {
          if (c.className === 'nb-gguf-row-host') out.push(c);
        } else if (sel === 'li a[href]') {
          if (c.tagName === 'A' && c.getAttribute('href') && c.closest('LI')) out.push(c);
        } else {
          const tags = sel.split(',').map((s) => s.trim().toUpperCase());
          if (tags.includes(c.tagName)) out.push(c);
        }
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

function buildMockEnv(urlString, headingText, { treeFiles = [], fetchHandler = null } = {}) {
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

  if (treeFiles.length > 0) {
    const ul = new MockNode('ul');
    for (const f of treeFiles) {
      const li = new MockNode('li');
      const div = new MockNode('div');
      const a = new MockNode('a');
      a.setAttribute('href', f.href);
      a.textContent = f.label;
      div.append(a);
      li.append(div);
      ul.append(li);
    }
    main.append(ul);
  }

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

  const storageState = {};
  const storageListeners = [];
  let copiedText = '';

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
    querySelectorAll: (sel) => rootHtml.querySelectorAll(sel),
    addEventListener: () => {},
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
    navigator: {
      clipboard: {
        writeText: async (txt) => { copiedText = txt; },
      },
    },
    chrome: {
      storage: {
        local: {
          get: async (k) => ({ [k]: storageState[k] }),
          set: async (obj) => {
            const changes = {};
            for (const [k, v] of Object.entries(obj)) {
              changes[k] = { oldValue: storageState[k], newValue: v };
              storageState[k] = v;
            }
            for (const fn of storageListeners) fn(changes, 'local');
          },
        },
        onChanged: {
          addListener: (fn) => storageListeners.push(fn),
          removeListener: () => {},
        },
      },
    },
    URL,
    URLSearchParams,
    AbortController,
    TextDecoder,
    DataView,
    Uint8Array,
    setTimeout,
    clearTimeout,
    CSSStyleSheet: class { replaceSync(css) { this.css = css; } },
    MutationObserver: class { observe() {} disconnect() {} },
    fetch: fetchHandler || (async () => ({ ok: false, status: 404 })),
  };

  return { sandbox, mockDocument, storageState, getCopiedText: () => copiedText };
}

test('content.js renders Top Bar + inline /tree/main GGUF badges, persists rig changes, copies commands, and dismisses cleanly', async () => {
  const contentJs = fs.readFileSync(path.join(ROOT, 'content.js'), 'utf8');
  const ggufBuf = buildMinimalGgufV3();
  const fetchedUrls = [];

  const env = buildMockEnv(
    'https://huggingface.co/unsloth/Qwen2.5-Coder-7B-Instruct-GGUF/tree/main',
    'unsloth/Qwen2.5-Coder-7B-Instruct-GGUF',
    {
      treeFiles: [
        {
          href: '/unsloth/Qwen2.5-Coder-7B-Instruct-GGUF/blob/main/Qwen2.5-Coder-7B-Instruct-Q4_K_M.gguf',
          label: 'Qwen2.5-Coder-7B-Instruct-Q4_K_M.gguf',
        },
        {
          href: '/unsloth/Qwen2.5-Coder-7B-Instruct-GGUF/blob/main/Qwen2.5-Coder-7B-Instruct-F16.gguf',
          label: 'Qwen2.5-Coder-7B-Instruct-F16.gguf',
        },
      ],
      fetchHandler: async (url) => {
        fetchedUrls.push(url);
        if (url.endsWith('/api/models/unsloth/Qwen2.5-Coder-7B-Instruct-GGUF')) {
          return { ok: true, json: async () => ({ gguf: { total: 7_615_616_512 } }) };
        }
        if (url.includes('/tree/main')) {
          return {
            ok: true,
            json: async () => [
              { type: 'file', path: 'Qwen2.5-Coder-7B-Instruct-Q4_K_M.gguf', lfs: { size: 4_683_073_504 } },
              { type: 'file', path: 'Qwen2.5-Coder-7B-Instruct-F16.gguf', lfs: { size: 15_237_853_152 } },
            ],
          };
        }
        if (url.includes('/resolve/main/')) {
          return { ok: true, status: 206, arrayBuffer: async () => ggufBuf };
        }
        return { ok: false, status: 404 };
      },
    },
  );

  vm.runInNewContext(contentJs, env.sandbox);
  await new Promise((r) => setTimeout(r, 40));

  // Verify Range fetch happened on shard 1
  assert.ok(fetchedUrls.some((u) => u.includes('/resolve/main/Qwen2.5-Coder-7B-Instruct-Q4_K_M.gguf')));

  // Verify Top Decision Bar
  const host = env.mockDocument.getElementById('nodebudget-vram-bar-host');
  assert.ok(host && host.shadowRoot);
  const barText = host.shadowRoot.textContent;
  assert.match(barText, /GGUF · qwen2/);
  assert.match(barText, /FITS/);
  assert.match(barText, /uvx gguf-fit unsloth\/Qwen2\.5-Coder-7B-Instruct-GGUF/);

  // Verify inline /tree/main row badges attached (exactly 2, zero duplicates)
  const badges = env.mockDocument.querySelectorAll('.nb-gguf-row-host');
  assert.equal(badges.length, 2);
  assert.match(badges[0].shadowRoot.textContent, /Q4_K_M · FITS · 5\.9G/);
  assert.match(badges[1].shadowRoot.textContent, /FP16 · FITS · 16\.0G/);

  // Click inline Copy button -> copies llama-server command
  const rowCopyBtn = badges[0].shadowRoot.querySelectorAll('button')[0];
  rowCopyBtn.dispatchEvent('click');
  await new Promise((r) => setTimeout(r, 15));
  assert.match(env.getCopiedText(), /^llama-server -hf unsloth\/Qwen2\.5-Coder-7B-Instruct-GGUF:Q4_K_M -c 32768/);

  // Switch Rig to RTX 3060 12G -> persists in storage AND re-renders inline F16 badge to PARTIAL
  const rigSelect = host.shadowRoot.querySelectorAll('select')[0];
  rigSelect.value = 'rtx-3060-12g';
  rigSelect.dispatchEvent('change');
  await new Promise((r) => setTimeout(r, 40));

  assert.equal(env.storageState.nb_v2_prefs.rigId, 'rtx-3060-12g');
  assert.equal(env.mockDocument.querySelectorAll('.nb-gguf-row-host').length, 2, 'must update in place without duplicates');
  assert.match(badges[1].shadowRoot.textContent, /PARTIAL -ngl/);

  // Dismiss removes BOTH top bar AND inline badges cleanly
  const closeBtn = host.shadowRoot.querySelectorAll('button').find((b) => b.className === 'nb-close');
  closeBtn.dispatchEvent('click');
  assert.equal(env.mockDocument.getElementById('nodebudget-vram-bar-host'), null);
  assert.equal(env.mockDocument.querySelectorAll('.nb-gguf-row-host').length, 0);
});

test('content.js skips /spaces/* and works cleanly on Ollama library pages', async () => {
  const contentJs = fs.readFileSync(path.join(ROOT, 'content.js'), 'utf8');

  const spacesEnv = buildMockEnv('https://huggingface.co/spaces/Qwen/Qwen3-Demo', 'Qwen3-Demo');
  vm.runInNewContext(contentJs, spacesEnv.sandbox);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(spacesEnv.mockDocument.getElementById('nodebudget-vram-bar-host'), null);

  const ollamaEnv = buildMockEnv('https://ollama.com/library/qwen2.5-coder:32b', 'qwen2.5-coder:32b');
  vm.runInNewContext(contentJs, ollamaEnv.sandbox);
  await new Promise((r) => setTimeout(r, 25));
  const host = ollamaEnv.mockDocument.getElementById('nodebudget-vram-bar-host');
  assert.ok(host && host.shadowRoot);
  assert.match(host.shadowRoot.textContent, /32B/);
  assert.match(host.shadowRoot.textContent, /Copy ollama/);
});
