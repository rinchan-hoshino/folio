export const STASH_AND_STATUS_CSS = `
/* Stash section */
.stash {
  display: flex;
  flex-direction: column;
  gap: var(--cf-space-2);
  padding-top: var(--cf-space-3);
  border-top: var(--cf-border-w) solid var(--cf-line-subtle);
}
.stash-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cf-space-2);
  min-height: var(--cf-ctl-h-sm);
}
.stash-heading {
  font-size: var(--cf-text-meta);
  font-weight: var(--cf-weight-heading);
  color: var(--cf-fg-secondary);
  font-variant-numeric: tabular-nums;
}
.stash-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--cf-space-1);
}
.stash-clear {
  padding: 0 8px;
  color: var(--cf-fg-muted);
}
.stash-clear:hover:not(:disabled) {
  color: var(--cf-danger);
  background: var(--cf-danger-bg);
}
.stash-clear:active:not(:disabled),
.stash-clear[data-cf-pressed='true']:not(:disabled) {
  color: var(--cf-danger);
  background: var(--cf-danger-active-bg);
  transform: var(--cf-press-transform);
}
.stash-clear.confirming {
  color: var(--cf-danger);
  background: var(--cf-danger-bg);
  border-color: var(--cf-danger-line);
  font-weight: var(--cf-weight-heading);
}
.stash-list {
  display: flex;
  flex-direction: column;
  gap: var(--cf-space-1);
  max-height: 164px;
  overflow-y: auto;
}
.stash-row {
  display: flex;
  align-items: center;
  gap: var(--cf-space-1);
  border-radius: var(--cf-radius-lg);
  background: var(--cf-bg-surface-2);
  border: var(--cf-border-w) solid var(--cf-line-subtle);
  box-shadow: inset 0 1px 0 var(--cf-highlight-inset);
  overflow: hidden;
  transition:
    border-color var(--cf-motion-fast) var(--cf-motion-ease),
    background-color var(--cf-motion-fast) var(--cf-motion-ease),
    box-shadow var(--cf-motion-fast) var(--cf-motion-ease);
}
.stash-row:hover {
  border-color: var(--cf-line-default);
  background: var(--cf-bg-hover);
}
.stash-row.selected {
  border-color: var(--cf-accent-line);
  background: var(--cf-accent-tint);
  box-shadow: inset 0 1px 0 var(--cf-highlight-hover);
}
.stash-row.selected:hover {
  border-color: var(--cf-line-focus);
}
.stash-select {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--cf-space-2);
  padding: 6px var(--cf-space-1) 6px var(--cf-space-2);
  text-align: left;
  transition:
    background-color var(--cf-motion-fast) var(--cf-motion-ease),
    opacity var(--cf-motion-fast) var(--cf-motion-ease);
}
.stash-select:active:not(:disabled),
.stash-select[data-cf-pressed='true']:not(:disabled) {
  background: var(--cf-bg-active);
  transform: var(--cf-press-transform);
  transition-duration: var(--cf-motion-press);
}
.stash-select:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 2px var(--cf-line-focus);
}
.stash-select:disabled {
  opacity: 0.4;
}
.stash-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  border-radius: var(--cf-radius-xs);
  flex-shrink: 0;
  border: var(--cf-border-w) solid var(--cf-line-strong);
  background: var(--cf-bg-input);
  color: var(--cf-fg-on-accent);
  transition:
    border-color var(--cf-motion-fast) var(--cf-motion-ease),
    background-color var(--cf-motion-fast) var(--cf-motion-ease);
}
.stash-row.selected .stash-check {
  border-color: var(--cf-accent);
  background: var(--cf-accent);
}
.stash-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.stash-title {
  font-size: var(--cf-text-ui);
  font-weight: 500;
  line-height: 1.3;
  color: var(--cf-fg-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.stash-meta {
  font-size: var(--cf-text-meta);
  line-height: 1.25;
  color: var(--cf-fg-muted);
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.stash-del {
  margin-right: var(--cf-space-1);
  color: var(--cf-fg-muted);
  font-size: 15px;
  line-height: 1;
  flex-shrink: 0;
}
.stash-del:hover:not(:disabled) {
  color: var(--cf-danger);
  background: var(--cf-danger-bg);
}
.stash-del:active:not(:disabled),
.stash-del[data-cf-pressed='true']:not(:disabled) {
  color: var(--cf-danger);
  background: var(--cf-danger-active-bg);
  transform: var(--cf-press-transform);
}

/* Status banner: left accent bar + 6px card radius */
.status {
  padding: var(--cf-space-2) 10px;
  border-radius: var(--cf-radius-lg);
  border: var(--cf-border-w) solid var(--cf-line-subtle);
  border-left: 2px solid var(--cf-line-strong);
  font-size: var(--cf-text-meta);
  line-height: 1.5;
  background: var(--cf-bg-surface-2);
  color: var(--cf-fg-secondary);
  word-break: break-word;
  white-space: pre-line;
}
.status.ok {
  background: var(--cf-ok-bg);
  border-color: var(--cf-ok-line);
  border-left-color: var(--cf-ok);
  color: var(--cf-ok);
}
.status.warn {
  background: var(--cf-warn-bg);
  border-color: var(--cf-warn-line);
  border-left-color: var(--cf-warn);
  color: var(--cf-warn);
}
.status.error {
  background: var(--cf-danger-bg);
  border-color: var(--cf-danger-line);
  border-left-color: var(--cf-danger);
  color: var(--cf-danger);
}

/* Primary action row */
.actions {
  display: flex;
  gap: var(--cf-space-2);
}
.go {
  flex: 1;
}
.diag {
  white-space: nowrap;
}

.diag-text {
  height: 88px;
  min-height: 88px;
  font-size: var(--cf-text-meta);
  font-family: var(--cf-font-mono);
}
`
