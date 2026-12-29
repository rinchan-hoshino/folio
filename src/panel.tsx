import { render } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { attachPanelPosition } from './position.ts'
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

const CSS = `
:host {
  all: initial;
  color-scheme: light dark;
  position: fixed;
  z-index: 2147483000;
  --bg: light-dark(#ffffffeb, #222326eb);
  --bg-soft: light-dark(#f5f6f8, #2b2d32);
  --bg-hover: light-dark(#eceef2, #34373e);
  --bg-active: light-dark(#e2e5ec, #3d414a);
  --border: light-dark(rgba(15, 23, 42, 0.11), rgba(255, 255, 255, 0.12));
  --border-strong: light-dark(rgba(15, 23, 42, 0.2), rgba(255, 255, 255, 0.22));
  --shadow: light-dark(0 10px 30px rgba(15, 23, 42, 0.12), 0 12px 34px rgba(0, 0, 0, 0.48));
  --shadow-sm: light-dark(0 4px 14px rgba(15, 23, 42, 0.10), 0 6px 18px rgba(0, 0, 0, 0.42));
  --text: light-dark(#18191c, #f2f3f5);
  --text-sub: light-dark(#5c6370, #a0a6b3);
  --text-muted: light-dark(#8b92a0, #767d8a);
  --accent: light-dark(#2563eb, #3b82f6);
  --accent-hover: light-dark(#1d4ed8, #2563eb);
  --accent-active: light-dark(#1e40af, #1d4ed8);
  --accent-soft: light-dark(rgba(37, 99, 235, 0.10), rgba(59, 130, 246, 0.18));
  --accent-soft-hover: light-dark(rgba(37, 99, 235, 0.14), rgba(59, 130, 246, 0.24));
  --accent-soft-active: light-dark(rgba(37, 99, 235, 0.20), rgba(59, 130, 246, 0.30));
  --ok-text: light-dark(#15803d, #4ade80);
  --ok-bg: light-dark(rgba(22, 163, 74, 0.10), rgba(74, 222, 128, 0.14));
  --warn-text: light-dark(#b45309, #fbbf24);
  --warn-bg: light-dark(rgba(217, 119, 6, 0.10), rgba(251, 191, 36, 0.14));
  --err-text: light-dark(#b91c1c, #f87171);
  --err-bg: light-dark(rgba(220, 38, 38, 0.10), rgba(248, 113, 113, 0.14));
  --err-active: light-dark(rgba(220, 38, 38, 0.18), rgba(248, 113, 113, 0.24));
  --ease-ui: 160ms cubic-bezier(0.22, 1, 0.36, 1);
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", "Microsoft YaHei", sans-serif;
}
@media (prefers-color-scheme: dark) {
  :host {
    --bg: #222326eb;
    --bg-soft: #2b2d32;
    --bg-hover: #34373e;
    --bg-active: #3d414a;
    --border: rgba(255, 255, 255, 0.12);
    --border-strong: rgba(255, 255, 255, 0.22);
    --shadow: 0 12px 34px rgba(0, 0, 0, 0.48);
    --shadow-sm: 0 6px 18px rgba(0, 0, 0, 0.42);
    --text: #f2f3f5;
    --text-sub: #a0a6b3;
    --text-muted: #767d8a;
    --accent: #3b82f6;
    --accent-hover: #2563eb;
    --accent-active: #1d4ed8;
    --accent-soft: rgba(59, 130, 246, 0.18);
    --accent-soft-hover: rgba(59, 130, 246, 0.24);
    --accent-soft-active: rgba(59, 130, 246, 0.30);
    --ok-text: #4ade80;
    --ok-bg: rgba(74, 222, 128, 0.14);
    --warn-text: #fbbf24;
    --warn-bg: rgba(251, 191, 36, 0.14);
    --err-text: #f87171;
    --err-bg: rgba(248, 113, 113, 0.14);
    --err-active: rgba(248, 113, 113, 0.24);
  }
}
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
button, [role="button"] { cursor: pointer; user-select: none; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; }
button:disabled, [role="button"][aria-disabled="true"] { cursor: default; }
button:focus-visible, [role="button"]:focus-visible, textarea:focus-visible {
  outline: 2px solid var(--accent); outline-offset: 2px;
}

.capsule {
  display: inline-flex; align-items: center; height: 34px; padding: 0 4px;
  background: var(--bg); color: var(--text);
  border: 1px solid var(--border); border-radius: 999px;
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(16px) saturate(1.2); -webkit-backdrop-filter: blur(16px) saturate(1.2);
  transition: border-color var(--ease-ui), box-shadow var(--ease-ui);
}
.capsule:hover { border-color: var(--border-strong); box-shadow: var(--shadow); }
.grip {
  display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 26px; border-radius: 999px; color: var(--text-muted);
  cursor: grab; touch-action: none;
  transition: background-color var(--ease-ui), color var(--ease-ui);
}
.grip:hover:not(:disabled) { color: var(--text-sub); background: var(--bg-soft); }
.grip:active:not(:disabled) { background: var(--bg-active); color: var(--text); }
.grip.dragging { cursor: grabbing; color: var(--text); }
.sep { width: 1px; height: 14px; background: var(--border); margin: 0 2px; }
.toggle {
  display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px 0 8px;
  border-radius: 999px; font-size: 12.5px; font-weight: 600; letter-spacing: -0.01em;
  transition: background-color var(--ease-ui), color var(--ease-ui), opacity var(--ease-ui);
}
.toggle:hover:not(:disabled) { background: var(--bg-soft); }
.toggle:active:not(:disabled) { background: var(--bg-active); }
.toggle:disabled { opacity: 0.5; cursor: default; }
.dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); flex-shrink: 0; }

.card {
  width: 320px; background: var(--bg); color: var(--text);
  border: 1px solid var(--border); border-radius: 14px;
  box-shadow: var(--shadow); overflow: hidden;
  backdrop-filter: blur(18px) saturate(1.25); -webkit-backdrop-filter: blur(18px) saturate(1.25);
  font-size: 13px; line-height: 1.45;
}
.head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 10px 9px 12px; border-bottom: 1px solid var(--border);
}
.head-drag {
  display: flex; align-items: center; gap: 7px; flex: 1; min-width: 0;
  cursor: grab; touch-action: none; user-select: none; padding: 2px 0;
}
.head-drag.dragging { cursor: grabbing; }
.brand { font-size: 12.5px; font-weight: 600; color: var(--text); letter-spacing: -0.01em; }
.badge {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 2px 8px; border-radius: 999px; background: var(--bg-soft);
  border: 1px solid var(--border); font-size: 11.5px; font-weight: 500; color: var(--text-sub);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.close {
  display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; border-radius: 7px; color: var(--text-muted); font-size: 16px;
  transition: background-color var(--ease-ui), color var(--ease-ui), opacity var(--ease-ui);
}
.close:hover:not(:disabled) { background: var(--bg-soft); color: var(--text); }
.close:active:not(:disabled) { background: var(--bg-active); color: var(--text); }
.close:disabled { opacity: 0.5; cursor: default; }

.body { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.theme-row {
  display: flex; align-items: center; gap: 8px;
}
.theme-label {
  font-size: 11.5px; font-weight: 500; color: var(--text-sub); white-space: nowrap;
}
.theme-group {
  display: grid; grid-template-columns: repeat(4, 1fr); flex: 1;
  border: 1px solid var(--border); border-radius: 7px;
  background: var(--bg-soft); overflow: hidden;
}
.theme-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  height: 28px; padding: 0 4px; font-size: 12px; font-weight: 500;
  color: var(--text-sub); background: transparent;
  border-right: 1px solid var(--border);
  transition: background-color var(--ease-ui), color var(--ease-ui), opacity var(--ease-ui);
}
.theme-btn:last-child { border-right: 0; }
.theme-btn:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); }
.theme-btn:active:not(:disabled) { background: var(--bg-active); color: var(--text); }
.theme-btn.active {
  background: var(--bg);
  background: color-mix(in srgb, var(--theme-accent, var(--accent)) 10%, var(--bg));
  color: var(--text); font-weight: 600;
  box-shadow: inset 0 0 0 1.5px var(--theme-accent, var(--accent));
}
.theme-btn.active:active:not(:disabled) {
  background: color-mix(in srgb, var(--theme-accent, var(--accent)) 16%, var(--bg));
}
.theme-btn:disabled { opacity: 0.5; cursor: default; }
.theme-dot {
  width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0;
}

.drop {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  padding: 14px 12px; border: 1.5px dashed var(--border-strong); border-radius: 10px;
  background: var(--bg-soft); color: var(--text-sub); text-align: center; cursor: pointer;
  transition: border-color var(--ease-ui), background-color var(--ease-ui), color var(--ease-ui), opacity var(--ease-ui);
}
.drop:hover:not([aria-disabled="true"]), .drop.over {
  border-color: var(--accent); background: var(--accent-soft); color: var(--text);
}
.drop:active:not([aria-disabled="true"]) {
  border-color: var(--accent); background: var(--accent-soft-active); color: var(--text);
}
.drop[aria-disabled="true"] { opacity: 0.5; cursor: default; }
.drop-title { font-size: 12.5px; font-weight: 500; color: var(--text); }
.drop-sub { font-size: 11.5px; color: var(--text-muted); }

.files { display: flex; flex-direction: column; gap: 6px; }
.files-bar { display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; color: var(--text-sub); }
.clear {
  font-size: 11.5px; color: var(--text-muted); padding: 2px 6px; border-radius: 5px;
  transition: background-color var(--ease-ui), color var(--ease-ui), opacity var(--ease-ui);
}
.clear:hover:not(:disabled) { color: var(--err-text); background: var(--err-bg); }
.clear:active:not(:disabled) { color: var(--err-text); background: var(--err-active); }
.clear:disabled { opacity: 0.5; cursor: default; }
.tags { display: flex; flex-wrap: wrap; gap: 5px; max-height: 90px; overflow-y: auto; }
.tag {
  display: inline-flex; align-items: center; gap: 4px; max-width: 100%;
  padding: 2px 7px; border-radius: 6px; background: var(--bg-soft);
  border: 1px solid var(--border); font-size: 11.5px; color: var(--text);
}
.tag.md { border-color: var(--accent); background: var(--accent-soft); }
.tag-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 210px; }
.tag-del {
  display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; border-radius: 4px;
  color: var(--text-muted); font-size: 13px; line-height: 1;
  transition: background-color var(--ease-ui), color var(--ease-ui), opacity var(--ease-ui);
}
.tag-del:hover:not(:disabled) { color: var(--err-text); background: var(--err-bg); }
.tag-del:active:not(:disabled) { color: var(--err-text); background: var(--err-active); }
.tag-del:disabled { opacity: 0.5; cursor: default; }

.paste-toggle {
  display: inline-flex; align-items: center; gap: 5px; align-self: flex-start;
  padding: 2px 4px; margin-left: -4px; border-radius: 5px;
  font-size: 12px; color: var(--text-sub);
  transition: background-color var(--ease-ui), color var(--ease-ui), opacity var(--ease-ui);
}
.paste-toggle:hover:not(:disabled) { color: var(--text); background: var(--bg-soft); }
.paste-toggle:active:not(:disabled) { color: var(--text); background: var(--bg-active); }
.paste-toggle:disabled { opacity: 0.5; cursor: default; }
.chev { display: inline-block; transition: transform var(--ease-ui); }
.paste-toggle[aria-expanded="true"] .chev { transform: rotate(90deg); }
.paste-input {
  width: 100%; min-height: 84px; max-height: 180px; resize: vertical;
  padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border);
  background: var(--bg-soft); color: var(--text);
  font-size: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.stash {
  display: flex; flex-direction: column; gap: 6px;
  padding-top: 10px; border-top: 1px solid var(--border);
}
.stash-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 24px;
}
.stash-heading {
  font-size: 12px; font-weight: 600; color: var(--text-sub);
  font-variant-numeric: tabular-nums;
}
.stash-actions {
  display: inline-flex; align-items: center; gap: 4px;
}
.stash-add {
  display: inline-flex; align-items: center; justify-content: center;
  height: 24px; padding: 0 8px; border-radius: 6px;
  font-size: 11.5px; font-weight: 500;
  background: var(--bg-soft); border: 1px solid var(--border); color: var(--text);
  white-space: nowrap;
  transition: background-color var(--ease-ui), border-color var(--ease-ui), color var(--ease-ui), opacity var(--ease-ui);
}
.stash-add:hover:not(:disabled) { background: var(--bg-hover); border-color: var(--border-strong); }
.stash-add:active:not(:disabled) { background: var(--bg-active); border-color: var(--border-strong); }
.stash-add:disabled { opacity: 0.5; cursor: default; }
.stash-clear {
  display: inline-flex; align-items: center; justify-content: center;
  height: 24px; padding: 0 6px; border-radius: 6px;
  font-size: 11.5px; color: var(--text-muted); white-space: nowrap;
  transition: background-color var(--ease-ui), color var(--ease-ui), opacity var(--ease-ui);
}
.stash-clear:hover:not(:disabled) { color: var(--err-text); background: var(--err-bg); }
.stash-clear:active:not(:disabled) { color: var(--err-text); background: var(--err-active); }
.stash-clear.confirming {
  color: var(--err-text); background: var(--err-bg); font-weight: 600;
}
.stash-clear.confirming:active:not(:disabled) { background: var(--err-active); }
.stash-clear:disabled { opacity: 0.5; cursor: default; }
.stash-list {
  display: flex; flex-direction: column; gap: 4px;
  max-height: 156px; overflow-y: auto;
}
.stash-row {
  display: flex; align-items: center; gap: 4px;
  border-radius: 7px; background: var(--bg-soft); border: 1px solid var(--border);
  overflow: hidden;
  transition: border-color var(--ease-ui), background-color var(--ease-ui);
}
.stash-row:hover { border-color: var(--border-strong); background: var(--bg-hover); }
.stash-row.selected {
  border-color: var(--accent); background: var(--accent-soft);
}
.stash-row.selected:hover {
  border-color: var(--accent); background: var(--accent-soft-hover);
}
.stash-select {
  flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px;
  padding: 6px 4px 6px 8px; text-align: left;
  transition: background-color var(--ease-ui), opacity var(--ease-ui);
}
.stash-select:active:not(:disabled) { background: var(--bg-active); }
.stash-row.selected .stash-select:active:not(:disabled) { background: var(--accent-soft-active); }
.stash-select:disabled { opacity: 0.5; cursor: default; }
.stash-check {
  display: inline-flex; align-items: center; justify-content: center;
  width: 14px; height: 14px; border-radius: 50%; flex-shrink: 0;
  border: 1.5px solid var(--border-strong); background: transparent; color: #fff;
  transition: border-color var(--ease-ui), background-color var(--ease-ui);
}
.stash-row.selected .stash-check {
  border-color: var(--accent); background: var(--accent);
}
.stash-info {
  flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px;
}
.stash-title {
  font-size: 12.5px; font-weight: 500; color: var(--text);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.stash-meta {
  font-size: 11px; color: var(--text-muted); font-variant-numeric: tabular-nums;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.stash-del {
  display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; margin-right: 4px; border-radius: 5px;
  color: var(--text-muted); font-size: 14px; flex-shrink: 0;
  transition: background-color var(--ease-ui), color var(--ease-ui), opacity var(--ease-ui);
}
.stash-del:hover:not(:disabled) { color: var(--err-text); background: var(--err-bg); }
.stash-del:active:not(:disabled) { color: var(--err-text); background: var(--err-active); }
.stash-del:disabled { opacity: 0.5; cursor: default; }

.status {
  padding: 8px 10px; border-radius: 8px; font-size: 12px; line-height: 1.5;
  background: var(--bg-soft); color: var(--text-sub); word-break: break-word;
  white-space: pre-line;
}
.status.ok { background: var(--ok-bg); color: var(--ok-text); }
.status.warn { background: var(--warn-bg); color: var(--warn-text); }
.status.error { background: var(--err-bg); color: var(--err-text); }

.actions { display: flex; gap: 8px; }
.go {
  flex: 1; height: 34px; padding: 0 14px; border-radius: 9px;
  background: var(--accent); color: #fff; font-size: 13px; font-weight: 500;
  transition: background-color var(--ease-ui), opacity var(--ease-ui);
}
.go:hover:not(:disabled) { background: var(--accent-hover); }
.go:active:not(:disabled) { background: var(--accent-active); }
.go:disabled { opacity: 0.6; cursor: default; }
.diag {
  height: 34px; padding: 0 11px; border-radius: 9px; font-size: 12px; font-weight: 500;
  background: var(--bg-soft); border: 1px solid var(--border); color: var(--text-sub);
  white-space: nowrap;
  transition: background-color var(--ease-ui), border-color var(--ease-ui), color var(--ease-ui), opacity var(--ease-ui);
}
.diag:hover:not(:disabled) { background: var(--bg-hover); border-color: var(--border-strong); color: var(--text); }
.diag:active:not(:disabled) { background: var(--bg-active); border-color: var(--border-strong); color: var(--text); }
.diag:disabled { opacity: 0.5; cursor: default; }

@media (prefers-reduced-motion: reduce) {
  .capsule, .grip, .toggle, .close, .theme-btn, .drop, .clear, .tag-del,
  .paste-toggle, .chev, .stash-add, .stash-clear, .stash-row, .stash-select,
  .stash-check, .stash-del, .go, .diag { transition: none; }
}

.diag-text {
  width: 100%; height: 88px; padding: 8px; border-radius: 8px;
  border: 1px solid var(--border); background: var(--bg-soft); color: var(--text);
  font-size: 11px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
`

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

