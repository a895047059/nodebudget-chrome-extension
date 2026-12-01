// Encapsulated Shadow DOM stylesheets for Top Decision Bar & Inline /tree/main GGUF Row Badges.
// Uses shared constructed CSSStyleSheets (adoptedStyleSheets), color-scheme: light dark,
// light-dark() with prefers-color-scheme fallbacks, accessible focus rings, and reduced motion.

const THEME_TOKENS_CSS = `
:host {
  all: initial;
  color-scheme: light dark;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif;
  --nb-bg-light: #faf8f4; --nb-surface-light: #ffffff; --nb-ink-light: #14161a;
  --nb-muted-light: #4f5662; --nb-border-light: #d7d1c5; --nb-accent-light: #c93d0b;
  --nb-ok-light: #0a6e54; --nb-ok-bg-light: rgba(10, 110, 84, 0.13);
  --nb-warn-light: #b45309; --nb-warn-bg-light: rgba(180, 83, 9, 0.15);
  --nb-bad-light: #dc2626; --nb-bad-bg-light: rgba(220, 38, 38, 0.14);

  --nb-bg-dark: #131720; --nb-surface-dark: #1b2230; --nb-ink-dark: #f1f3f5;
  --nb-muted-dark: #9aa3b2; --nb-border-dark: #2d3748; --nb-accent-dark: #e65c28;
  --nb-ok-dark: #2dd4bf; --nb-ok-bg-dark: rgba(45, 212, 191, 0.16);
  --nb-warn-dark: #fbbf24; --nb-warn-bg-dark: rgba(251, 191, 36, 0.17);
  --nb-bad-dark: #f87171; --nb-bad-bg-dark: rgba(248, 113, 113, 0.18);

  --nb-bg: var(--nb-bg-light); --nb-surface: var(--nb-surface-light); --nb-ink: var(--nb-ink-light);
  --nb-muted: var(--nb-muted-light); --nb-border: var(--nb-border-light); --nb-accent: var(--nb-accent-light);
  --nb-ok: var(--nb-ok-light); --nb-ok-bg: var(--nb-ok-bg-light);
  --nb-warn: var(--nb-warn-light); --nb-warn-bg: var(--nb-warn-bg-light);
  --nb-bad: var(--nb-bad-light); --nb-bad-bg: var(--nb-bad-bg-light);
}
@media (prefers-color-scheme: dark) {
  :host(:not([data-theme="light"])) {
    --nb-bg: var(--nb-bg-dark); --nb-surface: var(--nb-surface-dark); --nb-ink: var(--nb-ink-dark);
    --nb-muted: var(--nb-muted-dark); --nb-border: var(--nb-border-dark); --nb-accent: var(--nb-accent-dark);
    --nb-ok: var(--nb-ok-dark); --nb-ok-bg: var(--nb-ok-bg-dark);
    --nb-warn: var(--nb-warn-dark); --nb-warn-bg: var(--nb-warn-bg-dark);
    --nb-bad: var(--nb-bad-dark); --nb-bad-bg: var(--nb-bad-bg-dark);
  }
}
:host([data-theme="dark"]) {
  color-scheme: dark;
  --nb-bg: var(--nb-bg-dark); --nb-surface: var(--nb-surface-dark); --nb-ink: var(--nb-ink-dark);
  --nb-muted: var(--nb-muted-dark); --nb-border: var(--nb-border-dark); --nb-accent: var(--nb-accent-dark);
  --nb-ok: var(--nb-ok-dark); --nb-ok-bg: var(--nb-ok-bg-dark);
  --nb-warn: var(--nb-warn-dark); --nb-warn-bg: var(--nb-warn-bg-dark);
  --nb-bad: var(--nb-bad-dark); --nb-bad-bg: var(--nb-bad-bg-dark);
}
:host([data-theme="light"]) { color-scheme: light; }
@supports (color: light-dark(white, black)) {
  :host([data-theme="dark"]), :host([data-theme="light"]) {
    --nb-bg: light-dark(var(--nb-bg-light), var(--nb-bg-dark));
    --nb-surface: light-dark(var(--nb-surface-light), var(--nb-surface-dark));
    --nb-ink: light-dark(var(--nb-ink-light), var(--nb-ink-dark));
    --nb-muted: light-dark(var(--nb-muted-light), var(--nb-muted-dark));
    --nb-border: light-dark(var(--nb-border-light), var(--nb-border-dark));
    --nb-accent: light-dark(var(--nb-accent-light), var(--nb-accent-dark));
    --nb-ok: light-dark(var(--nb-ok-light), var(--nb-ok-dark));
    --nb-ok-bg: light-dark(var(--nb-ok-bg-light), var(--nb-ok-bg-dark));
    --nb-warn: light-dark(var(--nb-warn-light), var(--nb-warn-dark));
    --nb-warn-bg: light-dark(var(--nb-warn-bg-light), var(--nb-warn-bg-dark));
    --nb-bad: light-dark(var(--nb-bad-light), var(--nb-bad-dark));
    --nb-bad-bg: light-dark(var(--nb-bad-bg-light), var(--nb-bad-bg-dark));
  }
}
*, *::before, *::after { box-sizing: border-box; }
`;

