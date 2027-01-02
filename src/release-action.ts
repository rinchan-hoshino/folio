const ACTION_SELECTOR = '[data-cf-action]'

function isDisabled(el: HTMLElement): boolean {
  return (
    (el as HTMLButtonElement).disabled === true || el.getAttribute('aria-disabled') === 'true'
  )
}

function isPointInside(el: HTMLElement, x: number, y: number): boolean {
  const rect = el.getBoundingClientRect()
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
}

function setPressed(el: HTMLElement, pressed: boolean): void {
  if (pressed) {
    el.dataset.cfPressed = 'true'
  } else {
    delete el.dataset.cfPressed
  }
}

export interface ReleaseActionController {
  hasActivePress: () => boolean
  destroy: () => void
}

/**
 * Shadow-DOM-safe Catfood Release-to-Trigger 4-state interaction controller.
 * Keeps controls zero-displacement (`transform: none`) while providing optical
 * press capture (`data-cf-pressed="true"`), drag-out cancel, and Escape cancel.
 */
export function attachReleaseActions(root: ShadowRoot, doc: Document): ReleaseActionController {
  const win = doc.defaultView ?? globalThis
  let active: {
    el: HTMLElement
    pointerId: number
    inside: boolean
    cancelled: boolean
  } | null = null
  let keyPressedEl: HTMLElement | null = null
  let suppressedEl: HTMLElement | null = null
  let suppressTimer: number | null = null

  const clearSuppressed = () => {
    if (suppressTimer !== null) {
      globalThis.clearTimeout(suppressTimer)
      suppressTimer = null
    }
    suppressedEl = null
  }

  const suppressNextClick = (el: HTMLElement) => {
    clearSuppressed()
    suppressedEl = el
    suppressTimer = globalThis.setTimeout(() => {
      suppressTimer = null
      suppressedEl = null
    }, 0) as unknown as number
  }

  const findActionTarget = (target: EventTarget | null): HTMLElement | null => {
    if (!(target instanceof Element)) return null
    const el = target.closest<HTMLElement>(ACTION_SELECTOR)
    if (!el || isDisabled(el)) return null
    return el
  }

  const onPointerDown = (event: Event) => {
    const e = event as PointerEvent
    if (e.button !== 0 || e.isPrimary === false) return
    clearSuppressed()
    const el = findActionTarget(e.target)
    if (!el) return
    if (active) setPressed(active.el, false)
    active = { el, pointerId: e.pointerId, inside: true, cancelled: false }
    setPressed(el, true)
  }

  const onPointerMove = (event: Event) => {
    const e = event as PointerEvent
    if (!active || e.pointerId !== active.pointerId) return
    if (active.cancelled || isDisabled(active.el)) {
      setPressed(active.el, false)
      return
    }
    const inside = isPointInside(active.el, e.clientX, e.clientY)
    active.inside = inside
    setPressed(active.el, inside)
  }

  const onPointerUp = (event: Event) => {
    const e = event as PointerEvent
    if (!active || e.pointerId !== active.pointerId) return
    const current = active
    active = null
    setPressed(current.el, false)
    const inside = isPointInside(current.el, e.clientX, e.clientY)
    if (current.cancelled || !inside || isDisabled(current.el)) {
      suppressNextClick(current.el)
    }
  }

  const onPointerCancel = (event: Event) => {
    const e = event as PointerEvent
    if (!active || e.pointerId !== active.pointerId) return
    const current = active
    active = null
    setPressed(current.el, false)
    suppressNextClick(current.el)
  }

  const onClickCapture = (event: Event) => {
    if (!suppressedEl) return
    const target = event.target instanceof Element ? event.target.closest(ACTION_SELECTOR) : null
    if (target === suppressedEl) {
      event.preventDefault()
      event.stopImmediatePropagation()
      clearSuppressed()
    }
  }

  const onKeyDown = (event: Event) => {
    const e = event as KeyboardEvent
    if (e.key === 'Escape') {
      if (active) {
        active.cancelled = true
        setPressed(active.el, false)
        suppressNextClick(active.el)
        e.preventDefault()
        e.stopPropagation()
        return
      }
      if (keyPressedEl) {
        setPressed(keyPressedEl, false)
        suppressNextClick(keyPressedEl)
        keyPressedEl = null
        e.preventDefault()
        e.stopPropagation()
      }
      return
    }
    if (e.key === ' ' || e.key === 'Enter') {
      const el = findActionTarget(e.target)
      if (!el) return
      keyPressedEl = el
      setPressed(el, true)
    }
  }

  const onKeyUp = (event: Event) => {
    const e = event as KeyboardEvent
    if (keyPressedEl && (e.key === ' ' || e.key === 'Enter')) {
      setPressed(keyPressedEl, false)
      keyPressedEl = null
    }
  }

  const onWindowBlur = () => {
    if (active) {
      setPressed(active.el, false)
      active = null
    }
    if (keyPressedEl) {
      setPressed(keyPressedEl, false)
      keyPressedEl = null
    }
  }

  root.addEventListener('pointerdown', onPointerDown)
  root.addEventListener('click', onClickCapture, true)
  root.addEventListener('keydown', onKeyDown)
  root.addEventListener('keyup', onKeyUp)
  win.addEventListener('pointermove', onPointerMove)
  win.addEventListener('pointerup', onPointerUp)
  win.addEventListener('pointercancel', onPointerCancel)
  win.addEventListener('blur', onWindowBlur)
  doc.addEventListener('keydown', onKeyDown, true)

  return {
    hasActivePress: () => active !== null || keyPressedEl !== null,
    destroy() {
      clearSuppressed()
      onWindowBlur()
      root.removeEventListener('pointerdown', onPointerDown)
      root.removeEventListener('click', onClickCapture, true)
      root.removeEventListener('keydown', onKeyDown)
      root.removeEventListener('keyup', onKeyUp)
      win.removeEventListener('pointermove', onPointerMove)
      win.removeEventListener('pointerup', onPointerUp)
      win.removeEventListener('pointercancel', onPointerCancel)
      win.removeEventListener('blur', onWindowBlur)
      doc.removeEventListener('keydown', onKeyDown, true)
    },
  }
}
