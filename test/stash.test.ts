import { JSDOM } from 'jsdom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountPanel } from '../src/panel.tsx'
import wechat from '../src/platforms/wechat.ts'
import zhihu from '../src/platforms/zhihu.ts'
import {
  createDefaultStashBackend,
  createMemoryStashBackend,
  createStashStore,
  extractStashTitle,
  filesToStashPayload,
  formatCharCount,
  formatStashTime,
  MAX_ITEM_ASSETS_BYTES,
  MAX_STASH_ITEMS,
  STASH_STORAGE_KEY,
  stashAssetsToFiles,
  type StashBackend,
} from '../src/stash.ts'
import type { PanelRunPayload } from '../src/types.ts'

const TINY_PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const TINY_PNG_DATA_URL = `data:image/png;base64,${TINY_PNG_B64}`

describe('stash title and metadata formatting', () => {
  it('extracts H1 title outside code fences, falls back to filename or truncated first line', () => {
    expect(extractStashTitle('# **本周** `复盘` 笔记\n\n正文内容')).toBe('本周 复盘 笔记')
    expect(
      extractStashTitle('```bash\n# not a heading\n```\n\n# 真实主标题\n\n正文'),
    ).toBe('真实主标题')
    expect(extractStashTitle('没有一级标题的正文段落', '文件名兜底')).toBe('文件名兜底')
    expect(extractStashTitle('## 二级标题作为首行\n\n更多正文')).toBe('二级标题作为首行')
    const longLine = '这是一段超过四十八个字符长度的非常非常长没有设置一级标题也没有文件名的纯文本首行内容用来测试截断效果'
    expect(extractStashTitle(longLine)).toBe(`${longLine.slice(0, 48)}…`)
    expect(extractStashTitle('   \n  ')).toBe('未命名文章')
  })

  it('formats character counts and relative timestamps compactly', () => {
    expect(formatCharCount(420)).toBe('420 字')
    expect(formatCharCount(1000)).toBe('1k 字')
    expect(formatCharCount(1840)).toBe('1.8k 字')
    const now = new Date('2026-12-25T10:00:00Z').getTime()
    expect(formatStashTime(now - 20_000, now)).toBe('刚刚')
    expect(formatStashTime(now - 5 * 60_000, now)).toBe('5 分钟前')
    expect(formatStashTime(now - 3 * 3600_000, now)).toBe('3 小时前')
    expect(formatStashTime(now - 2 * 86400_000, now)).toBe('2 天前')
    expect(formatStashTime(now - 10 * 86400_000, now)).toMatch(/^\d{2}-\d{2}$/)
  })
})

describe('stash store core operations', () => {
  it('deduplicates identical markdown content, bumps to top, enforces 20-item limit, removes and clears', () => {
    const store = createStashStore(createMemoryStashBackend())

    for (let i = 1; i <= MAX_STASH_ITEMS + 3; i += 1) {
      store.save({ markdown: `# 文章 ${i}\n\n正文 ${i}`, now: i * 1000 })
    }

    let items = store.load()
    expect(items).toHaveLength(MAX_STASH_ITEMS)
    expect(items[0].title).toBe(`文章 ${MAX_STASH_ITEMS + 3}`)
    expect(items[items.length - 1].title).toBe('文章 4')

    const existing = items.find((item) => item.title === '文章 10')!
    const bumped = store.save({
      markdown: '# 文章 10\r\n\r\n正文 10  ',
      assets: [{ name: 'a.png', type: 'image/png', dataUrl: TINY_PNG_DATA_URL }],
      now: 999_000,
    })
    expect(bumped.items).toHaveLength(MAX_STASH_ITEMS)
    expect(bumped.items[0].id).toBe(existing.id)
    expect(bumped.items[0].updatedAt).toBe(999_000)
    expect(bumped.items[0].assets).toHaveLength(1)

    items = store.remove(existing.id)
    expect(items).toHaveLength(MAX_STASH_ITEMS - 1)
    expect(items.some((item) => item.id === existing.id)).toBe(false)

    expect(store.clear()).toEqual([])
    expect(store.load()).toEqual([])
  })

  it('evicts oldest entries on storage quota error and throws explicitly when even single item fails', () => {
    let raw = '[]'
    let failWhenOver = 200
    const backend: StashBackend = {
      getRaw: () => raw,
      setRaw: (next) => {
        if (next.length > failWhenOver) {
          throw new Error('QuotaExceededError')
        }
        raw = next
      },
    }
    const store = createStashStore(backend)
    store.save({ markdown: '# 旧文章\n\n第一篇正文', now: 1000 })
    const saved = store.save({ markdown: '# 新文章\n\n第二篇较长正文内容用于触发淘汰', now: 2000 })
    expect(saved.items).toHaveLength(1)
    expect(saved.items[0].title).toBe('新文章')
    expect(saved.warning).toMatch(/暂存空间接近上限/)

    failWhenOver = 10
    expect(() => store.save({ markdown: '# 超大文章\n\n写不进去', now: 3000 })).toThrow(
      /暂存写入失败/,
    )
  })
})

