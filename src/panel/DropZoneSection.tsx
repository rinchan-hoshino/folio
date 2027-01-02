import type { RefObject } from 'preact'
import { MD_PATTERN } from '../utils.ts'

interface DropZoneSectionProps {
  pendingFiles: File[]
  dragOver: boolean
  busy: boolean
  fileInputRef: RefObject<HTMLInputElement | null>
  onDragOverChange: (over: boolean) => void
  onAddFiles: (files: FileList | File[] | null | undefined) => void
  onClearFiles: () => void
  onRemoveFile: (file: File) => void
}

export function DropZoneSection({
  pendingFiles,
  dragOver,
  busy,
  fileInputRef,
  onDragOverChange,
  onAddFiles,
  onClearFiles,
  onRemoveFile,
}: DropZoneSectionProps) {
  const mdCount = pendingFiles.filter((f) => MD_PATTERN.test(f.name)).length
  const imgCount = pendingFiles.length - mdCount
  const summaryParts: string[] = []
  if (mdCount) summaryParts.push(`主稿 ${mdCount}`)
  if (imgCount) summaryParts.push(`图片 ${imgCount}`)

  return (
    <>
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
          onDragOverChange(true)
        }}
        onDragLeave={() => onDragOverChange(false)}
        onDrop={(e) => {
          e.preventDefault()
          onDragOverChange(false)
          if (!busy) onAddFiles(e.dataTransfer?.files)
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
          onAddFiles(input.files)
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
            onClick={onClearFiles}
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
                onClick={() => onRemoveFile(file)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </div>
    </>
  )
}
