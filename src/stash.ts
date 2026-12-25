const MD_PATTERN = /\.(md|markdown)$/i
const SAFE_DATA_IMAGE = /^data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+$/i

export const STASH_STORAGE_KEY = 'folio.stash.v1'
export const MAX_STASH_ITEMS = 20
export const MAX_ITEM_ASSETS_BYTES = 4 * 1024 * 1024
export const MAX_STASH_BYTES = 8 * 1024 * 1024

declare const GM_getValue:
  | (<T = unknown>(key: string, defaultValue?: T) => T)
  | undefined
declare const GM_setValue:
  | ((key: string, value: unknown) => void)
  | undefined
declare const GM_addValueChangeListener:
  | ((
      key: string,
      callback: (name: string, oldValue: unknown, newValue: unknown, remote: boolean) => void,
    ) => number | string)
  | undefined
declare const GM_removeValueChangeListener:
  | ((listenerId: number | string) => void)
  | undefined

export interface StashAsset {
  name: string
  type: string
  dataUrl: string
}

export interface StashItem {
  id: string
  title: string
  markdown: string
  sourceName?: string
  charCount: number
  assets: StashAsset[]
  updatedAt: number
}

export interface StashSaveInput {
  markdown: string
  sourceName?: string
  fallbackTitle?: string
  assets?: StashAsset[]
  warning?: string
  now?: number
}

export interface StashSaveResult {
  item: StashItem
  items: StashItem[]
  warning?: string
}

export interface StashBackend {
  getRaw: () => unknown
  setRaw: (raw: string) => void
  subscribe?: (onRawChange: (raw: unknown) => void) => () => void
}

export interface StashStore {
  load: () => StashItem[]
  save: (input: StashSaveInput) => StashSaveResult
  remove: (id: string) => StashItem[]
  clear: () => StashItem[]
  subscribe: (listener: (items: StashItem[]) => void) => () => void
}

export function normalizeMarkdown(markdown: string): string {
  return String(markdown ?? '').replace(/\r\n?/g, '\n').trim()
}

export function countMarkdownChars(markdown: string): number {
  return normalizeMarkdown(markdown).replace(/\s+/g, '').length
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__|\*|_|~~)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function extractStashTitle(markdown: string, fallbackTitle = ''): string {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n')
  let inFence: string | null = null
  let firstNonEmpty = ''

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed)
    if (fenceMatch) {
      const marker = fenceMatch[1][0]
      if (!inFence) {
        inFence = marker
      } else if (inFence === marker) {
        inFence = null
      }
      continue
    }
    if (inFence) continue
    if (!trimmed) continue

    const h1Match = /^#\s+(.+?)(?:\s+#+\s*)?$/.exec(trimmed)
    if (h1Match) {
      const h1 = stripInlineMarkdown(h1Match[1])
      if (h1) return h1
    }

    if (!firstNonEmpty) {
      const cleaned = stripInlineMarkdown(
        trimmed.replace(/^(?:#{1,6}\s+|>\s+|[-*+]\s+|\d+\.\s+)/, ''),
      )
      if (cleaned) firstNonEmpty = cleaned
    }
  }

  const cleanFallback = fallbackTitle.trim()
  if (cleanFallback) return cleanFallback
  if (firstNonEmpty) {
    return firstNonEmpty.length > 48 ? `${firstNonEmpty.slice(0, 48)}…` : firstNonEmpty
  }
  return '未命名文章'
}

export function formatCharCount(count: number): string {
  if (count >= 1000) {
    const k = (count / 1000).toFixed(1).replace(/\.0$/, '')
    return `${k}k 字`
  }
  return `${count} 字`
}

