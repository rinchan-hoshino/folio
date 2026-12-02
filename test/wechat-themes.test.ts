import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMermaidRenderer } from '../src/mermaid.ts'
import { mountPanel } from '../src/panel.tsx'
import wechat, { prepareWechatHtml } from '../src/platforms/wechat.ts'
import zhihu from '../src/platforms/zhihu.ts'
import {
  DEFAULT_WECHAT_THEME,
  getWechatTheme,
  loadWechatTheme,
  saveWechatTheme,
  WECHAT_THEMES,
  WECHAT_THEME_STORAGE_KEY,
} from '../src/themes/wechat-themes.ts'
import type { PanelRunPayload } from '../src/types.ts'

const SAMPLE_HTML = [
  '<h1>主标题</h1>',
  '<h2>章节标题</h2>',
  '<h3>子章节</h3>',
  '<p>正文包含 <code>inlineCode()</code> 与 <a href="https://example.com">参考链接</a>。</p>',
  '<blockquote><p>引用说明</p></blockquote>',
  '<table><thead><tr><th>字段</th></tr></thead><tbody><tr><td>值</td></tr></tbody></table>',
  '<pre><code class="language-ts"><span class="hljs-keyword">const</span> ok = true</code></pre>',
].join('')

describe('wechat 4 themes', () => {
  it('defines 4 distinct themes without CSS variables or pseudo-elements', () => {
    expect(WECHAT_THEMES.map((t) => t.id)).toEqual(['editorial', 'enterprise', 'geek', 'forest'])
    for (const theme of WECHAT_THEMES) {
      expect(theme.css).not.toMatch(/var\(--/)
      expect(theme.css).not.toMatch(/::(?:before|after)/)
    }
  })

  it('produces distinct editorial, enterprise, geek, and forest inline styles', () => {
    const { window } = new JSDOM('')
    const doc = window.document

    const editorial = prepareWechatHtml(doc, SAMPLE_HTML, 'editorial')
    assert.match(editorial, /<h1 style="[^"]*border-bottom: 1px solid rgb\(231, 229, 228\);/)
    assert.match(editorial, /<h2 style="[^"]*border-left: 3px solid rgb\(180, 83, 9\);/)
    assert.match(editorial, /<blockquote style="[^"]*background: rgb\(250, 248, 245\);/)
    assert.match(editorial, /<a href="https:\/\/example\.com" style="[^"]*color: rgb\(180, 83, 9\);/)

    const enterprise = prepareWechatHtml(doc, SAMPLE_HTML, 'enterprise')
    assert.match(enterprise, /<h1 style="[^"]*border-bottom: 2px solid rgb\(37, 99, 235\);/)
    assert.match(
      enterprise,
      /<h2 style="[^"]*background: rgb\(240, 246, 255\);[^"]*border-left: 4px solid rgb\(37, 99, 235\);[^"]*"><span style="font-size: 17px;">/,
    )
    assert.match(enterprise, /<h3 style="[^"]*color: rgb\(29, 78, 216\);[^"]*"><span style="font-size: 16px;"><strong style="[^"]*color: rgb\(29, 78, 216\);/)
    assert.match(enterprise, /<blockquote style="[^"]*border-top: 3px solid rgb\(37, 99, 235\);/)
    assert.match(enterprise, /<th style="[^"]*background: rgb\(239, 246, 255\);/)
    assert.match(enterprise, /<th style="[^"]*color: rgb\(30, 58, 138\);/)
    assert.match(enterprise, /<a href="https:\/\/example\.com" style="[^"]*color: rgb\(37, 99, 235\);/)

    const geek = prepareWechatHtml(doc, SAMPLE_HTML, 'geek')
    assert.match(geek, /<h1 style="[^"]*border-bottom: 1\.5px solid rgb\(24, 24, 27\);/)
    assert.match(geek, /<h2 style="[^"]*border-bottom: 1px solid rgb\(228, 228, 231\);/)
    assert.doesNotMatch(geek, /<h2[^>]*border-left/)
    assert.match(geek, /<code style="[^"]*background: rgb\(238, 246, 251\);/)
    assert.match(geek, /<code style="[^"]*color: rgb\(3, 105, 161\);/)
    assert.match(geek, /<pre style="[^"]*border-left: 3px solid rgb\(2, 132, 199\);/)
    assert.match(geek, /<blockquote style="[^"]*border-left: 3px solid rgb\(24, 24, 27\);[^"]*border-radius: 0(?:px)?;/)
    assert.match(geek, /<a href="https:\/\/example\.com" style="[^"]*color: rgb\(3, 105, 161\);/)

    const forest = prepareWechatHtml(doc, SAMPLE_HTML, 'forest')
    assert.match(forest, /<h1 style="[^"]*text-align: center;[^"]*border-bottom: 1px solid rgb\(220, 232, 224\);/)
    assert.match(
      forest,
      /<h2 style="[^"]*display: table;[^"]*background: rgb\(236, 253, 243\);[^"]*border-bottom: 2px solid rgb\(21, 128, 61\);[^"]*"><span style="font-size: 17px;"><strong style="[^"]*color: rgb\(20, 83, 45\);/,
    )
    assert.match(forest, /<blockquote style="[^"]*background: rgb\(242, 248, 244\);[^"]*border-left: 3px solid rgb\(21, 128, 61\);/)
    assert.match(forest, /<th style="[^"]*background: rgb\(242, 248, 244\);/)
    assert.match(forest, /<th style="[^"]*color: rgb\(20, 83, 45\);/)
    assert.match(forest, /<a href="https:\/\/example\.com" style="[^"]*color: rgb\(21, 128, 61\);/)
  })

  it('persists theme selection to localStorage and falls back to editorial on invalid values', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
    }

    expect(loadWechatTheme(storage)).toBe(DEFAULT_WECHAT_THEME)

    store.set(WECHAT_THEME_STORAGE_KEY, 'unknown-theme')
    expect(loadWechatTheme(storage)).toBe('editorial')

    saveWechatTheme(storage, 'forest')
    expect(store.get(WECHAT_THEME_STORAGE_KEY)).toBe('forest')
    expect(loadWechatTheme(storage)).toBe('forest')

    const brokenStorage = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(loadWechatTheme(brokenStorage)).toBe('editorial')
    expect(() => saveWechatTheme(brokenStorage, 'geek')).not.toThrow()
  })

  it('renders 4-theme switcher only on wechat, persists selection, and forwards wechatTheme to run()', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', {
      url: 'https://mp.weixin.qq.com/cgi-bin/appmsg?t=media/appmsg_edit_v2',
    })
    const prevWin = globalThis.window
    const prevDoc = globalThis.document
    ;(globalThis as Record<string, unknown>).window = dom.window
    ;(globalThis as Record<string, unknown>).document = dom.window.document

    try {
      let received: PanelRunPayload | null = null
      const panel = mountPanel(dom.window.document, {
        platform: wechat,
        run: async (payload) => {
          received = payload
          return { kind: 'ok', text: 'ok' }
        },
      })
      panel.open()
      await new Promise((r) => setTimeout(r, 0))

      const root = panel.host.shadowRoot!
      const buttons = [...root.querySelectorAll<HTMLButtonElement>('.theme-btn')]
      expect(buttons.map((b) => b.textContent)).toEqual(['纸本', '企微', '极客', '松烟'])
      expect(buttons[0].getAttribute('aria-checked')).toBe('true')

      buttons[2].click()
      await new Promise((r) => setTimeout(r, 0))
      expect(buttons[2].getAttribute('aria-checked')).toBe('true')
      expect(
        (dom.window.localStorage as Storage).getItem(WECHAT_THEME_STORAGE_KEY),
      ).toBe('geek')

      root.querySelector<HTMLButtonElement>('.go')!.click()
      await new Promise((r) => setTimeout(r, 0))
      expect(received).not.toBeNull()
      expect(received!.wechatTheme).toBe('geek')

      panel.setPlatform(zhihu)
      await new Promise((r) => setTimeout(r, 0))
      expect(root.querySelectorAll('.theme-btn').length).toBe(0)

      panel.destroy()
    } finally {
      ;(globalThis as Record<string, unknown>).window = prevWin
      ;(globalThis as Record<string, unknown>).document = prevDoc
    }
  })
})