const SHADOW_CSS = `${THEME_TOKENS_CSS}
:host { display: block; font-size: 12.5px; line-height: 1.4; }
.nb-bar {
  display: flex; flex-direction: column; gap: 7px; padding: 9px 12px;
  background: var(--nb-bg); color: var(--nb-ink);
  border: 1px solid var(--nb-border); border-left: 3px solid var(--nb-accent);
  border-radius: 10px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}
.nb-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px; }
.nb-group, .nb-metrics, .nb-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-width: 0; }
.nb-brand { display: inline-flex; align-items: center; gap: 6px; font-weight: 800; font-size: 12.5px; color: var(--nb-ink); white-space: nowrap; }
.nb-mark {
  display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px;
  border-radius: 5px; background: #14161a; color: #f6f4ef; font-size: 9.5px; font-weight: 800;
  border-bottom: 3px solid #c93d0b; flex-shrink: 0;
}
.nb-tag {
  display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 999px;
  background: var(--nb-surface); border: 1px solid var(--nb-border);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 700;
  color: var(--nb-ink); white-space: nowrap;
}
.nb-tag-exact { color: var(--nb-ok); border-color: var(--nb-ok); background: var(--nb-ok-bg); }
.nb-ctrl { display: inline-flex; align-items: center; gap: 4px; }
.nb-ctrl-lbl { font-size: 11px; color: var(--nb-muted); font-weight: 600; }
.nb-select {
  appearance: auto; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px; font-weight: 700; color: var(--nb-ink); background: var(--nb-surface);
  border: 1px solid var(--nb-border); border-radius: 6px; padding: 3px 6px; min-block-size: 24px; cursor: pointer;
}
.nb-item { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; font-size: 12px; }
.nb-sep { color: var(--nb-border); user-select: none; }
.nb-lbl { color: var(--nb-muted); font-weight: 500; }
.nb-val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 800; color: var(--nb-ink); }
.nb-subval { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--nb-muted); }
.nb-pill {
  display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 800; white-space: nowrap;
}
.nb-pill-ok { background: var(--nb-ok-bg); color: var(--nb-ok); }
.nb-pill-warn { background: var(--nb-warn-bg); color: var(--nb-warn); }
.nb-pill-bad { background: var(--nb-bad-bg); color: var(--nb-bad); }
.nb-rec-btn {
  display: inline-flex; align-items: center; padding: 2px 8px; min-block-size: 24px; border-radius: 999px;
  border: 1px dashed var(--nb-ok); background: var(--nb-ok-bg); color: var(--nb-ok);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 700; cursor: pointer;
}
.nb-copy-wrap { position: relative; display: inline-flex; align-items: center; }
.nb-copy-btn {
  display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; min-inline-size: 24px; min-block-size: 24px;
  border-radius: 6px; border: 1px solid var(--nb-border); background: var(--nb-surface); color: var(--nb-ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 700;
  cursor: pointer; white-space: nowrap; transition: border-color 120ms ease, color 120ms ease;
}
.nb-copy-btn:hover { border-color: var(--nb-accent); color: var(--nb-accent); }
.nb-copy-btn[data-copied] { border-color: var(--nb-ok); color: var(--nb-ok); background: var(--nb-ok-bg); }
.nb-copy-btn[data-failed] { border-color: var(--nb-bad); color: var(--nb-bad); background: var(--nb-bad-bg); }
.nb-copy-cli { border-style: dashed; }
.nb-status-tip {
  position: absolute; inset-block-end: calc(100% + 4px); inset-inline-start: 50%; transform: translateX(-50%);
  padding: 2px 6px; border-radius: 5px; background: #14161a; color: #f6f4ef;
  font-size: 10.5px; font-weight: 700; white-space: nowrap; pointer-events: none; opacity: 0;
  transition: opacity 140ms ease; z-index: 30;
}
.nb-copy-btn[data-copied] + .nb-status-tip, .nb-copy-btn[data-failed] + .nb-status-tip { opacity: 1; }
.nb-link-sub { color: var(--nb-muted); text-decoration: none; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.nb-link-sub:hover { color: var(--nb-accent); text-decoration: underline; }
.nb-close {
  display: inline-flex; align-items: center; justify-content: center; min-inline-size: 24px; min-block-size: 24px;
  padding: 0; border: 1px solid transparent; border-radius: 6px; background: transparent;
  color: var(--nb-muted); font-size: 16px; line-height: 1; cursor: pointer;
}
.nb-close:hover { color: var(--nb-ink); background: var(--nb-surface); border-color: var(--nb-border); }
.nb-select:focus-visible, .nb-copy-btn:focus-visible, .nb-rec-btn:focus-visible,
.nb-link-sub:focus-visible, .nb-close:focus-visible { outline: 2px solid var(--nb-accent); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .nb-copy-btn, .nb-status-tip { transition: none; } }
@media (max-width: 820px) { .nb-sep { display: none; } }
`;

