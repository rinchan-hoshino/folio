import shadowCss from '@klab/catfood/shadow.css?inline'
import { render } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { attachPanelPosition } from './position.ts'
import { attachReleaseActions } from './release-action.ts'
import {
  createDefaultStashStore,
  filesToStashPayload,
  formatCharCount,
  formatStashTime,
  stashAssetsToFiles,
  type StashItem,
  type StashStore,
} from './stash.ts'
import { loadWechatTheme, saveWechatTheme, WECHAT_THEMES } from './themes/wechat-themes.ts'
import type { PanelOutcome, PanelRunPayload, PlatformAdapter, WechatThemeId } from './types.ts'

const MD_PATTERN = /\.(md|markdown)$/i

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
  padding: calc(var(--cf-btn-nudge-y, 0.5px) * 2) 10px 0 8px;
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

/* Expanded floating panel: 8px panel radius, Aero glass + top specular rim */
.card {
  width: 332px;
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
  padding: calc(var(--cf-btn-nudge-y, 0.5px) * 2) 4px 0;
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
  background: color-mix(in srgb, var(--theme-accent, var(--cf-accent)) 14%, var(--cf-bg-surface-2));
  color: var(--cf-fg-primary);
  font-weight: var(--cf-weight-heading);
  box-shadow: inset 0 1px 0 var(--cf-highlight-inset), inset 0 0 0 1px var(--theme-accent, var(--cf-accent));
}
.theme-btn.active:active:not(:disabled),
.theme-btn.active[data-cf-pressed='true']:not(:disabled) {
  background: color-mix(in srgb, var(--theme-accent, var(--cf-accent)) 22%, var(--cf-bg-surface-2));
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
  padding: calc(var(--cf-btn-nudge-y, 0.5px) * 2) 8px 0;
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
  padding: calc(var(--cf-btn-nudge-y, 0.5px) * 2) 8px 0 6px;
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
  padding: calc(var(--cf-btn-nudge-y, 0.5px) * 2) 8px 0;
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

const CSS = `${HOST_RESET_CSS}\n${shadowCss}\n${PANEL_CSS}`

function GripIcon() {
  return (
    <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" aria-hidden="true">
      <circle cx="2.5" cy="2.5" r="1.2" />
      <circle cx="7.5" cy="2.5" r="1.2" />
      <circle cx="2.5" cy="7" r="1.2" />
      <circle cx="7.5" cy="7" r="1.2" />
      <circle cx="2.5" cy="11.5" r="1.2" />
      <circle cx="7.5" cy="11.5" r="1.2" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="9" height="9" viewBox="0 0 10 10" fill="none" aria-hidden="true">
      <path
        d="M2 5.3L4.1 7.4L8.2 2.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function mergePendingFiles(existing: File[], incoming: File[]): File[] {
  let mdFile: File | null = existing.find((file) => MD_PATTERN.test(file.name)) ?? null
  const images = new Map<string, File>()
  for (const file of existing) {
    if (!MD_PATTERN.test(file.name)) images.set(file.name.toLowerCase(), file)
  }
  for (const file of incoming) {
    if (MD_PATTERN.test(file.name)) {
      mdFile = file
    } else {
      images.set(file.name.toLowerCase(), file)
    }
  }
  return mdFile ? [mdFile, ...images.values()] : [...images.values()]
}

interface PanelAppProps {
  host: HTMLElement
  shadowRoot: ShadowRoot
  doc: Document
  initialPlatform: PlatformAdapter
  stashStore: StashStore
  run: (payload: PanelRunPayload) => Promise<PanelOutcome>
  onReady: (api: {
    open: () => void
    close: () => void
    setStatus: (text: string, kind?: '' | 'ok' | 'warn' | 'error') => void
    setPlatform: (next: PlatformAdapter) => void
  }) => void
}

function PanelApp({
  host,
  shadowRoot,
  doc,
  initialPlatform,
  stashStore,
  run,
  onReady,
}: PanelAppProps) {
  const [platform, setPlatform] = useState<PlatformAdapter>(initialPlatform)
  const [isOpen, setIsOpen] = useState(false)
  const [wechatTheme, setWechatTheme] = useState<WechatThemeId>(() =>
    loadWechatTheme(doc.defaultView?.localStorage),
  )
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [stashItems, setStashItems] = useState<StashItem[]>(() => stashStore.load())
  const [selectedStashId, setSelectedStashId] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progressText, setProgressText] = useState('')
  const [status, setStatusState] = useState<{ text: string; kind: '' | 'ok' | 'warn' | 'error' }>({
    text: '',
    kind: '',
  })
  const [diagnostic, setDiagnostic] = useState('')
  const [diagVisible, setDiagVisible] = useState(false)

  const gripRef = useRef<HTMLButtonElement>(null)
  const headDragRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const stashFileInputRef = useRef<HTMLInputElement>(null)
  const pasteInputRef = useRef<HTMLTextAreaElement>(null)
  const diagTextRef = useRef<HTMLTextAreaElement>(null)
  const hideTimerRef = useRef<number | null>(null)
  const confirmTimerRef = useRef<number | null>(null)
  const isOpenRef = useRef(isOpen)
  const busyRef = useRef(busy)
  isOpenRef.current = isOpen
  busyRef.current = busy

  const clearHideTimer = () => {
    if (hideTimerRef.current !== null) {
      globalThis.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }

  const resetConfirmClear = () => {
    if (confirmTimerRef.current !== null) {
      globalThis.clearTimeout(confirmTimerRef.current)
      confirmTimerRef.current = null
    }
    setConfirmClear(false)
  }

  const syncStashItems = (next: StashItem[]) => {
    setStashItems(next)
    setSelectedStashId((prev) => (prev && next.some((item) => item.id === prev) ? prev : null))
    if (!next.length) resetConfirmClear()
  }

  const open = () => {
    clearHideTimer()
    syncStashItems(stashStore.load())
    setIsOpen(true)
  }

  const close = () => {
    clearHideTimer()
    resetConfirmClear()
    setIsOpen(false)
  }

  const setStatus = (text: string, kind: '' | 'ok' | 'warn' | 'error' = '') => {
    setStatusState({ text, kind })
  }

  useEffect(() => {
    onReady({ open, close, setStatus, setPlatform })
  }, [])

  // Sync adaptive light/dark mode to :host([data-cf-mode='light'])
  useEffect(() => {
    const win = doc.defaultView
    if (!win || typeof win.matchMedia !== 'function') return
    const mq = win.matchMedia('(prefers-color-scheme: light)')
    const applyMode = (isLight: boolean) => {
      if (isLight) {
        host.setAttribute('data-cf-mode', 'light')
      } else {
        host.removeAttribute('data-cf-mode')
      }
    }
    if (!host.hasAttribute('data-cf-mode')) {
      applyMode(mq.matches)
    }
    const onChange = (event: MediaQueryListEvent) => applyMode(event.matches)
    mq.addEventListener?.('change', onChange)
    return () => {
      mq.removeEventListener?.('change', onChange)
    }
  }, [doc, host])

  // Attach Shadow-DOM-safe Catfood Release-to-Trigger 4-state pointer controller
  useEffect(() => {
    const controller = attachReleaseActions(shadowRoot, doc)
    return () => controller.destroy()
  }, [shadowRoot, doc])

  useEffect(() => {
    syncStashItems(stashStore.load())
    const unsubscribe = stashStore.subscribe((next) => {
      syncStashItems(next)
    })
    return () => {
      unsubscribe()
      resetConfirmClear()
    }
  }, [stashStore])

  useEffect(() => {
    const handles = [gripRef.current, headDragRef.current].filter(
      (el): el is HTMLButtonElement | HTMLDivElement => el !== null,
    )
    const positionController = attachPanelPosition(host, handles)
    return () => {
      clearHideTimer()
      positionController.destroy()
    }
  }, [host])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (event.key === 'Escape' && isOpenRef.current) close()
    }
    const onPointerDownOutside = (event: PointerEvent) => {
      if (!isOpenRef.current || busyRef.current) return
      if (!event.composedPath().includes(host)) close()
    }
    const onPaste = (event: ClipboardEvent) => {
      if (!isOpenRef.current) return
      const path = event.composedPath()
      if (!path.includes(host) || (pasteInputRef.current && path.includes(pasteInputRef.current))) {
        return
      }
      const text = event.clipboardData?.getData('text/plain')
      if (!text) return
      event.preventDefault()
      setSelectedStashId(null)
      setPasteOpen(true)
      setPasteText(text)
      queueMicrotask(() => pasteInputRef.current?.focus())
    }

    doc.addEventListener('keydown', onKeyDown)
    doc.addEventListener('pointerdown', onPointerDownOutside)
    doc.addEventListener('paste', onPaste)
    return () => {
      doc.removeEventListener('keydown', onKeyDown)
      doc.removeEventListener('pointerdown', onPointerDownOutside)
      doc.removeEventListener('paste', onPaste)
    }
  }, [doc, host])

  const addFiles = (files: FileList | File[] | null | undefined) => {
    const list = [...(files ?? [])]
    if (!list.length) return
    setSelectedStashId(null)
    setPendingFiles((prev) => mergePendingFiles(prev, list))
  }

  const executeImport = async (
    files: File[],
    text: string,
    options: { clearInputOnOk: boolean },
  ) => {
    if (busy) return
    clearHideTimer()
    resetConfirmClear()
    setBusy(true)
    setProgressText('准备中…')
    setDiagnostic('')
    setDiagVisible(false)
    setStatus('')

    let outcome: PanelOutcome
    try {
      outcome = await run({
        files,
        text,
        wechatTheme: platform?.id === 'wechat' ? wechatTheme : undefined,
        onProgress: (stageText) => {
          if (stageText) setProgressText(stageText)
        },
      })
    } catch (error) {
      outcome = {
        kind: 'error',
        text: error instanceof Error ? error.message : String(error),
        diagnostic: '',
      }
    }

    setBusy(false)
    setProgressText('')
    const allWarnings = [...(outcome.warnings ?? [])]
    const hasWarnings = allWarnings.length > 0
    const kind =
      outcome.kind === 'error'
        ? 'error'
        : hasWarnings
          ? 'warn'
          : outcome.kind === 'ok'
            ? 'ok'
            : ''
    const prefix = kind === 'ok' ? '✓ ' : ''
    const message = hasWarnings
      ? `${prefix}${outcome.text}\n${allWarnings.join('\n')}`
      : `${prefix}${outcome.text}`
    setStatus(message, kind)
    setDiagnostic(outcome.diagnostic ?? '')

    if (outcome.kind === 'ok') {
      if (options.clearInputOnOk) {
        setPendingFiles([])
        setPasteText('')
        setPasteOpen(false)
      }
      if (!hasWarnings) {
        hideTimerRef.current = globalThis.setTimeout(() => {
          setStatus('')
          close()
        }, 1500) as unknown as number
      }
    }
  }

  const selectedStash = selectedStashId
    ? (stashItems.find((item) => item.id === selectedStashId) ?? null)
    : null

  const handleImport = () => {
    if (selectedStash) {
      const assetFiles = stashAssetsToFiles(selectedStash.assets, doc.defaultView)
      if (selectedStash.sourceName) {
        const FileCtor =
          (doc.defaultView as unknown as { File?: typeof File } | null)?.File ?? globalThis.File
        const mdFile = new FileCtor([selectedStash.markdown], selectedStash.sourceName, {
          type: 'text/markdown',
        })
        return executeImport([mdFile, ...assetFiles], '', { clearInputOnOk: false })
      }
      return executeImport(assetFiles, selectedStash.markdown, { clearInputOnOk: false })
    }
    return executeImport(pendingFiles, pasteText, { clearInputOnOk: true })
  }

  const handleAddStashFiles = async (files: FileList | File[] | null | undefined) => {
    const list = [...(files ?? [])]
    if (!list.length || busy) return
    clearHideTimer()
    resetConfirmClear()
    setDiagnostic('')
    setDiagVisible(false)

    const hasMd = list.some((file) => MD_PATTERN.test(file.name))
    if (!hasMd) {
      setStatus('请至少选择一个 .md 文件添加到缓存', 'error')
      return
    }

    try {
      const payload = await filesToStashPayload(list, '', doc.defaultView)
      const saved = stashStore.save(payload)
      setStashItems(saved.items)
      if (saved.warning) {
        setStatus(`✓ 已缓存「${saved.item.title}」\n${saved.warning}`, 'warn')
      } else {
        setStatus(`✓ 已缓存「${saved.item.title}」`, 'ok')
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error), 'error')
    }
  }

  const handleToggleSelectStash = (id: string) => {
    if (busy) return
    resetConfirmClear()
    setSelectedStashId((prev) => (prev === id ? null : id))
  }

  const handleRemoveStash = (id: string) => {
    if (busy) return
    resetConfirmClear()
    const next = stashStore.remove(id)
    setStashItems(next)
    setSelectedStashId((prev) => (prev === id ? null : prev))
  }

  const handleClearStash = () => {
    if (busy || !stashItems.length) return
    if (!confirmClear) {
      setConfirmClear(true)
      confirmTimerRef.current = globalThis.setTimeout(() => {
        confirmTimerRef.current = null
        setConfirmClear(false)
      }, 3000) as unknown as number
      return
    }
    resetConfirmClear()
    const next = stashStore.clear()
    setStashItems(next)
    setSelectedStashId(null)
    setStatus('✓ 已清空缓存', 'ok')
  }

  const handleCopyDiag = async () => {
    try {
      await navigator.clipboard.writeText(diagnostic)
      setStatus('✓ 诊断信息已复制到剪贴板', 'ok')
    } catch {
      setDiagVisible(true)
      queueMicrotask(() => diagTextRef.current?.select())
      setStatus('浏览器限制了自动复制，请手动复制下方诊断内容', 'warn')
    }
  }

  const mdCount = pendingFiles.filter((f) => MD_PATTERN.test(f.name)).length
  const imgCount = pendingFiles.length - mdCount
  const summaryParts: string[] = []
  if (mdCount) summaryParts.push(`主稿 ${mdCount}`)
  if (imgCount) summaryParts.push(`图片 ${imgCount}`)

  const platformName = platform?.name ?? '当前平台'
  const primaryLabel = busy
    ? progressText || '准备中…'
    : selectedStash
      ? `导入选中 · ${platformName}`
      : `导入到 ${platformName}`

  return (
    <>
      <style>{CSS}</style>
      <div class="cf-glass-panel capsule" hidden={isOpen}>
        <button
          ref={gripRef}
          class="cf-btn cf-btn-ghost cf-btn-icon grip"
          type="button"
          aria-label="拖动或用方向键移动面板"
        >
          <GripIcon />
        </button>
        <span class="sep" aria-hidden="true" />
        <button
          class="cf-btn cf-btn-ghost cf-btn-sm toggle"
          type="button"
          data-cf-action=""
          onClick={open}
        >
          <span class="dot" />
          <span>Folio</span>
        </button>
      </div>

      <section class="cf-glass-panel card" hidden={!isOpen} aria-label="Folio 导入面板">
        <header class="cf-panel-head head">
          <div ref={headDragRef} class="head-drag" tabIndex={0} aria-label="拖动面板">
            <span class="head-grip-icon">
              <GripIcon />
            </span>
            <span class="brand">Folio</span>
            <span class="cf-badge badge">
              <span class="dot" />
              <span class="platform-name">{platformName}</span>
            </span>
          </div>
          <button
            class="cf-btn cf-btn-ghost cf-btn-icon close"
            type="button"
            data-cf-action=""
            aria-label="关闭面板"
            onClick={close}
          >
            ×
          </button>
        </header>

        <div class="body">
          {platform?.id === 'wechat' && (
            <div class="theme-row">
              <span class="theme-label">主题</span>
              <div class="theme-group" role="radiogroup" aria-label="公众号排版主题">
                {WECHAT_THEMES.map((theme) => {
                  const active = wechatTheme === theme.id
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={busy}
                      data-cf-action=""
                      class={active ? 'theme-btn active' : 'theme-btn'}
                      style={{ '--theme-accent': theme.accent } as Record<string, string>}
                      title={theme.name}
                      onClick={() => {
                        setWechatTheme(theme.id)
                        saveWechatTheme(doc.defaultView?.localStorage, theme.id)
                      }}
                    >
                      <span class="theme-dot" style={{ background: theme.accent }} />
                      <span>{theme.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div
            class={dragOver ? 'drop over' : 'drop'}
            role="button"
            tabIndex={busy ? -1 : 0}
            aria-disabled={busy ? 'true' : undefined}
            data-cf-action=""
            onClick={() => {
              if (!busy) fileInputRef.current?.click()
            }}
            onKeyDown={(e) => {
              if (busy) return
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            onDragOver={(e) => {
              if (busy) return
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragOver(false)
              if (!busy) addFiles(e.dataTransfer?.files)
            }}
          >
            <span class="drop-title">拖入 .md 与本地图片，或点击选择</span>
            <span class="drop-sub">支持多次追加，同名图片自动去重</span>
          </div>

          <input
            ref={fileInputRef}
            class="drop-file-input"
            type="file"
            multiple
            accept=".md,.markdown,image/*"
            hidden
            onChange={(e) => {
              const input = e.currentTarget
              addFiles(input.files)
              input.value = ''
            }}
          />

          <div class="files" hidden={!pendingFiles.length}>
            <div class="files-bar">
              <span class="files-summary">{summaryParts.join(' · ')}</span>
              <button
                class="cf-btn cf-btn-ghost cf-btn-sm clear"
                type="button"
                data-cf-action=""
                disabled={busy}
                onClick={() => setPendingFiles([])}
              >
                清空
              </button>
            </div>
            <div class="tags">
              {pendingFiles.map((file) => (
                <span
                  key={file.name}
                  class={MD_PATTERN.test(file.name) ? 'cf-badge tag md' : 'cf-badge tag'}
                >
                  <span class="tag-name" title={file.name}>
                    {file.name}
                  </span>
                  <button
                    type="button"
                    class="tag-del"
                    data-cf-action=""
                    disabled={busy}
                    aria-label={`移除 ${file.name}`}
                    onClick={() =>
                      setPendingFiles((prev) => prev.filter((item) => item !== file))
                    }
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <button
            class="cf-btn cf-btn-ghost cf-btn-sm paste-toggle"
            type="button"
            data-cf-action=""
            disabled={busy}
            aria-expanded={pasteOpen}
            onClick={() => {
              const next = !pasteOpen
              setPasteOpen(next)
              if (next) queueMicrotask(() => pasteInputRef.current?.focus())
            }}
          >
            <span class="chev">▸</span>
            <span>或直接粘贴 Markdown（支持 Cmd/Ctrl+V）</span>
          </button>

          <textarea
            ref={pasteInputRef}
            class="cf-textarea paste-input"
            hidden={!pasteOpen}
            placeholder="粘贴 Markdown 正文…"
            value={pasteText}
            onInput={(e) => {
              const val = e.currentTarget.value
              if (val.trim()) setSelectedStashId(null)
              setPasteText(val)
            }}
          />

          <div class="stash">
            <div class="stash-bar">
              <span class="stash-heading">
                {stashItems.length ? `缓存文章 · ${stashItems.length}` : '缓存文章'}
              </span>
              <div class="stash-actions">
                <button
                  class="cf-btn cf-btn-secondary cf-btn-sm stash-add"
                  type="button"
                  data-cf-action=""
                  disabled={busy}
                  onClick={() => stashFileInputRef.current?.click()}
                >
                  添加到缓存
                </button>
                {stashItems.length > 0 && (
                  <button
                    class={
                      confirmClear
                        ? 'cf-btn cf-btn-danger cf-btn-sm stash-clear confirming'
                        : 'cf-btn cf-btn-ghost cf-btn-sm stash-clear'
                    }
                    type="button"
                    data-cf-action=""
                    disabled={busy}
                    onClick={handleClearStash}
                  >
                    {confirmClear ? '确认清空' : '清空'}
                  </button>
                )}
              </div>
            </div>

            <input
              ref={stashFileInputRef}
              class="stash-file-input"
              type="file"
              multiple
              accept=".md,.markdown,image/*"
              hidden
              onChange={(e) => {
                const input = e.currentTarget
                const selected = input.files ? [...input.files] : []
                input.value = ''
                void handleAddStashFiles(selected)
              }}
            />

            {stashItems.length > 0 && (
              <div class="stash-list" role="list" aria-label="缓存文章列表">
                {stashItems.map((item) => {
                  const selected = selectedStashId === item.id
                  const metaParts = [
                    formatCharCount(item.charCount),
                    formatStashTime(item.updatedAt),
                  ]
                  if (item.assets.length) metaParts.push(`${item.assets.length} 图`)
                  return (
                    <div
                      key={item.id}
                      class={selected ? 'stash-row selected' : 'stash-row'}
                      role="listitem"
                    >
                      <button
                        class="stash-select"
                        type="button"
                        data-cf-action=""
                        disabled={busy}
                        aria-pressed={selected}
                        title={item.title}
                        onClick={() => handleToggleSelectStash(item.id)}
                      >
                        <span class="stash-check" aria-hidden="true">
                          {selected && <CheckIcon />}
                        </span>
                        <span class="stash-info">
                          <span class="stash-title">{item.title}</span>
                          <span class="stash-meta">{metaParts.join(' · ')}</span>
                        </span>
                      </button>
                      <button
                        class="cf-btn cf-btn-ghost cf-btn-icon stash-del"
                        type="button"
                        data-cf-action=""
                        disabled={busy}
                        aria-label={`删除缓存 ${item.title}`}
                        onClick={() => handleRemoveStash(item.id)}
                      >
                        ×
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div
            class={status.kind ? `status ${status.kind}` : 'status'}
            role="status"
            hidden={!status.text}
          >
            {status.text}
          </div>

          <div class="actions">
            <button
              class="cf-btn cf-btn-secondary diag"
              type="button"
              data-cf-action=""
              hidden={!diagnostic}
              onClick={handleCopyDiag}
            >
              复制诊断信息
            </button>
            <button
              class="cf-btn cf-btn-primary go"
              type="button"
              data-cf-action=""
              disabled={busy}
              onClick={handleImport}
            >
              {primaryLabel}
            </button>
          </div>

          <textarea
            ref={diagTextRef}
            class="cf-textarea diag-text"
            readOnly
            hidden={!diagVisible}
            value={diagnostic}
          />
        </div>
      </section>
    </>
  )
}

export interface MountedPanel {
  host: HTMLElement
  open: () => void
  close: () => void
  setStatus: (text: string, kind?: '' | 'ok' | 'warn' | 'error') => void
  setPlatform: (next: PlatformAdapter) => void
  destroy: () => void
}

export function mountPanel(
  doc: Document,
  {
    platform,
    run,
    stashStore,
  }: {
    platform: PlatformAdapter
    run: (payload: PanelRunPayload) => Promise<PanelOutcome>
    stashStore?: StashStore
  },
): MountedPanel {
  const host = doc.createElement('div')
  host.id = 'rin-folio'
  const root = host.attachShadow({ mode: 'open' })
  doc.body.append(host)
  const resolvedStashStore = stashStore ?? createDefaultStashStore(doc.defaultView)

  let api: {
    open: () => void
    close: () => void
    setStatus: (text: string, kind?: '' | 'ok' | 'warn' | 'error') => void
    setPlatform: (next: PlatformAdapter) => void
  } | null = null

  render(
    <PanelApp
      host={host}
      shadowRoot={root}
      doc={doc}
      initialPlatform={platform}
      stashStore={resolvedStashStore}
      run={run}
      onReady={(readyApi) => {
        api = readyApi
      }}
    />,
    root,
  )

  return {
    host,
    open: () => api?.open(),
    close: () => api?.close(),
    setStatus: (text, kind) => api?.setStatus(text, kind),
    setPlatform: (next) => api?.setPlatform(next),
    destroy() {
      render(null, root)
      host.remove()
    },
  }
}
