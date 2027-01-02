import shadowCss from '@klab/catfood/shadow.css?inline'
import { STASH_AND_STATUS_CSS } from './stash-styles.ts'

const HOST_RESET_CSS = `
:host {
  all: initial;
  position: fixed;
  z-index: 2147483000;
}
[hidden] { display: none !important; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; }
button, [role="button"] { user-select: none; }
`

const PANEL_CSS = `
/* Ensure zero-displacement optical press feedback on all Catfood button variants */
.cf-btn-ghost:active:not(:disabled):not([aria-disabled='true']),
.cf-btn-ghost[data-cf-pressed='true']:not(:disabled):not([aria-disabled='true']) {
  background: var(--cf-bg-active);
  color: var(--cf-fg-primary);
  transform: var(--cf-press-transform);
  transition-duration: var(--cf-motion-press);
}

.cf-btn-danger:active:not(:disabled):not([aria-disabled='true']),
.cf-btn-danger[data-cf-pressed='true']:not(:disabled):not([aria-disabled='true']) {
  background: var(--cf-danger-active-bg);
  border-color: var(--cf-danger);
  box-shadow: inset 0 1px 0 var(--cf-highlight-pressed), var(--cf-danger-glow-active);
  transform: var(--cf-press-transform);
  transition-duration: var(--cf-motion-press);
}

/* Collapsed floating dock: 8px panel radius, 36px even height, 1px specular rim */
.capsule {
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 var(--cf-space-1);
  border-radius: var(--cf-radius-xl);
  transition:
    border-color var(--cf-motion-fast) var(--cf-motion-ease),
    box-shadow var(--cf-motion-fast) var(--cf-motion-ease);
}
.capsule:hover {
  border-color: var(--cf-line-strong);
  box-shadow: inset 0 1px 0 var(--cf-highlight-hover), var(--cf-shadow-lg);
}
.grip {
  cursor: grab;
  touch-action: none;
  color: var(--cf-fg-muted);
}
.grip:hover:not(:disabled) {
  color: var(--cf-fg-secondary);
}
.grip.dragging {
  cursor: grabbing;
  color: var(--cf-fg-primary);
  background: var(--cf-bg-active);
}
.sep {
  width: 1px;
  height: 16px;
  background: var(--cf-line-subtle);
  margin: 0 2px;
}
.toggle {
  padding: 0 10px 0 8px;
  font-size: var(--cf-text-ui);
  font-weight: var(--cf-weight-heading);
  letter-spacing: -0.01em;
  color: var(--cf-fg-primary);
}
.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--cf-accent);
  box-shadow: 0 0 6px var(--cf-accent-line);
  flex-shrink: 0;
}

/* Expanded floating panel: 8px panel radius, viewport height cap + vertical scroll */
.card {
  width: 332px;
  max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  overscroll-behavior: contain;
  border-radius: var(--cf-radius-xl);
  font-size: var(--cf-text-ui);
  line-height: 1.45;
}
.head {
  padding: var(--cf-space-2) var(--cf-space-2) var(--cf-space-2) var(--cf-space-3);
  gap: var(--cf-space-2);
}
.head-drag {
  display: flex;
  align-items: center;
  gap: var(--cf-space-2);
  flex: 1;
  min-width: 0;
  cursor: grab;
  touch-action: none;
  user-select: none;
  padding: 2px 0;
  border-radius: var(--cf-radius-md);
}
.head-drag:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--cf-line-focus);
}
.head-drag.dragging {
  cursor: grabbing;
}
.head-grip-icon {
  color: var(--cf-fg-muted);
  display: inline-flex;
  align-items: center;
}
.brand {
  font-size: var(--cf-text-ui);
  font-weight: var(--cf-weight-heading);
  color: var(--cf-fg-primary);
  letter-spacing: -0.01em;
}
.badge {
  max-width: 168px;
  overflow: hidden;
}
.platform-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.close {
  color: var(--cf-fg-muted);
  font-size: 16px;
  line-height: 1;
}

.body {
  padding: var(--cf-space-3);
  display: flex;
  flex-direction: column;
  gap: var(--cf-space-3);
}

/* WeChat typography theme segmented switcher */
.theme-row {
  display: flex;
  align-items: center;
  gap: var(--cf-space-2);
}
.theme-label {
  font-size: var(--cf-text-meta);
  font-weight: 500;
  color: var(--cf-fg-secondary);
  white-space: nowrap;
}
.theme-group {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  flex: 1;
  border: var(--cf-border-w) solid var(--cf-line-default);
  border-radius: var(--cf-radius-md);
  background: var(--cf-bg-sunken);
  overflow: hidden;
}
.theme-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: var(--cf-ctl-h-sm);
  min-height: var(--cf-ctl-h-sm);
  padding: 0 4px;
  font-size: var(--cf-text-meta);
  font-weight: 500;
  line-height: var(--cf-btn-line-height, 1.2);
  color: var(--cf-fg-secondary);
  background: transparent;
  border-right: var(--cf-border-w) solid var(--cf-line-subtle);
  border-radius: 0;
  transition:
    background-color var(--cf-motion-fast) var(--cf-motion-ease),
    color var(--cf-motion-fast) var(--cf-motion-ease),
    box-shadow var(--cf-motion-fast) var(--cf-motion-ease),
    opacity var(--cf-motion-fast) var(--cf-motion-ease);
}
.theme-btn:last-child {
  border-right: 0;
}
.theme-btn:hover:not(:disabled) {
  background: var(--cf-bg-hover);
  color: var(--cf-fg-primary);
}
.theme-btn:active:not(:disabled),
.theme-btn[data-cf-pressed='true']:not(:disabled) {
  background: var(--cf-bg-active);
  color: var(--cf-fg-primary);
  transform: var(--cf-press-transform);
  transition-duration: var(--cf-motion-press);
}
.theme-btn.active {
  background: color-mix(in srgb, var(--theme-accent, var(--cf-accent)) 16%, var(--cf-bg-surface-2));
  color: var(--cf-fg-primary);
  font-weight: var(--cf-weight-heading);
  box-shadow: inset 0 -2px 0 var(--theme-accent, var(--cf-accent));
}
.theme-btn.active:active:not(:disabled),
.theme-btn.active[data-cf-pressed='true']:not(:disabled) {
  background: color-mix(in srgb, var(--theme-accent, var(--cf-accent)) 24%, var(--cf-bg-surface-2));
  transform: var(--cf-press-transform);
  transition-duration: var(--cf-motion-press);
}
.theme-btn:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 2px var(--cf-line-focus);
}
.theme-btn:disabled {
  opacity: 0.4;
}
.theme-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* Dropzone: 6px card radius */
.drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--cf-space-1);
  padding: var(--cf-space-3);
  border: var(--cf-border-w) dashed var(--cf-line-strong);
  border-radius: var(--cf-radius-lg);
  background: var(--cf-bg-sunken);
  color: var(--cf-fg-secondary);
  text-align: center;
  box-shadow: inset 0 1px 0 var(--cf-highlight-inset);
  transition:
    border-color var(--cf-motion-fast) var(--cf-motion-ease),
    background-color var(--cf-motion-fast) var(--cf-motion-ease),
    color var(--cf-motion-fast) var(--cf-motion-ease),
    box-shadow var(--cf-motion-fast) var(--cf-motion-ease),
    opacity var(--cf-motion-fast) var(--cf-motion-ease);
}
.drop:hover:not([aria-disabled="true"]),
.drop.over {
  border-color: var(--cf-line-focus);
  background: var(--cf-accent-tint);
  color: var(--cf-fg-primary);
  box-shadow: inset 0 1px 0 var(--cf-highlight-hover), var(--cf-glow-soft);
}
.drop:active:not([aria-disabled="true"]),
.drop[data-cf-pressed='true']:not([aria-disabled="true"]) {
  border-color: var(--cf-line-focus);
  background: var(--cf-bg-active);
  color: var(--cf-fg-primary);
  box-shadow: inset 0 1px 0 var(--cf-highlight-pressed), var(--cf-glow-active);
  transform: var(--cf-press-transform);
  transition-duration: var(--cf-motion-press);
}
.drop:focus-visible {
  outline: none;
  border-color: var(--cf-line-focus);
  box-shadow: var(--cf-glow-soft), 0 0 0 2px var(--cf-line-focus);
}
.drop[aria-disabled="true"] {
  opacity: 0.4;
}
.drop-title {
  font-size: var(--cf-text-ui);
  font-weight: 500;
  color: var(--cf-fg-primary);
}
.drop-sub {
  font-size: var(--cf-text-meta);
  color: var(--cf-fg-muted);
}

/* Pending files list */
.files {
  display: flex;
  flex-direction: column;
  gap: var(--cf-space-2);
}
.files-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--cf-text-meta);
  color: var(--cf-fg-secondary);
}
.clear {
  padding: 0 8px;
  color: var(--cf-fg-muted);
}
.clear:hover:not(:disabled) {
  color: var(--cf-danger);
  background: var(--cf-danger-bg);
}
.clear:active:not(:disabled),
.clear[data-cf-pressed='true']:not(:disabled) {
  color: var(--cf-danger);
  background: var(--cf-danger-active-bg);
  transform: var(--cf-press-transform);
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-height: 92px;
  overflow-y: auto;
}
.tag {
  max-width: 100%;
  padding: 0 4px 0 8px;
  gap: 4px;
}
.tag.md {
  border-color: var(--cf-accent-line);
  background: var(--cf-accent-tint);
  color: var(--cf-accent-ink);
}
.tag-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 210px;
}
.tag-del {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: var(--cf-radius-sm);
  color: var(--cf-fg-muted);
  font-size: 14px;
  line-height: 1;
  transition:
    background-color var(--cf-motion-fast) var(--cf-motion-ease),
    color var(--cf-motion-fast) var(--cf-motion-ease),
    opacity var(--cf-motion-fast) var(--cf-motion-ease);
}
.tag-del:hover:not(:disabled) {
  color: var(--cf-danger);
  background: var(--cf-danger-bg);
}
.tag-del:active:not(:disabled),
.tag-del[data-cf-pressed='true']:not(:disabled) {
  color: var(--cf-danger);
  background: var(--cf-danger-active-bg);
  transform: var(--cf-press-transform);
  transition-duration: var(--cf-motion-press);
}
.tag-del:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--cf-line-focus);
}
.tag-del:disabled {
  opacity: 0.4;
}

/* Paste toggle & input */
.paste-toggle {
  align-self: flex-start;
  padding: 0 8px 0 6px;
  margin-left: -6px;
  font-size: var(--cf-text-meta);
  color: var(--cf-fg-secondary);
}
.chev {
  display: inline-block;
  transition: transform var(--cf-motion-fast) var(--cf-motion-ease);
}
.paste-toggle[aria-expanded="true"] .chev {
  transform: rotate(90deg);
}
.paste-input {
  min-height: 84px;
  max-height: 180px;
  resize: vertical;
  font-size: var(--cf-text-meta);
  font-family: var(--cf-font-mono);
}
`

export const PANEL_SHADOW_CSS = `${HOST_RESET_CSS}\n${shadowCss}\n${PANEL_CSS}\n${STASH_AND_STATUS_CSS}`