const SHADOW_BADGE_CSS = `${THEME_TOKENS_CSS}
:host { display: inline-flex; align-items: center; vertical-align: middle; flex-shrink: 0; margin-inline-start: 6px; font-size: 11px; line-height: 1.2; }
.nb-row-badge { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.nb-row-pill {
  display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; font-weight: 800; border: 1px solid transparent;
}
.nb-row-pill-ok { background: var(--nb-ok-bg); color: var(--nb-ok); border-color: rgba(10, 110, 84, 0.25); }
.nb-row-pill-warn { background: var(--nb-warn-bg); color: var(--nb-warn); border-color: rgba(180, 83, 9, 0.28); }
.nb-row-pill-bad { background: var(--nb-bad-bg); color: var(--nb-bad); border-color: rgba(220, 38, 38, 0.25); }
.nb-row-copy { position: relative; display: inline-flex; align-items: center; }
.nb-row-copy-btn {
  display: inline-flex; align-items: center; justify-content: center; min-inline-size: 24px; min-block-size: 22px;
  padding: 1px 6px; border-radius: 5px; border: 1px solid var(--nb-border); background: var(--nb-surface);
  color: var(--nb-muted); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; font-weight: 700; cursor: pointer;
}
.nb-row-copy-btn:hover { color: var(--nb-accent); border-color: var(--nb-accent); }
.nb-row-copy-btn[data-copied] { color: var(--nb-ok); border-color: var(--nb-ok); background: var(--nb-ok-bg); }
.nb-row-copy-btn[data-failed] { color: var(--nb-bad); border-color: var(--nb-bad); }
.nb-row-copy-btn:focus-visible { outline: 2px solid var(--nb-accent); outline-offset: 2px; }
.nb-row-tip {
  position: absolute; inset-block-end: calc(100% + 3px); inset-inline-start: 50%; transform: translateX(-50%);
  padding: 1px 5px; border-radius: 4px; background: #14161a; color: #f6f4ef; font-size: 10px; font-weight: 700;
  pointer-events: none; opacity: 0; transition: opacity 120ms ease; z-index: 30;
}
.nb-row-copy-btn[data-copied] + .nb-row-tip, .nb-row-copy-btn[data-failed] + .nb-row-tip { opacity: 1; }
@media (prefers-reduced-motion: reduce) { .nb-row-tip { transition: none; } }
`;

let sharedBarSheet = null;
function getShadowSheet() {
  if (sharedBarSheet) return sharedBarSheet;
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(SHADOW_CSS);
    sharedBarSheet = sheet;
    return sheet;
  } catch {
    return null;
  }
}

let sharedBadgeSheet = null;
function getBadgeSheet() {
  if (sharedBadgeSheet) return sharedBadgeSheet;
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(SHADOW_BADGE_CSS);
    sharedBadgeSheet = sheet;
    return sheet;
  } catch {
    return null;
  }
}