describe('GM_* cross-site storage and cross-tab sync', () => {
  afterEach(() => {
    delete (globalThis as Record<string, unknown>).GM_getValue
    delete (globalThis as Record<string, unknown>).GM_setValue
    delete (globalThis as Record<string, unknown>).GM_addValueChangeListener
    delete (globalThis as Record<string, unknown>).GM_removeValueChangeListener
  })

  it('uses GM_getValue, GM_setValue, and GM_addValueChangeListener when available', () => {
    const gmMap = new Map<string, unknown>()
    const listeners = new Map<
      number,
      (name: string, oldVal: unknown, newVal: unknown, remote: boolean) => void
    >()
    let nextId = 1

    ;(globalThis as Record<string, unknown>).GM_getValue = (key: string, def?: unknown) =>
      gmMap.has(key) ? gmMap.get(key) : def
    ;(globalThis as Record<string, unknown>).GM_setValue = (key: string, val: unknown) => {
      gmMap.set(key, val)
    }
    ;(globalThis as Record<string, unknown>).GM_addValueChangeListener = (
      _key: string,
      cb: (name: string, oldVal: unknown, newVal: unknown, remote: boolean) => void,
    ) => {
      const id = nextId++
      listeners.set(id, cb)
      return id
    }
    ;(globalThis as Record<string, unknown>).GM_removeValueChangeListener = (id: number) => {
      listeners.delete(id)
    }

    const store = createStashStore(createDefaultStashBackend())
    const received: string[][] = []
    const unsub = store.subscribe((items) => {
      received.push(items.map((item) => item.title))
    })

    store.save({ markdown: '# 跨站第一篇\n\n内容', now: 1000 })
    expect(typeof gmMap.get(STASH_STORAGE_KEY)).toBe('string')
    expect(received.at(-1)).toEqual(['跨站第一篇'])

    // Simulate another browser tab updating GM storage
    const remotePayload = JSON.stringify([
      {
        id: 'remote-1',
        title: '来自知乎标签页的新稿',
        markdown: '# 来自知乎标签页的新稿\n\n正文',
        charCount: 12,
        assets: [],
        updatedAt: 5000,
      },
    ])
    gmMap.set(STASH_STORAGE_KEY, remotePayload)
    for (const cb of listeners.values()) {
      cb(STASH_STORAGE_KEY, '[]', remotePayload, true)
    }
    expect(received.at(-1)).toEqual(['来自知乎标签页的新稿'])

    unsub()
    expect(listeners.size).toBe(0)
  })
})

describe('local image asset stashing', () => {
  it('preserves local image files as data URLs and restores them as File objects', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>')
    const win = dom.window as unknown as Window & { File: typeof File }
    const mdFile = new win.File(['# 带图文章\n\n![图](a.png)'], 'demo.md', {
      type: 'text/markdown',
    })
    const imgFile = new win.File([Buffer.from(TINY_PNG_B64, 'base64')], 'a.png', {
      type: 'image/png',
    })

    const payload = await filesToStashPayload([mdFile, imgFile], '', win)
    expect(payload.warning).toBeUndefined()
    expect(payload.sourceName).toBe('demo.md')
    expect(payload.assets).toHaveLength(1)
    expect(payload.assets[0].name).toBe('a.png')
    expect(payload.assets[0].dataUrl).toMatch(/^data:image\/png;base64,/)

    const restored = stashAssetsToFiles(payload.assets, win)
    expect(restored).toHaveLength(1)
    expect(restored[0].name).toBe('a.png')
    expect(restored[0].size).toBe(imgFile.size)
  })

  it('warns without losing markdown when local images exceed 4 MB', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>')
    const win = dom.window as unknown as Window & { File: typeof File }
    const mdFile = new win.File(['# 大图文章\n\n正文仍在'], 'big.md', {
      type: 'text/markdown',
    })
    const hugeImg = new win.File([new Uint8Array(MAX_ITEM_ASSETS_BYTES + 1024)], 'huge.png', {
      type: 'image/png',
    })

    const payload = await filesToStashPayload([mdFile, hugeImg], '', win)
    expect(payload.markdown).toContain('正文仍在')
    expect(payload.assets).toEqual([])
    expect(payload.warning).toMatch(/超过 4 MB/)
  })
})

