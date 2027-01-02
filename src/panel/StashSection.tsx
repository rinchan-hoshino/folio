import type { RefObject } from 'preact'
import { formatCharCount, formatStashTime, type StashItem } from '../stash.ts'
import { CheckIcon } from './icons.tsx'

interface StashSectionProps {
  items: StashItem[]
  selectedId: string | null
  confirmClear: boolean
  busy: boolean
  fileInputRef: RefObject<HTMLInputElement | null>
  onAddFiles: (files: File[]) => void
  onToggleSelect: (id: string) => void
  onRemove: (id: string) => void
  onClear: () => void
}

export function StashSection({
  items,
  selectedId,
  confirmClear,
  busy,
  fileInputRef,
  onAddFiles,
  onToggleSelect,
  onRemove,
  onClear,
}: StashSectionProps) {
  return (
    <div class="stash">
      <div class="stash-bar">
        <span class="stash-heading">
          {items.length ? `暂存文章 · ${items.length}` : '暂存文章'}
        </span>
        <div class="stash-actions">
          <button
            class="cf-btn cf-btn-secondary cf-btn-sm stash-add"
            type="button"
            data-cf-action=""
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
          >
            添加到暂存
          </button>
          {items.length > 0 && (
            <button
              class={
                confirmClear
                  ? 'cf-btn cf-btn-danger cf-btn-sm stash-clear confirming'
                  : 'cf-btn cf-btn-ghost cf-btn-sm stash-clear'
              }
              type="button"
              data-cf-action=""
              disabled={busy}
              onClick={onClear}
            >
              {confirmClear ? '确认清空' : '清空'}
            </button>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        class="stash-file-input"
        type="file"
        multiple
        accept=".md,.markdown,image/*"
        hidden
        onChange={(e) => {
          const input = e.currentTarget
          const selected = input.files ? [...input.files] : []
          input.value = ''
          onAddFiles(selected)
        }}
      />

      {items.length > 0 && (
        <div class="stash-list" role="list" aria-label="暂存文章列表">
          {items.map((item) => {
            const selected = selectedId === item.id
            const metaParts = [formatCharCount(item.charCount), formatStashTime(item.updatedAt)]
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
                  onClick={() => onToggleSelect(item.id)}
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
                  aria-label={`删除暂存 ${item.title}`}
                  onClick={() => onRemove(item.id)}
                >
                  ×
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
