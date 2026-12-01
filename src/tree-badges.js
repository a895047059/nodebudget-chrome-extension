// Inline Hugging Face /tree/* GGUF file-table row badge injector.
// Pure DOM construction inside isolated Shadow DOM spans, rAF-batched, zero duplicate injection.
// Expects computeFit, buildLaunchCommands, getBadgeSheet, SHADOW_BADGE_CSS, copyWithFeedback in scope.

const BADGE_HOST_CLASS = 'nb-gguf-row-host';
const BADGE_ATTR = 'data-nb-gguf-key';

function extractRepoFilePathFromHref(href, owner, repo) {
  if (!href || typeof href !== 'string') return null;
  let pathname = href;
  try {
    if (href.startsWith('http://') || href.startsWith('https://')) {
      pathname = new URL(href).pathname;
    }
  } catch {
    return null;
  }
  const parts = pathname.split('/').filter(Boolean).map((s) => {
    try { return decodeURIComponent(s); } catch { return s; }
  });
  if (parts.length < 5) return null;
  if (parts[0].toLowerCase() !== owner.toLowerCase() || parts[1].toLowerCase() !== repo.toLowerCase()) {
    return null;
  }
  const kind = parts[2].toLowerCase();
  if (kind !== 'blob' && kind !== 'tree') return null;
  const relPath = parts.slice(4).join('/');
  return { kind, relPath };
}

function formatBadgeStatusText(fit, group) {
  const shardsNote = group.shardCount > 1 ? ` (${group.shardCount}×)` : '';
  const totalTxt = `${fit.totalGiB.toFixed(1)}G`;
  const tokTxt = `${Math.round(fit.tokPerSec)} t/s`;
  const qTag = group.quant || fit.quant;
  if (fit.status === 'FITS') {
    return `${qTag} · FITS · ${totalTxt} · ~${tokTxt}${shardsNote}`;
  }
  if (fit.status === 'TIGHT') {
    return `${qTag} · TIGHT · ${totalTxt} · ~${tokTxt}${shardsNote}`;
  }
  if (fit.status === 'PARTIAL') {
    return `${qTag} · PARTIAL -ngl ${fit.ngl}/${fit.numLayers} · ${totalTxt}${shardsNote}`;
  }
  return `${qTag} · OOM · ${totalTxt}${shardsNote}`;
}

function renderRowBadgeShadow(shadowRoot, group, fit, cmd, rigLabel) {
  shadowRoot.textContent = '';
  const sheet = getBadgeSheet();
  if (sheet && 'adoptedStyleSheets' in shadowRoot) {
    shadowRoot.adoptedStyleSheets = [sheet];
  } else {
    const styleEl = document.createElement('style');
    styleEl.textContent = SHADOW_BADGE_CSS;
    shadowRoot.append(styleEl);
  }

  const wrap = document.createElement('span');
  wrap.className = 'nb-row-badge';

  const pill = document.createElement('span');
  pill.className = `nb-row-pill nb-row-pill-${fit.tone}`;
  pill.textContent = formatBadgeStatusText(fit, group);
  pill.setAttribute(
    'title',
    `${group.quant} on ${rigLabel}: ${fit.weightsGiB} GiB weights + ${fit.kvGiB} GiB KV (${Math.round(fit.ctx / 1024)}k ${fit.kvQuant.toUpperCase()}) + ${fit.overheadGiB} GiB runtime = ${fit.totalGiB} GiB vs ${fit.usableGiB} GiB usable`,
  );

  const copyWrap = document.createElement('span');
  copyWrap.className = 'nb-row-copy';
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'nb-row-copy-btn';
  copyBtn.textContent = 'Copy';
  copyBtn.setAttribute('aria-label', `Copy llama-server command for ${group.quant}`);
  copyBtn.setAttribute('title', cmd);

  const tip = document.createElement('span');
  tip.className = 'nb-row-tip';
  tip.setAttribute('role', 'status');

  copyBtn.addEventListener('click', (evt) => {
    evt.preventDefault();
    evt.stopPropagation();
    copyWithFeedback(copyBtn, tip, cmd);
  });

  copyWrap.append(copyBtn, tip);
  wrap.append(pill, copyWrap);
  shadowRoot.append(wrap);
}

function findTreeGgufRows(route, ggufIndex) {
  if (!route?.isTreePage || !ggufIndex) return [];
  const scope = document.querySelector('main') || document.body;
  if (!scope) return [];
  const anchors = scope.querySelectorAll('li a[href]');
  const matched = [];
  const seenContainers = new Set();

  for (const a of anchors) {
    const href = a.getAttribute('href') || '';
    const parsed = extractRepoFilePathFromHref(href, route.owner, route.repo);
    if (!parsed) continue;

    let group = null;
    if (parsed.kind === 'blob' && /\.gguf$/i.test(parsed.relPath)) {
      group = ggufIndex.byFilePath.get(parsed.relPath) || null;
    } else if (parsed.kind === 'tree') {
      group = ggufIndex.byFolderPath.get(parsed.relPath) || null;
    }
    if (!group || group.isMmproj || group.totalBytes <= 0) continue;

    const container = a.parentNode;
    if (!container || seenContainers.has(container)) continue;
    seenContainers.add(container);
    matched.push({ container, anchor: a, group, key: `${group.id}:${parsed.relPath}` });
  }
  return matched;
}

function clearTreeBadges() {
  const existing = document.querySelectorAll(`.${BADGE_HOST_CLASS}`);
  for (const node of existing) node.remove();
}

function syncTreeBadgesTheme(theme) {
  const hosts = document.querySelectorAll(`.${BADGE_HOST_CLASS}`);
  for (const host of hosts) host.setAttribute('data-theme', theme);
}

async function renderTreeBadges(state, theme) {
  if (!state?.route?.isTreePage || !state.repoData?.ggufIndex) {
    clearTreeBadges();
    return;
  }

  const rows = findTreeGgufRows(state.route, state.repoData.ggufIndex);
  if (rows.length === 0) return;

  const archBase = state.activeArch;
  const rig = state.rig;
  const ctx = state.prefs.ctx;
  const kvQuant = state.prefs.kvQuant;

  const BATCH_SIZE = 16;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    await new Promise((resolve) => {
      window.requestAnimationFrame(() => {
        for (const item of batch) {
          const fit = computeFit(
            { ...archBase, totalBytes: item.group.totalBytes, quant: item.group.quant },
            rig,
            { ctx, kvQuant },
          );
          const cmds = buildLaunchCommands({
            site: 'huggingface',
            repoSlug: state.route.modelSlug,
            quant: item.group.quant,
            fit,
          });

          let host = null;
          for (const child of item.container.children || []) {
            if (child.className === BADGE_HOST_CLASS && child.getAttribute?.(BADGE_ATTR) === item.key) {
              host = child;
              break;
            }
          }
          if (!host) {
            host = document.createElement('span');
            host.className = BADGE_HOST_CLASS;
            host.setAttribute(BADGE_ATTR, item.key);
            host.setAttribute('data-theme', theme);
            host.attachShadow({ mode: 'open', delegatesFocus: true });
            item.container.append(host);
          } else {
            host.setAttribute('data-theme', theme);
          }
          renderRowBadgeShadow(host.shadowRoot, item.group, fit, cmds.llamaServer, rig.shortLabel || rig.label);
        }
        resolve();
      });
    });
    if (globalThis.scheduler && typeof globalThis.scheduler.yield === 'function') {
      await globalThis.scheduler.yield();
    }
  }
}
