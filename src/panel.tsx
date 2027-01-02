import { render } from 'preact'
import { PanelApp, type PanelApi } from './panel/PanelApp.tsx'
import { createDefaultStashStore, type StashStore } from './stash.ts'
import type { PanelOutcome, PanelRunPayload, PlatformAdapter } from './types.ts'

export { mergePendingFiles } from './panel/icons.tsx'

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

  let api: PanelApi | null = null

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