describe('panel stash UI interactions', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('supports dedicated add-to-stash, select/deselect without auto-import, import-selected keeping stash, no auto-stash on normal import, delete, and 2-step clear', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', {
      url: 'https://mp.weixin.qq.com/cgi-bin/appmsg?t=media/appmsg_edit_v2',
    })
    const prevWin = globalThis.window
    const prevDoc = globalThis.document
    ;(globalThis as Record<string, unknown>).window = dom.window
    ;(globalThis as Record<string, unknown>).document = dom.window.document

    const receivedPayloads: PanelRunPayload[] = []
    const store = createStashStore(createMemoryStashBackend())
    const win = dom.window as unknown as Window & { File: typeof File; Event: typeof Event }

    const dispatchFiles = (input: HTMLInputElement, files: File[]) => {
      Object.defineProperty(input, 'files', { value: files, configurable: true })
      input.dispatchEvent(new win.Event('change', { bubbles: true }))
    }

    try {
      const panel = mountPanel(dom.window.document, {
        platform: wechat,
        stashStore: store,
        run: async (payload) => {
          receivedPayloads.push(payload)
          return { kind: 'ok', text: '已导入' }
        },
      })
      panel.open()
      await new Promise((r) => setTimeout(r, 0))

      const root = panel.host.shadowRoot!
      expect(root.querySelector('.stash-heading')?.textContent).toBe('暂存文章')
      expect(root.querySelector('.stash-add')?.textContent).toBe('添加到暂存')
      expect(root.querySelector('.stash-clear')).toBeNull()
      expect(root.querySelector('.stash-save')).toBeNull()
      expect(root.querySelector('.go')?.textContent).toBe('导入到 微信公众号')

      const stashInput = root.querySelector<HTMLInputElement>('input.stash-file-input')!
      const imgFile = new win.File([Buffer.from(TINY_PNG_B64, 'base64')], 'a.png', {
        type: 'image/png',
      })

      // 1. Adding only an image without .md shows error and does not import or stash
      dispatchFiles(stashInput, [imgFile])
      await new Promise((r) => setTimeout(r, 20))
      expect(root.querySelector('.status.error')?.textContent).toMatch(/\.md/)
      expect(root.querySelectorAll('.stash-row')).toHaveLength(0)
      expect(receivedPayloads).toHaveLength(0)

      // 2. Adding .md + image saves to stash without touching pendingFiles or importing
      const mdFile = new win.File(['# 第一篇暂存稿\n\n![图](a.png)'], 'first.md', {
        type: 'text/markdown',
      })
      dispatchFiles(stashInput, [mdFile, imgFile])
      await vi.waitFor(() => {
        expect(root.querySelector('.status.ok')?.textContent).toBe('✓ 已暂存「第一篇暂存稿」')
      })
      expect(root.querySelector('.stash-heading')?.textContent).toBe('暂存文章 · 1')
      expect(root.querySelectorAll('.stash-row')).toHaveLength(1)
      expect(root.querySelector('.stash-title')?.textContent).toBe('第一篇暂存稿')
      expect(root.querySelector('.files')?.hasAttribute('hidden')).toBe(true)
      expect(receivedPayloads).toHaveLength(0)

      // 3. Clicking stash list item only toggles selection (never imports)
      const selectBtn = root.querySelector<HTMLButtonElement>('.stash-select')!
      expect(selectBtn.getAttribute('aria-pressed')).toBe('false')
      selectBtn.click()
      await new Promise((r) => setTimeout(r, 0))
      expect(selectBtn.getAttribute('aria-pressed')).toBe('true')
      expect(root.querySelector('.stash-row')?.classList.contains('selected')).toBe(true)
      expect(root.querySelector('.go')?.textContent).toBe('导入选中 · 微信公众号')
      expect(receivedPayloads).toHaveLength(0)

      // Clicking same item again deselects it
      selectBtn.click()
      await new Promise((r) => setTimeout(r, 0))
      expect(selectBtn.getAttribute('aria-pressed')).toBe('false')
      expect(root.querySelector('.stash-row')?.classList.contains('selected')).toBe(false)
      expect(root.querySelector('.go')?.textContent).toBe('导入到 微信公众号')
      expect(receivedPayloads).toHaveLength(0)

      // 4. Select again & click primary button -> imports selected stash AND keeps it in stash
      selectBtn.click()
      await new Promise((r) => setTimeout(r, 0))
      root.querySelector<HTMLButtonElement>('.go')!.click()
      await new Promise((r) => setTimeout(r, 20))
      expect(receivedPayloads).toHaveLength(1)
      expect(receivedPayloads[0].files.map((f) => f.name)).toEqual(['first.md', 'a.png'])
      expect(root.querySelectorAll('.stash-row')).toHaveLength(1)

      // Switch platform -> still selected, ready to import to Zhihu
      panel.setPlatform(zhihu)
      panel.open()
      await new Promise((r) => setTimeout(r, 0))
      expect(root.querySelector('.go')?.textContent).toBe('导入选中 · 知乎专栏')
      root.querySelector<HTMLButtonElement>('.go')!.click()
      await new Promise((r) => setTimeout(r, 20))
      expect(receivedPayloads).toHaveLength(2)
      expect(receivedPayloads[1].wechatTheme).toBeUndefined()
      expect(root.querySelectorAll('.stash-row')).toHaveLength(1)

      // 5. Normal import clears selection when typing/dropping and does NOT auto-stash
      panel.open()
      await new Promise((r) => setTimeout(r, 0))
      root.querySelector<HTMLButtonElement>('.paste-toggle')!.click()
      await new Promise((r) => setTimeout(r, 0))
      const textarea = root.querySelector<HTMLTextAreaElement>('.paste-input')!
      textarea.value = '# 普通直导文章\n\n不自动进缓存'
      textarea.dispatchEvent(new win.Event('input', { bubbles: true }))
      await new Promise((r) => setTimeout(r, 0))
      expect(root.querySelector('.go')?.textContent).toBe('导入到 知乎专栏')

      root.querySelector<HTMLButtonElement>('.go')!.click()
      await new Promise((r) => setTimeout(r, 20))
      expect(receivedPayloads).toHaveLength(3)
      expect(receivedPayloads[2].text).toBe('# 普通直导文章\n\n不自动进缓存')
      expect(root.querySelectorAll('.stash-row')).toHaveLength(1)
      expect(root.querySelector('.stash-title')?.textContent).toBe('第一篇暂存稿')

      // 6. Add second stash, delete selected item clears selection, then 2-step clear
      panel.open()
      await new Promise((r) => setTimeout(r, 0))
      const mdFile2 = new win.File(['# 第二篇暂存稿\n\n正文'], 'second.md', {
        type: 'text/markdown',
      })
      dispatchFiles(stashInput, [mdFile2])
      await new Promise((r) => setTimeout(r, 20))
      expect(root.querySelectorAll('.stash-row')).toHaveLength(2)

      root.querySelectorAll<HTMLButtonElement>('.stash-select')[0].click()
      await new Promise((r) => setTimeout(r, 0))
      expect(root.querySelector('.go')?.textContent).toBe('导入选中 · 知乎专栏')

      root.querySelectorAll<HTMLButtonElement>('.stash-del')[0].click()
      await new Promise((r) => setTimeout(r, 0))
      expect(root.querySelectorAll('.stash-row')).toHaveLength(1)
      expect(root.querySelector('.go')?.textContent).toBe('导入到 知乎专栏')

      const clearBtn = root.querySelector<HTMLButtonElement>('.stash-clear')!
      expect(clearBtn.textContent).toBe('清空')
      clearBtn.click()
      await new Promise((r) => setTimeout(r, 0))
      expect(clearBtn.textContent).toBe('确认清空')
      expect(clearBtn.classList.contains('confirming')).toBe(true)
      expect(root.querySelectorAll('.stash-row')).toHaveLength(1)

      clearBtn.click()
      await new Promise((r) => setTimeout(r, 0))
      expect(root.querySelectorAll('.stash-row')).toHaveLength(0)
      expect(root.querySelector('.stash-heading')?.textContent).toBe('暂存文章')
      expect(root.querySelector('.stash-clear')).toBeNull()

      panel.destroy()
    } finally {
      ;(globalThis as Record<string, unknown>).window = prevWin
      ;(globalThis as Record<string, unknown>).document = prevDoc
    }
  })

  it('resets clear confirmation after 3 seconds and clears selection when cross-tab sync removes selected item', async () => {
    vi.useFakeTimers()
    const dom = new JSDOM('<!doctype html><html><body></body></html>', {
      url: 'https://zhuanlan.zhihu.com/write',
    })
    const prevWin = globalThis.window
    const prevDoc = globalThis.document
    ;(globalThis as Record<string, unknown>).window = dom.window
    ;(globalThis as Record<string, unknown>).document = dom.window.document

    let raw = '[]'
    const remoteCallbacks: Array<(nextRaw: unknown) => void> = []
    const store = createStashStore({
      getRaw: () => raw,
      setRaw: (next) => {
        raw = next
      },
      subscribe: (cb) => {
        remoteCallbacks.push(cb)
        return () => {
          const idx = remoteCallbacks.indexOf(cb)
          if (idx >= 0) remoteCallbacks.splice(idx, 1)
        }
      },
    })
    store.save({ markdown: '# 初始稿\n\n测试', now: 1000 })

    try {
      const panel = mountPanel(dom.window.document, {
        platform: zhihu,
        stashStore: store,
        run: async () => ({ kind: 'ok', text: 'ok' }),
      })
      panel.open()
      await vi.advanceTimersByTimeAsync(0)

      const root = panel.host.shadowRoot!
      root.querySelector<HTMLButtonElement>('.stash-select')!.click()
      await vi.advanceTimersByTimeAsync(0)
      expect(root.querySelector('.go')?.textContent).toBe('导入选中 · 知乎专栏')

      const clearBtn = root.querySelector<HTMLButtonElement>('.stash-clear')!
      clearBtn.click()
      await vi.advanceTimersByTimeAsync(0)
      expect(clearBtn.textContent).toBe('确认清空')

      await vi.advanceTimersByTimeAsync(3000)
      expect(clearBtn.textContent).toBe('清空')

      // Simulate external cross-tab GM update replacing the item
      const synced = JSON.stringify([
        {
          id: 'sync-1',
          title: '其他标签页同步来的文章',
          markdown: '# 其他标签页同步来的文章\n\n内容',
          charCount: 15,
          assets: [],
          updatedAt: Date.now(),
        },
      ])
      raw = synced
      for (const cb of remoteCallbacks) cb(synced)
      await vi.advanceTimersByTimeAsync(0)
      expect(root.querySelector('.stash-title')?.textContent).toBe('其他标签页同步来的文章')
      expect(root.querySelector('.go')?.textContent).toBe('导入到 知乎专栏')

      panel.destroy()
    } finally {
      ;(globalThis as Record<string, unknown>).window = prevWin
      ;(globalThis as Record<string, unknown>).document = prevDoc
    }
  })

  it('keeps panel open on outside pointerdown when an error alert is visible', async () => {
    const dom = new JSDOM('<!doctype html><html><body><div id="outside">out</div></body></html>', {
      url: 'https://zhuanlan.zhihu.com/write',
    })
    const prevWin = globalThis.window
    const prevDoc = globalThis.document
    ;(globalThis as Record<string, unknown>).window = dom.window
    ;(globalThis as Record<string, unknown>).document = dom.window.document

    try {
      const panel = mountPanel(dom.window.document, {
        platform: zhihu,
        stashStore: createStashStore(createMemoryStashBackend()),
        run: async () => ({ kind: 'error', text: '导入失败提示', diagnostic: '{"ok":false}' }),
      })
      panel.open()
      await new Promise((r) => setTimeout(r, 0))

      const root = panel.host.shadowRoot!
      root.querySelector<HTMLButtonElement>('.go')!.click()
      await new Promise((r) => setTimeout(r, 20))

      const card = root.querySelector('.card')!
      expect(card.hasAttribute('hidden')).toBe(false)
      expect(root.querySelector('.status.error')?.getAttribute('role')).toBe('alert')

      const EventCtor = (dom.window as unknown as { Event: typeof Event }).Event
      const outside = dom.window.document.getElementById('outside')!
      outside.dispatchEvent(new EventCtor('pointerdown', { bubbles: true, composed: true }))
      await new Promise((r) => setTimeout(r, 0))
      expect(card.hasAttribute('hidden')).toBe(false)

      panel.destroy()
    } finally {
      ;(globalThis as Record<string, unknown>).window = prevWin
      ;(globalThis as Record<string, unknown>).document = prevDoc
    }
  })
})