export function formatStashTime(updatedAt: number, now = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - updatedAt) / 1000))
  if (diffSec < 60) return '刚刚'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} 分钟前`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour} 小时前`
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay < 7) return `${diffDay} 天前`
  const date = new Date(updatedAt)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${month}-${day}`
}

function isValidAsset(value: unknown): value is StashAsset {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.name === 'string' &&
    candidate.name.length > 0 &&
    typeof candidate.type === 'string' &&
    typeof candidate.dataUrl === 'string' &&
    SAFE_DATA_IMAGE.test(candidate.dataUrl)
  )
}

function parseStashItems(raw: unknown): StashItem[] {
  let parsed: unknown = raw
  if (typeof raw === 'string') {
    if (!raw.trim()) return []
    try {
      parsed = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (!Array.isArray(parsed)) return []

  const items: StashItem[] = []
  for (const entry of parsed) {
    if (!entry || typeof entry !== 'object') continue
    const obj = entry as Record<string, unknown>
    if (typeof obj.id !== 'string' || typeof obj.markdown !== 'string') continue
    if (!obj.markdown.trim()) continue
    const title =
      typeof obj.title === 'string' && obj.title.trim()
        ? obj.title.trim()
        : extractStashTitle(obj.markdown)
    const assets = Array.isArray(obj.assets) ? obj.assets.filter(isValidAsset) : []
    const charCount =
      typeof obj.charCount === 'number' && Number.isFinite(obj.charCount) && obj.charCount >= 0
        ? obj.charCount
        : countMarkdownChars(obj.markdown)
    const updatedAt =
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : 0
    const sourceName =
      typeof obj.sourceName === 'string' && obj.sourceName.trim() ? obj.sourceName : undefined

    items.push({
      id: obj.id,
      title,
      markdown: obj.markdown,
      sourceName,
      charCount,
      assets,
      updatedAt,
    })
  }
  return items.slice(0, MAX_STASH_ITEMS)
}

function makeStashId(now: number): string {
  const rand = Math.random().toString(36).slice(2, 8)
  return `s-${now.toString(36)}-${rand}`
}

function readFileAsDataUrl(file: File, win?: Window | null): Promise<string> {
  return new Promise((resolve, reject) => {
    const FileReaderCtor =
      (win as unknown as { FileReader?: typeof FileReader } | null | undefined)?.FileReader ??
      globalThis.FileReader
    const reader = new FileReaderCtor()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error(`读取图片失败：${file.name}`))
    reader.readAsDataURL(file)
  })
}

function readFileAsText(file: File, win?: Window | null): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text()
  }
  return new Promise((resolve, reject) => {
    const FileReaderCtor =
      (win as unknown as { FileReader?: typeof FileReader } | null | undefined)?.FileReader ??
      globalThis.FileReader
    const reader = new FileReaderCtor()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error(`读取文件失败：${file.name}`))
    reader.readAsText(file)
  })
}

export async function filesToStashPayload(
  files: File[],
  text: string,
  win?: Window | null,
): Promise<{
  markdown: string
  sourceName?: string
  fallbackTitle?: string
  assets: StashAsset[]
  warning?: string
}> {
  const mdFile = files.find((file) => MD_PATTERN.test(file.name))
  const markdown = mdFile ? await readFileAsText(mdFile, win) : text
  if (!markdown.trim()) {
    throw new Error('请先拖入 .md 文件，或粘贴 Markdown 文本')
  }

  const imageFiles = files.filter((file) => file !== mdFile)
  if (!imageFiles.length) {
    return {
      markdown,
      sourceName: mdFile?.name,
      fallbackTitle: mdFile ? mdFile.name.replace(MD_PATTERN, '') : undefined,
      assets: [],
    }
  }

  const totalBytes = imageFiles.reduce((sum, file) => sum + file.size, 0)
  if (totalBytes > MAX_ITEM_ASSETS_BYTES) {
    return {
      markdown,
      sourceName: mdFile?.name,
      fallbackTitle: mdFile ? mdFile.name.replace(MD_PATTERN, '') : undefined,
      assets: [],
      warning: '本地图片超过 4 MB，暂存仅保留正文',
    }
  }

  const assets: StashAsset[] = []
  let totalEncodedChars = 0
  const maxEncodedChars = Math.ceil(MAX_ITEM_ASSETS_BYTES * 1.4)
  for (const file of imageFiles) {
    const dataUrl = await readFileAsDataUrl(file, win)
    if (!SAFE_DATA_IMAGE.test(dataUrl)) continue
    totalEncodedChars += dataUrl.length
    if (totalEncodedChars > maxEncodedChars) {
      return {
        markdown,
        sourceName: mdFile?.name,
        fallbackTitle: mdFile ? mdFile.name.replace(MD_PATTERN, '') : undefined,
        assets: [],
        warning: '本地图片超过 4 MB，暂存仅保留正文',
      }
    }
    assets.push({
      name: file.name,
      type: file.type || 'image/png',
      dataUrl,
    })
  }

  return {
    markdown,
    sourceName: mdFile?.name,
    fallbackTitle: mdFile ? mdFile.name.replace(MD_PATTERN, '') : undefined,
    assets,
  }
}

export function stashAssetsToFiles(
  assets: StashAsset[],
  win?: Window | null,
): File[] {
  const FileCtor =
    (win as unknown as { File?: typeof File } | null | undefined)?.File ?? globalThis.File
  const result: File[] = []
  for (const asset of assets) {
    const commaIdx = asset.dataUrl.indexOf(',')
    if (commaIdx === -1) continue
    const b64 = asset.dataUrl.slice(commaIdx + 1)
    const binary = globalThis.atob(b64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    result.push(new FileCtor([bytes], asset.name, { type: asset.type || 'image/png' }))
  }
  return result
}

export function createMemoryStashBackend(): StashBackend {
  let raw = '[]'
  return {
    getRaw: () => raw,
    setRaw: (next) => {
      raw = next
    },
  }
}

export function createDefaultStashBackend(win?: Window | null): StashBackend {
  if (typeof GM_getValue === 'function' && typeof GM_setValue === 'function') {
    const gmGet = GM_getValue
    const gmSet = GM_setValue
    const gmAdd = typeof GM_addValueChangeListener === 'function' ? GM_addValueChangeListener : null
    const gmRemove =
      typeof GM_removeValueChangeListener === 'function' ? GM_removeValueChangeListener : null

    return {
      getRaw: () => gmGet(STASH_STORAGE_KEY, '[]'),
      setRaw: (raw) => gmSet(STASH_STORAGE_KEY, raw),
      subscribe: gmAdd
        ? (onRawChange) => {
            const listenerId = gmAdd(STASH_STORAGE_KEY, (_name, _oldVal, newVal) => {
              onRawChange(newVal)
            })
            return () => {
              gmRemove?.(listenerId)
            }
          }
        : undefined,
    }
  }

  let storage: Storage | null
  try {
    storage = win?.localStorage ?? null
    if (storage) {
      storage.getItem(STASH_STORAGE_KEY)
    }
  } catch {
    storage = null
  }

  if (storage) {
    const local = storage
    return {
      getRaw: () => local.getItem(STASH_STORAGE_KEY) ?? '[]',
      setRaw: (raw) => local.setItem(STASH_STORAGE_KEY, raw),
      subscribe: win
        ? (onRawChange) => {
            const onStorage = (event: StorageEvent) => {
              if (event.key === STASH_STORAGE_KEY) {
                onRawChange(event.newValue ?? '[]')
              }
            }
            win.addEventListener('storage', onStorage)
            return () => win.removeEventListener('storage', onStorage)
          }
        : undefined,
    }
  }

  return createMemoryStashBackend()
}

export function createStashStore(backend: StashBackend): StashStore {
  const listeners = new Set<(items: StashItem[]) => void>()

  const notify = (items: StashItem[]) => {
    for (const listener of listeners) {
      listener(items)
    }
  }

  const persist = (items: StashItem[]): { items: StashItem[]; trimmed: boolean } => {
    const next = [...items]
    let trimmed = false
    let serialized = JSON.stringify(next)

    while (serialized.length > MAX_STASH_BYTES && next.length > 1) {
      next.pop()
      trimmed = true
      serialized = JSON.stringify(next)
    }

    try {
      backend.setRaw(serialized)
      return { items: next, trimmed }
    } catch (error) {
      while (next.length > 1) {
        next.pop()
        trimmed = true
        try {
          backend.setRaw(JSON.stringify(next))
          return { items: next, trimmed }
        } catch {
          /* continue evicting older items */
        }
      }
      throw new Error(
        `暂存写入失败，请先清空部分暂存文章（${error instanceof Error ? error.message : String(error)}）`,
        { cause: error },
      )
    }
  }

  return {
    load() {
      return parseStashItems(backend.getRaw())
    },

    save({ markdown, sourceName, fallbackTitle, assets = [], warning, now = Date.now() }) {
      const normalized = normalizeMarkdown(markdown)
      if (!normalized) {
        throw new Error('没有可暂存的 Markdown 内容')
      }

      const current = parseStashItems(backend.getRaw())
      const existingIndex = current.findIndex(
        (entry) => normalizeMarkdown(entry.markdown) === normalized,
      )
      const existing = existingIndex >= 0 ? current[existingIndex] : null
      const mergedAssets = assets.length > 0 ? assets : existing?.assets ?? []
      const mergedSourceName = sourceName ?? existing?.sourceName

      const item: StashItem = {
        id: existing?.id ?? makeStashId(now),
        title: extractStashTitle(markdown, fallbackTitle ?? existing?.title ?? ''),
        markdown,
        sourceName: mergedSourceName,
        charCount: countMarkdownChars(markdown),
        assets: mergedAssets,
        updatedAt: now,
      }

      const deduped = current.filter((_, index) => index !== existingIndex)
      const next = [item, ...deduped].slice(0, MAX_STASH_ITEMS)
      const persisted = persist(next)
      notify(persisted.items)

      const warnings: string[] = []
      if (warning) warnings.push(warning)
      if (persisted.trimmed) warnings.push('暂存空间接近上限，已自动移除较早条目')

      return {
        item,
        items: persisted.items,
        warning: warnings.length ? warnings.join('；') : undefined,
      }
    },

    remove(id: string) {
      const current = parseStashItems(backend.getRaw())
      const next = current.filter((item) => item.id !== id)
      backend.setRaw(JSON.stringify(next))
      notify(next)
      return next
    },

    clear() {
      backend.setRaw('[]')
      notify([])
      return []
    },

    subscribe(listener) {
      listeners.add(listener)
      const unsubscribeBackend = backend.subscribe?.((raw) => {
        listener(parseStashItems(raw))
      })
      return () => {
        listeners.delete(listener)
        unsubscribeBackend?.()
      }
    },
  }
}

export function createDefaultStashStore(win?: Window | null): StashStore {
  return createStashStore(createDefaultStashBackend(win))
}
