// Encapsulated Shadow DOM stylesheet for NodeBudget VRAM & Cloud GPU Decision Bar.
// Uses adoptedStyleSheets (shared constructed CSSStyleSheet) with light/dark color-scheme adaptation.

const SHADOW_CSS = `
:host {
  all: initial;
  display: block;
  color-scheme: light dark;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif;
  font-size: 12.5px;
  line-height: 1.4;
  --nb-bg-light: #faf8f4;
  --nb-surface-light: #ffffff;
  --nb-ink-light: #14161a;
  --nb-muted-light: #525965;
  --nb-border-light: #d7d1c5;
  --nb-accent-light: #c93d0b;
  --nb-accent-hover-light: #a83208;
  --nb-ok-light: #0a6e54;
  --nb-ok-bg-light: rgba(10, 110, 84, 0.13);
  --nb-warn-light: #b45309;
  --nb-warn-bg-light: rgba(180, 83, 9, 0.15);
  --nb-bad-light: #dc2626;
  --nb-bad-bg-light: rgba(220, 38, 38, 0.14);

  --nb-bg-dark: #131720;
  --nb-surface-dark: #1a202c;
  --nb-ink-dark: #f1f3f5;
  --nb-muted-dark: #9aa3b2;
  --nb-border-dark: #2c3648;
  --nb-accent-dark: #df5320;
  --nb-accent-hover-dark: #ff6f3c;
  --nb-ok-dark: #2dd4bf;
  --nb-ok-bg-dark: rgba(45, 212, 191, 0.15);
  --nb-warn-dark: #fbbf24;
  --nb-warn-bg-dark: rgba(251, 191, 36, 0.17);
  --nb-bad-dark: #f87171;
  --nb-bad-bg-dark: rgba(248, 113, 113, 0.17);

  --nb-bg: var(--nb-bg-light);
  --nb-surface: var(--nb-surface-light);
  --nb-ink: var(--nb-ink-light);
  --nb-muted: var(--nb-muted-light);
  --nb-border: var(--nb-border-light);
  --nb-accent: var(--nb-accent-light);
  --nb-accent-hover: var(--nb-accent-hover-light);
  --nb-ok: var(--nb-ok-light);
  --nb-ok-bg: var(--nb-ok-bg-light);
  --nb-warn: var(--nb-warn-light);
  --nb-warn-bg: var(--nb-warn-bg-light);
  --nb-bad: var(--nb-bad-light);
  --nb-bad-bg: var(--nb-bad-bg-light);
}

@media (prefers-color-scheme: dark) {
  :host(:not([data-theme="light"])) {
    --nb-bg: var(--nb-bg-dark);
    --nb-surface: var(--nb-surface-dark);
    --nb-ink: var(--nb-ink-dark);
    --nb-muted: var(--nb-muted-dark);
    --nb-border: var(--nb-border-dark);
    --nb-accent: var(--nb-accent-dark);
    --nb-accent-hover: var(--nb-accent-hover-dark);
    --nb-ok: var(--nb-ok-dark);
    --nb-ok-bg: var(--nb-ok-bg-dark);
    --nb-warn: var(--nb-warn-dark);
    --nb-warn-bg: var(--nb-warn-bg-dark);
    --nb-bad: var(--nb-bad-dark);
    --nb-bad-bg: var(--nb-bad-bg-dark);
  }
}

:host([data-theme="dark"]) {
  color-scheme: dark;
  --nb-bg: var(--nb-bg-dark);
  --nb-surface: var(--nb-surface-dark);
  --nb-ink: var(--nb-ink-dark);
  --nb-muted: var(--nb-muted-dark);
  --nb-border: var(--nb-border-dark);
  --nb-accent: var(--nb-accent-dark);
  --nb-accent-hover: var(--nb-accent-hover-dark);
  --nb-ok: var(--nb-ok-dark);
  --nb-ok-bg: var(--nb-ok-bg-dark);
  --nb-warn: var(--nb-warn-dark);
  --nb-warn-bg: var(--nb-warn-bg-dark);
  --nb-bad: var(--nb-bad-dark);
  --nb-bad-bg: var(--nb-bad-bg-dark);
}

:host([data-theme="light"]) {
  color-scheme: light;
}

*, *::before, *::after { box-sizing: border-box; }

.nb-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 8px 12px;
  background: var(--nb-bg);
  color: var(--nb-ink);
  border: 1px solid var(--nb-border);
  border-left: 3px solid var(--nb-accent);
  border-radius: 10px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.nb-group, .nb-metrics {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  min-width: 0;
}

.nb-brand {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 800;
  font-size: 12.5px;
  letter-spacing: -0.01em;
  color: var(--nb-ink);
  white-space: nowrap;
}

.nb-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 5px;
  background: #14161a;
  color: #f6f4ef;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: -0.02em;
  border-bottom: 3px solid #c93d0b;
  flex-shrink: 0;
}

.nb-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--nb-surface);
  border: 1px solid var(--nb-border);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  color: var(--nb-ink);
  white-space: nowrap;
}

.nb-tag-exact {
  color: var(--nb-ok);
  border-color: var(--nb-ok);
  background: var(--nb-ok-bg);
}

.nb-quant-select {
  appearance: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  color: var(--nb-ink);
  background: var(--nb-surface);
  border: 1px solid var(--nb-border);
  border-radius: 6px;
  padding: 2px 6px;
  cursor: pointer;
}

.nb-metrics { font-size: 12px; }
.nb-item { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.nb-sep { color: var(--nb-border); user-select: none; }
.nb-lbl { color: var(--nb-muted); font-weight: 500; }
.nb-val { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-weight: 800; color: var(--nb-ink); }

.nb-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.02em;
}
.nb-pill-ok { background: var(--nb-ok-bg); color: var(--nb-ok); }
.nb-pill-warn { background: var(--nb-warn-bg); color: var(--nb-warn); }
.nb-pill-bad { background: var(--nb-bad-bg); color: var(--nb-bad); }

.nb-actions {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.nb-link-sub {
  color: var(--nb-muted);
  text-decoration: none;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}
.nb-link-sub:hover { color: var(--nb-accent); text-decoration: underline; }

.nb-cta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 11px;
  border-radius: 7px;
  background: var(--nb-accent);
  color: #ffffff;
  text-decoration: none;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  transition: background-color 120ms ease;
}
.nb-cta:hover { background: var(--nb-accent-hover); }

.nb-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--nb-muted);
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
}
.nb-close:hover { color: var(--nb-ink); background: var(--nb-surface); border-color: var(--nb-border); }

.nb-cta:focus-visible,
.nb-link-sub:focus-visible,
.nb-quant-select:focus-visible,
.nb-close:focus-visible {
  outline: 2px solid var(--nb-accent);
  outline-offset: 2px;
}

@media (max-width: 820px) {
  .nb-sep { display: none; }
  .nb-actions { margin-left: 0; width: 100%; justify-content: flex-end; }
}
`;

let sharedSheet = null;
function getShadowSheet() {
  if (sharedSheet) return sharedSheet;
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(SHADOW_CSS);
    sharedSheet = sheet;
    return sheet;
  } catch {
    return null;
  }
}