function PanelApp({ host, doc, initialPlatform, stashStore, run, onReady }: PanelAppProps) {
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
      <div class="capsule" hidden={isOpen}>
        <button
          ref={gripRef}
          class="grip"
          type="button"
          aria-label="拖动或用方向键移动面板"
        >
          <GripIcon />
        </button>
        <span class="sep" aria-hidden="true" />
        <button class="toggle" type="button" onClick={open}>
          <span class="dot" />
          <span>Folio</span>
        </button>
      </div>

      <section class="card" hidden={!isOpen} aria-label="Folio 导入面板">
        <header class="head">
          <div ref={headDragRef} class="head-drag" tabIndex={0} aria-label="拖动面板">
            <span style={{ color: 'var(--text-muted)', display: 'inline-flex' }}>
              <GripIcon />
            </span>
            <span class="brand">Folio</span>
            <span class="badge">
              <span class="dot" />
              <span class="platform-name">{platformName}</span>
            </span>
          </div>
          <button class="close" type="button" aria-label="关闭面板" onClick={close}>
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
                class="clear"
                type="button"
                disabled={busy}
                onClick={() => setPendingFiles([])}
              >
                清空
              </button>
            </div>
            <div class="tags">
              {pendingFiles.map((file) => (
                <span key={file.name} class={MD_PATTERN.test(file.name) ? 'tag md' : 'tag'}>
                  <span class="tag-name" title={file.name}>
                    {file.name}
                  </span>
                  <button
                    type="button"
                    class="tag-del"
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
            class="paste-toggle"
            type="button"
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
            class="paste-input"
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
                  class="stash-add"
                  type="button"
                  disabled={busy}
                  onClick={() => stashFileInputRef.current?.click()}
                >
                  添加到缓存
                </button>
                {stashItems.length > 0 && (
                  <button
                    class={confirmClear ? 'stash-clear confirming' : 'stash-clear'}
                    type="button"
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
                        class="stash-del"
                        type="button"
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
              class="diag"
              type="button"
              hidden={!diagnostic}
              onClick={handleCopyDiag}
            >
              复制诊断信息
            </button>
            <button class="go" type="button" disabled={busy} onClick={handleImport}>
              {primaryLabel}
            </button>
          </div>

          <textarea
            ref={diagTextRef}
            class="diag-text"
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