describe('mermaid renderer theme cache isolation', () => {
  const originalDOMParser = globalThis.DOMParser
  const originalXMLSerializer = globalThis.XMLSerializer
  const originalImage = globalThis.Image
  const originalDocument = globalThis.document

  afterEach(() => {
    globalThis.DOMParser = originalDOMParser
    globalThis.XMLSerializer = originalXMLSerializer
    globalThis.Image = originalImage
    globalThis.document = originalDocument
    vi.restoreAllMocks()
  })

  it('isolates cached PNGs per themeKey and re-initializes mermaid when theme switches', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>')
    globalThis.DOMParser = dom.window.DOMParser as typeof DOMParser
    globalThis.XMLSerializer = dom.window.XMLSerializer as typeof XMLSerializer
    globalThis.document = dom.window.document

    let lastImgSrc = ''
    class FakeImage {
      src = ''
      async decode() {
        lastImgSrc = this.src
      }
    }
    ;(globalThis as Record<string, unknown>).Image = FakeImage

    const origCreateElement = dom.window.document.createElement.bind(dom.window.document)
    vi.spyOn(dom.window.document, 'createElement').mockImplementation(((tag: string) => {
      const el = origCreateElement(tag)
      if (tag.toLowerCase() === 'canvas') {
        ;(el as unknown as Record<string, unknown>).getContext = () => ({
          fillStyle: '',
          fillRect: () => {},
          drawImage: () => {},
        })
        ;(el as unknown as Record<string, unknown>).toDataURL = () =>
          `data:image/png;base64,${Buffer.from(lastImgSrc).toString('base64')}`
      }
      return el
    }) as typeof dom.window.document.createElement)

    let activeBorder = ''
    const initialize = vi.fn((config: Record<string, unknown>) => {
      const vars = config.themeVariables as Record<string, string>
      activeBorder = vars.primaryBorderColor
    })
    const render = vi.fn(async () => ({
      svg: `<svg viewBox="0 0 80 40" data-border="${activeBorder}"></svg>`,
    }))

    const renderer = createMermaidRenderer({
      loadMermaid: async () => ({ initialize, render }),
    })

    const editorial = getWechatTheme('editorial')
    const enterprise = getWechatTheme('enterprise')

    const png1 = await renderer('flowchart LR\n  A --> B', {
      themeKey: editorial.id,
      themeVariables: editorial.mermaidThemeVariables,
    })
    const png2 = await renderer('flowchart LR\n  A --> B', {
      themeKey: enterprise.id,
      themeVariables: enterprise.mermaidThemeVariables,
    })
    const png1Again = await renderer('flowchart LR\n  A --> B', {
      themeKey: editorial.id,
      themeVariables: editorial.mermaidThemeVariables,
    })

    expect(initialize).toHaveBeenCalledTimes(2)
    expect(render).toHaveBeenCalledTimes(2)
    expect(png1).not.toBe(png2)
    expect(png1Again).toBe(png1)
  })
})
