import { useEffect, useRef, useState } from 'react'
import { HOMES, LAYOUT_LABEL, type Layout } from './homes'
import { GestureRegistry, Nav, ScreenActive, type Dir, type Handler, type Route } from './nav'
import { PAGES } from './pages'
import { StateProvider } from './state'

const ANIM_MS = 300
const SWIPE_MIN = 40

/** ?layout=1|2|3 or grid|list|fat */
function layoutFromUrl(): Layout {
  const v = new URLSearchParams(location.search).get('layout')
  if (v === '2' || v === 'list') return 'list'
  if (v === '3' || v === 'fat') return 'fat'
  return 'grid'
}

export default function App() {
  const [layout, setLayout] = useState<Layout>(layoutFromUrl)
  const [session, setSession] = useState(0)
  const [menu, setMenu] = useState(false)

  const choose = (l: Layout) => {
    const url = new URL(location.href)
    url.searchParams.set('layout', l)
    history.replaceState(null, '', url)
    setLayout(l)
    setSession((n) => n + 1) // fresh state for the next tester
    setMenu(false)
  }

  return (
    <div className="device">
      {/* key: switching layout (or resetting) remounts everything with default state */}
      <StateProvider key={`${layout}-${session}`}>
        <Navigator layout={layout} />
      </StateProvider>
      <SecretCorner onOpen={() => setMenu(true)} />
      {menu && (
        <div className="mod-menu" onClick={() => setMenu(false)}>
          <div className="mod-sheet" onClick={(e) => e.stopPropagation()}>
            <h3>主持人選單</h3>
            <p>切換排版會重設所有設定</p>
            {(['grid', 'list', 'fat'] as Layout[]).map((l, i) => (
              <button key={l} className={l === layout ? 'current' : ''} onClick={() => choose(l)}>
                排版 {i + 1}・{LAYOUT_LABEL[l]}
              </button>
            ))}
            <button className="ghost" onClick={() => choose(layout)}>
              重設目前排版
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Three quick taps in the top-left corner open the moderator menu.
 * Listens passively instead of covering the corner with an element, so it
 * never blocks the page's own buttons there (e.g. the close × when the app
 * runs full screen from the home screen). Taps on controls don't count.
 */
const CORNER = 80
function SecretCorner({ onOpen }: { onOpen: () => void }) {
  const onOpenRef = useRef(onOpen)
  onOpenRef.current = onOpen
  useEffect(() => {
    let taps: number[] = []
    const down = (e: PointerEvent) => {
      const device = document.querySelector('.device')
      const t = e.target as HTMLElement
      if (!device || t.closest('button, [role="button"], [role="slider"], .mod-menu')) return
      const r = device.getBoundingClientRect()
      if (e.clientX - r.left > CORNER || e.clientY - r.top > CORNER) return
      const now = Date.now()
      taps = [...taps.filter((x) => now - x < 700), now]
      if (taps.length >= 3) {
        taps = []
        onOpenRef.current()
      }
    }
    window.addEventListener('pointerdown', down, true)
    return () => window.removeEventListener('pointerdown', down, true)
  }, [])
  return null
}

type Entry = { id: number; route: Route }

function Navigator({ layout }: { layout: Layout }) {
  const [stack, setStack] = useState<Entry[]>([{ id: 0, route: 'home' }])
  const [anim, setAnim] = useState<null | 'push' | 'pop'>(null)
  const nextId = useRef(1)
  const memo = useRef(new Map<string, number>())
  const handler = useRef<Handler | null>(null)
  const busy = anim !== null

  const push = (route: Route) => {
    if (busy) return
    setStack((s) => [...s, { id: nextId.current++, route }])
    setAnim('push')
    setTimeout(() => setAnim(null), ANIM_MS)
  }
  const pop = () => {
    if (busy || stack.length < 2) return
    setAnim('pop')
    setTimeout(() => {
      setStack((s) => s.slice(0, -1))
      setAnim(null)
    }, ANIM_MS)
  }

  const fire = (d: Dir, origin?: Element | null) => {
    if (busy) return
    handler.current?.[d]?.(origin)
  }
  useSwipe(fire)

  const Home = HOMES[layout]
  const n = stack.length
  // While popping, the page below becomes interactive only after the animation.
  const activeIndex = anim === 'pop' ? -1 : n - 1

  return (
    <Nav.Provider value={{ push, pop, depth: n, memo: memo.current }}>
      <GestureRegistry.Provider value={handler}>
        <div className="screens">
          {stack.map((e, i) => {
            const top = i === n - 1
            const under = i === n - 2
            if (!top && !under) return null
            let cls = 'screen'
            if (top && anim === 'push' && n > 1) cls += ' enter'
            if (top && anim === 'pop') cls += ' exit'
            if (under && anim === 'push') cls += ' to-back'
            if (under && anim === 'pop') cls += ' from-back'
            if (under && !anim) cls += ' hidden'
            const Page = e.route === 'home' ? Home : PAGES[e.route]
            return (
              <div key={e.id} className={cls}>
                <ScreenActive.Provider value={i === activeIndex}>
                  <Page />
                </ScreenActive.Provider>
              </div>
            )
          })}
        </div>
      </GestureRegistry.Provider>
    </Nav.Provider>
  )
}

/**
 * Swipes anywhere on the screen (touch or mouse drag) plus arrow keys.
 * A swipe suppresses the click that would otherwise follow it.
 */
function useSwipe(fire: (d: Dir, origin?: Element | null) => void) {
  const fireRef = useRef(fire)
  fireRef.current = fire
  useEffect(() => {
    let start: { x: number; y: number; id: number; target: Element } | null = null
    let swallow = false
    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('[data-noswipe], .mod-menu')) return
      start = { x: e.clientX, y: e.clientY, id: e.pointerId, target: t }
    }
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      const dx = e.clientX - start.x
      const dy = e.clientY - start.y
      const origin = start.target
      start = null
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN) return
      swallow = true
      setTimeout(() => (swallow = false), 50)
      if (Math.abs(dx) > Math.abs(dy)) {
        // a sideways drag on a scrolling row scrolls the row (mouse: do it by hand)
        const row = origin.closest('[data-hscroll]')
        if (row) {
          if (e.pointerType === 'mouse') row.scrollBy({ left: -dx, behavior: 'smooth' })
          return
        }
        fireRef.current(dx > 0 ? 'right' : 'left', origin)
      }
      // finger up = content moves up = next option
      else fireRef.current(dy < 0 ? 'down' : 'up')
    }
    const click = (e: MouseEvent) => {
      if (swallow) {
        e.stopPropagation()
        e.preventDefault()
        swallow = false
      }
    }
    const key = (e: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'right' }
      const d = map[e.key]
      if (d) {
        e.preventDefault()
        fireRef.current(d)
      }
    }
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    // the browser took the touch over (e.g. scrolling a sideways row)
    const cancel = () => (start = null)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('click', click, true)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('click', click, true)
      window.removeEventListener('keydown', key)
    }
  }, [])
}
