import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'

// Navigation stack, gesture dispatch and the "current option" focus model.
//
// Gestures (swipe or arrow keys):
//   up / down  move the current option
//   right      enter the option the finger started on (or the current
//              option, for arrow keys or a swipe that started elsewhere)
//   left       go back
// Tapping an option makes it current and activates it.

export type Route = 'home' | 'anc' | 'personal' | 'eq' | 'spatial' | 'device' | 'control' | 'tips' | 'settings'
export type Dir = 'up' | 'down' | 'left' | 'right'
/** `origin` is the element a swipe started on, if any. */
export type Handler = Partial<Record<Dir, (origin?: Element | null) => void>>

type NavCtx = {
  push: (r: Route) => void
  pop: () => void
  depth: number
  /** remembered focus per screen, so returning keeps the selection */
  memo: Map<string, number>
}
export const Nav = createContext<NavCtx | null>(null)
export function useNav() {
  const c = useContext(Nav)
  if (!c) throw new Error('useNav outside Nav')
  return c
}

/** Whether the screen rendering this subtree is the top (interactive) one. */
export const ScreenActive = createContext(false)

/** Registry for the active screen's gesture handler. */
export const GestureRegistry = createContext<{ current: Handler | null }>({ current: null })

export function useGestures(h: Handler) {
  const active = useContext(ScreenActive)
  const reg = useContext(GestureRegistry)
  const ref = useRef(h)
  ref.current = h
  useEffect(() => {
    if (!active) return
    const proxy: Handler = {
      up: () => ref.current.up?.(),
      down: () => ref.current.down?.(),
      left: () => ref.current.left?.(),
      right: (origin) => ref.current.right?.(origin),
    }
    reg.current = proxy
    return () => {
      if (reg.current === proxy) reg.current = null
    }
  }, [active, reg])
}

export type FocusItem = { id: string; activate: () => void }

/**
 * Ordered list of options on a screen. Returns the focused index and a
 * `bind(i)` helper that wires an element up as option i.
 */
export function useFocusList(key: string, items: FocusItem[], initial = 0, onLeft?: () => void) {
  const nav = useNav()
  // Home screens remember their selection; inner pages start on the
  // currently selected option every time they open.
  const remember = key.startsWith('home')
  const [index, setIndex] = useState(() => {
    const m = remember ? nav.memo.get(key) : undefined
    return Math.min(m ?? initial, Math.max(items.length - 1, 0))
  })
  const els = useRef<(HTMLElement | null)[]>([])
  const first = useRef(true)

  const clamp = (i: number) => Math.max(0, Math.min(items.length - 1, i))
  const focus = (i: number) => {
    const n = clamp(i)
    setIndex(n)
    nav.memo.set(key, n)
  }

  useGestures({
    up: () => focus(index - 1),
    down: () => focus(index + 1),
    right: (origin) => {
      // A swipe that starts on an option enters that option.
      const i = origin ? els.current.findIndex((el) => el?.contains(origin)) : -1
      if (i >= 0 && i < items.length) {
        focus(i)
        items[i].activate()
      } else items[index]?.activate()
    },
    left: onLeft ?? (() => nav.depth > 1 && nav.pop()),
  })

  useLayoutEffect(() => {
    const el = els.current[index]
    if (!el) return
    el.scrollIntoView({ block: 'nearest', behavior: first.current ? 'auto' : 'smooth' })
    first.current = false
  }, [index])

  const bind = (i: number) => ({
    ref: (el: HTMLElement | null) => {
      els.current[i] = el
    },
    'data-focused': i === index ? '' : undefined,
    onClick: () => {
      focus(i)
      items[i]?.activate()
    },
  })

  return { index, focus, bind }
}
