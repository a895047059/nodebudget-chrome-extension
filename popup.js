// Pure offline estimator logic for NodeBudget Chrome Extension (Manifest V3)
// Zero remote code, zero network calls, zero browser permissions.

const MODELS = {
  qwen_7b: { paramsB: 8, activeB: 8, kvMbK16: 130 },
  qwen_14b: { paramsB: 14, activeB: 14, kvMbK16: 195 },
  qwen_30b_moe: { paramsB: 30, activeB: 3.3, kvMbK16: 140 },
  qwen_32b: { paramsB: 32, activeB: 32, kvMbK16: 260 },
  llama_70b: { paramsB: 70, activeB: 70, kvMbK16: 325 },
  moe_122b: { paramsB: 122, activeB: 11.5, kvMbK16: 280 },
  moe_235b: { paramsB: 235, activeB: 22, kvMbK16: 340 },
};

const QUANTS = { q4_k_m: 0.61, q6_k: 0.82, q8_0: 1.06, fp16: 2.0 };
const KV_SCALE = { f16: 1.0, q8_0: 0.54, q4_0: 0.32 };

const NODES = [
  { name: 'Mac mini M4 Pro (48 GB)', usable: 37, bw: 273, eff: 0.72 },
  { name: 'Strix Halo EVO-X2 (128 GB)', usable: 96, bw: 256, eff: 0.68 },
  { name: 'Mac Studio M4 Max (128 GB)', usable: 96, bw: 546, eff: 0.74 },
  { name: 'DGX Spark GB10 (128 GB)', usable: 118, bw: 273, eff: 0.76 },
  { name: 'Cloud RTX 5090 (32 GB)', usable: 31, bw: 1792, eff: 0.65 },
  { name: 'Cloud L40S (48 GB)', usable: 46, bw: 864, eff: 0.68 },
];

function initTabs() {
  const tabs = [...document.querySelectorAll('.tab')];
  const panes = {
    vram: document.getElementById('pane-vram'),
    api: document.getElementById('pane-api'),
    mcp: document.getElementById('pane-mcp'),
  };
  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      tabs.forEach((t) => {
        const active = t.dataset.tab === target;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      Object.entries(panes).forEach(([k, el]) => {
        const active = k === target;
        el.hidden = !active;
        el.classList.toggle('is-active', active);
      });
    });
  });
}

function renderVram() {
  const modelKey = document.getElementById('v-model').value;
  const quantKey = document.getElementById('v-quant').value;
  const kvKey = document.getElementById('v-kv').value;
  const ctxK = Number(document.getElementById('v-ctx').value);

  const m = MODELS[modelKey] || MODELS.moe_122b;
  const bpp = QUANTS[quantKey] || 0.61;
  const weightsGb = Number((m.paramsB * bpp).toFixed(1));
  const kvGb = Number(((m.kvMbK16 * ctxK * (KV_SCALE[kvKey] || 0.54)) / 1024).toFixed(1));
  const overheadGb = Number((1.2 + Math.min(2.8, m.paramsB * 0.015)).toFixed(1));
  const totalGb = Number((weightsGb + kvGb + overheadGb).toFixed(1));
  const activeGb = Math.max(1.5, m.activeB * bpp);

  document.getElementById('out-v-ctx').textContent = `${ctxK}k tokens`;
  document.getElementById('v-total').textContent = `${totalGb} GB`;
  document.getElementById('v-split').textContent = `${weightsGb} / ${kvGb} GB`;

  const list = document.getElementById('v-list');
  list.textContent = '';
  for (const node of NODES) {
    const headroom = Number((node.usable - totalGb).toFixed(1));
    let badgeText = 'PASS';
    let badgeCls = 'pill-ok';
    let speed = Math.max(1.5, Number(((node.bw * node.eff) / (activeGb + kvGb * 0.12)).toFixed(1)));
    let speedText = `~${speed} t/s`;
    if (headroom < 0) {
      if (headroom >= -6 && !node.name.startsWith('Cloud')) {
        badgeText = 'SWAP';
        badgeCls = 'pill-warn';
        speedText = '<2 t/s';
      } else {
        badgeText = 'OOM';
        badgeCls = 'pill-bad';
        speedText = '—';
      }
    } else if (headroom < 4) {
      badgeText = 'TIGHT';
      badgeCls = 'pill-warn';
    }

    const li = document.createElement('li');
    li.className = 'fit-row';
    const left = document.createElement('span');
    left.className = 'fit-name';
    left.textContent = node.name;
    const right = document.createElement('span');
    right.className = 'fit-right';
    const sp = document.createElement('span');
    sp.textContent = speedText;
    const pill = document.createElement('span');
    pill.className = `pill ${badgeCls}`;
    pill.textContent = badgeText;
    right.append(sp, pill);
    li.append(left, right);
    list.append(li);
  }

  document.getElementById('v-link').href =
    `https://nodebudget.dev/tools/local-llm-vram-mini-pc-checker/?model=${encodeURIComponent(modelKey)}&q=${encodeURIComponent(quantKey)}&ctx=${ctxK}&kv=${encodeURIComponent(kvKey)}&from=ext`;
}

