import { useEffect, useRef, useState } from 'preact/hooks'
import { attachPanelPosition, type PositionController } from '../position.ts'
import { attachReleaseActions } from '../release-action.ts'
import {
  filesToStashPayload,
  stashAssetsToFiles,
  type StashItem,
  type StashStore,
} from '../stash.ts'
import { loadWechatTheme, saveWechatTheme } from '../themes/wechat-themes.ts'
import type { PanelOutcome, PanelRunPayload, PlatformAdapter, WechatThemeId } from '../types.ts'
import { MD_PATTERN } from '../utils.ts'
import { DropZoneSection } from './DropZoneSection.tsx'
import { GripIcon, mergePendingFiles } from './icons.tsx'
import { StashSection } from './StashSection.tsx'
import { PANEL_SHADOW_CSS } from './styles.ts'
import { ThemeSwitcher } from './ThemeSwitcher.tsx'

export interface PanelApi {
  open: () => void
  close: () => void
  setStatus: (text: string, kind?: '' | 'ok' | 'warn' | 'error') => void
  setPlatform: (next: PlatformAdapter) => void
}

interface PanelAppProps {
  host: HTMLElement
  shadowRoot: ShadowRoot
  doc: Document
  initialPlatform: PlatformAdapter
  stashStore: StashStore
  run: (payload: PanelRunPayload) => Promise<PanelOutcome>
  onReady: (api: PanelApi) => void
}

export function PanelApp({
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
  const positionControllerRef = useRef<PositionController | null>(null)
  const hideTimerRef = useRef<number | null>(null)
  const confirmTimerRef = useRef<number | null>(null)
  const isOpenRef = useRef(isOpen)
  const busyRef = useRef(busy)
  const hasErrorRef = useRef(false)
  isOpenRef.current = isOpen
  busyRef.current = busy
  hasErrorRef.current = status.kind === 'error' && Boolean(status.text)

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

  onReady({ open, close, setStatus, setPlatform })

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
    positionControllerRef.current = positionController
    return () => {
      clearHideTimer()
      positionControllerRef.current = null
      positionController.destroy()
    }
  }, [host])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (event.key === 'Escape' && isOpenRef.current) close()
    }
    const onPointerDownOutside = (event: PointerEvent) => {
      if (!isOpenRef.current || busyRef.current || hasErrorRef.current) return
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
      setStatus('请至少选一个 .md 文件再暂存', 'error')
      return
    }

    try {
      const payload = await filesToStashPayload(list, '', doc.defaultView)
      const saved = stashStore.save(payload)
      setStashItems(saved.items)
      if (saved.warning) {
        setStatus(`✓ 已暂存「${saved.item.title}」\n${saved.warning}`, 'warn')
      } else {
        setStatus(`✓ 已暂存「${saved.item.title}」`, 'ok')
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
    setStatus('✓ 已清空暂存', 'ok')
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

  const platformName = platform?.name ?? '当前平台'
  const primaryLabel = busy
    ? progressText || '准备中…'
    : selectedStash
      ? `导入选中 · ${platformName}`
      : `导入到 ${platformName}`

  return (
    <>
      <style>{PANEL_SHADOW_CSS}</style>
      <div
        class="cf-glass-panel capsule"
        hidden={isOpen}
        onDblClick={() => positionControllerRef.current?.reset()}
      >
        <button
          ref={gripRef}
          class="cf-btn cf-btn-ghost cf-btn-icon grip"
          type="button"
          aria-label="拖动或用方向键移动面板，双击归位"
          title="拖动或用方向键移动面板，双击归位"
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
          <div
            ref={headDragRef}
            class="head-drag"
            tabIndex={0}
            aria-label="拖动或用方向键移动面板"
            title="拖动或用方向键移动面板"
          >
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
            <ThemeSwitcher
              value={wechatTheme}
              disabled={busy}
              onChange={(themeId) => {
                setWechatTheme(themeId)
                saveWechatTheme(doc.defaultView?.localStorage, themeId)
              }}
            />
          )}

          <DropZoneSection
            pendingFiles={pendingFiles}
            dragOver={dragOver}
            busy={busy}
            fileInputRef={fileInputRef}
            onDragOverChange={setDragOver}
            onAddFiles={addFiles}
            onClearFiles={() => setPendingFiles([])}
            onRemoveFile={(file) =>
              setPendingFiles((prev) => prev.filter((item) => item !== file))
            }
          />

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

          <StashSection
            items={stashItems}
            selectedId={selectedStashId}
            confirmClear={confirmClear}
            busy={busy}
            fileInputRef={stashFileInputRef}
            onAddFiles={(selected) => {
              void handleAddStashFiles(selected)
            }}
            onToggleSelect={handleToggleSelectStash}
            onRemove={handleRemoveStash}
            onClear={handleClearStash}
          />

          <div
            class={status.kind ? `status ${status.kind}` : 'status'}
            role={status.kind === 'error' ? 'alert' : 'status'}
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