function renderApi() {
  const wk = Number(document.getElementById('a-hours').value);
  const ctxK = Number(document.getElementById('a-ctx').value);
  const mcp = Number(document.getElementById('a-mcp').value);

  document.getElementById('out-a-hours').textContent = `${wk} hrs/wk`;
  document.getElementById('out-a-ctx').textContent = `${ctxK}k tokens`;
  document.getElementById('out-a-mcp').textContent = `${mcp} servers`;

  const monthlyHrs = Math.round(wk * 4.33);
  const turns = monthlyHrs * 14;
  const effCtxK = ctxK + mcp * 3.1;
  const rawPerTurn = (effCtxK / 1000) * (0.4 * 3.0 + 0.6 * 0.3) + (1.4 / 1000) * 15.0;
  const rawApi = Math.max(12, Math.round(turns * rawPerTurn));

  const progCtxK = ctxK + (mcp > 0 ? 3.8 : 0);
  const progFrontier = (progCtxK / 1000) * (0.4 * 3.0 + 0.6 * 0.3) + (1.4 / 1000) * 15.0;
  const progCheap = (progCtxK / 1000) * 0.32 + (1.4 / 1000) * 0.9;
  const litellmVps = Math.max(10, Math.round(turns * (0.22 * progFrontier + 0.78 * progCheap))) + 8;

  const gpuCloud = Math.round(Math.max(8, Math.round(monthlyHrs * 0.55)) * 0.55);
  const strixAmort = 96;
  const weightedEq = wk * (effCtxK / 45);
  const max5x = 100 + (weightedEq > 25 ? Math.round(rawApi * (1 - 25 / weightedEq)) : 0);
  const max20x = 200 + (weightedEq > 58 ? Math.round(rawApi * (1 - 58 / weightedEq)) : 0);

  const items = [
    { label: 'LiteLLM + MCP VPS', cost: litellmVps, ok: true },
    { label: 'On-Demand RTX 5090', cost: gpuCloud, ok: true },
    { label: 'Strix Halo (24m amort.)', cost: strixAmort, ok: false },
    { label: 'Claude Max 5x', cost: max5x, ok: false },
    { label: 'Claude Max 20x', cost: max20x, ok: false },
    { label: 'Raw Frontier API', cost: rawApi, ok: false },
  ];
  const winner = items.reduce((a, b) => (b.cost < a.cost ? b : a), items[0]);
  const maxCost = Math.max(...items.map((i) => i.cost), 1);

  document.getElementById('a-winner').textContent = `${winner.label} ($${winner.cost}/mo)`;
  document.getElementById('a-note').textContent = `Raw pay-as-you-go API runs ~$${rawApi}/mo (${monthlyHrs}h/mo · ${effCtxK.toFixed(1)}k tok/turn).`;

  const wrap = document.getElementById('a-bars');
  wrap.textContent = '';
  for (const item of items) {
    const pct = Math.max(6, Math.round((item.cost / maxCost) * 100));
    const row = document.createElement('div');
    const head = document.createElement('div');
    head.className = 'mbar-head';
    const n = document.createElement('span');
    n.textContent = item.label;
    const v = document.createElement('strong');
    v.textContent = `$${item.cost}/mo`;
    head.append(n, v);
    const track = document.createElement('div');
    track.className = 'mbar-track';
    const fill = document.createElement('div');
    fill.className = `mbar-fill${item.label === winner.label ? ' ok' : ''}`;
    fill.style.width = `${pct}%`;
    track.append(fill);
    row.append(head, track);
    wrap.append(row);
  }

  document.getElementById('a-link').href =
    `https://nodebudget.dev/tools/claude-max-worth-it-calculator/?wk=${wk}&ctx=${ctxK}&mcp=${mcp}&from=ext`;
}

function renderMcp() {
  const srv = Number(document.getElementById('m-srv').value);
  const turns = Number(document.getElementById('m-turns').value);
  const price = Number(document.getElementById('m-price').value);

  document.getElementById('out-m-srv').textContent = `${srv} servers`;
  document.getElementById('out-m-turns').textContent = `${turns.toLocaleString()} / day`;
  document.getElementById('out-m-price').textContent = `$${price.toFixed(2)} / M`;

  const schemaTok = srv * 9 * 345;
  const progTok = Math.min(schemaTok, 3800);
  const redPct = Math.max(0, Math.round(((schemaTok - progTok) / Math.max(schemaTok, 1)) * 100));
  const blended = price * (0.35 + 0.65 * 0.1);
  const naiveMo = Math.round(((schemaTok * turns * 30) / 1e6) * blended);
  const progMo = Math.round(((progTok * turns * 30) / 1e6) * blended);
  const grossSave = Math.max(0, naiveMo - progMo);
  const netSave = Math.max(0, grossSave - 8);
  const paybackDays = grossSave > 0 ? Math.max(1, Math.round((8 / grossSave) * 30)) : 999;

  document.getElementById('m-tok').textContent = `${schemaTok.toLocaleString()} tok`;
  document.getElementById('m-save').textContent = `$${netSave.toLocaleString()}/mo`;
  document.getElementById('m-headline').textContent =
    grossSave > 8 ? `Pays back an $8/mo VPS in ~${paybackDays} days` : `Modest schema tax (~$${naiveMo}/mo)`;
  document.getElementById('m-note').textContent =
    `Naive MCP burns ~$${naiveMo}/mo in static schemas vs ~$${progMo}/mo + $8 VPS with Progressive Gateway (-${redPct}%).`;
  document.getElementById('m-link').href =
    `https://nodebudget.dev/tools/mcp-token-overhead-calculator/?srv=${srv}&turns=${turns}&price=${price}&from=ext`;
}

initTabs();
['v-model', 'v-quant', 'v-kv', 'v-ctx'].forEach((id) => {
  document.getElementById(id).addEventListener('input', renderVram);
  document.getElementById(id).addEventListener('change', renderVram);
});
['a-hours', 'a-ctx', 'a-mcp'].forEach((id) => {
  document.getElementById(id).addEventListener('input', renderApi);
});
['m-srv', 'm-turns', 'm-price'].forEach((id) => {
  document.getElementById(id).addEventListener('input', renderMcp);
});

renderVram();
renderApi();
renderMcp();
