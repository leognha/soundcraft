import { useRef, type ReactNode } from 'react'
import { Icon, Img } from './icons'
import { useNav } from './nav'
import { useHeadphones } from './state'

export function StatusBar() {
  return (
    <div className="statusbar">
      <Img src="statusbar.png" w={316} h={13} />
    </div>
  )
}

/** Title row of an inner page: close (×) on the left, centred title. */
export function Header({ title }: { title: string }) {
  const nav = useNav()
  return (
    <div className="header">
      <button className="header-close" onClick={() => nav.pop()} aria-label="返回">
        <Icon name="close" size={28} />
      </button>
      <h1>{title}</h1>
    </div>
  )
}

export function Page({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={`page ${className}`}>
      <StatusBar />
      <Header title={title} />
      <div className="page-body">{children}</div>
    </div>
  )
}

/** Drag a value 0..max along an element. Used by the volume, level and EQ sliders. */
function useDrag(onValue: (v: number) => void, vertical = false) {
  const ref = useRef<HTMLDivElement>(null)
  const update = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    const t = vertical ? 1 - (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width
    onValue(Math.max(0, Math.min(1, t)))
  }
  return {
    ref,
    'data-noswipe': '',
    onPointerDown: (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      update(e)
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e)
    },
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
  }
}

export function VolumeBar() {
  const { s, set } = useHeadphones()
  const drag = useDrag((t) => set({ volume: Math.round(t * 100) }))
  return (
    <div className="volume" {...drag} role="slider" aria-label="音量" aria-valuenow={s.volume}>
      <div className="volume-fill" style={{ width: `${s.volume}%` }} />
      <Img className="volume-icon" src="speaker.png" w={22} h={18} />
    </div>
  )
}

/** Headphone photo, battery and volume: the top of every home layout. */
export function Hero() {
  return (
    <div className="hero">
      <Img className="hero-photo" src="headphone.png" w={200} h={200} />
      <Img className="hero-battery" src="battery.png" w={64} h={13} />
      <VolumeBar />
    </div>
  )
}

export function MiniPlayer() {
  const { s, set } = useHeadphones()
  return (
    <div className="mini-player">
      <Img src="expand.png" w={32} h={32} />
      <div className="mini-text">
        <b>Spring Day</b>
        <span>BTS- You Never Walk Alone</span>
      </div>
      <button
        className="mini-play"
        aria-label={s.playing ? '暫停' : '播放'}
        onClick={(e) => {
          e.stopPropagation()
          set({ playing: !s.playing })
        }}
      >
        {s.playing ? <Img src="pause.png" w={17} h={21} /> : <Icon name="play" size={30} />}
      </button>
    </div>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      className={`toggle ${on ? 'on' : ''}`}
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!on)
      }}
    >
      <span className="knob" />
    </button>
  )
}

/** Horizontal level bar with tick marks (noise-cancelling level). */
export function LevelBar({ value, max, locked, onChange, label }: { value: number; max: number; locked: boolean; onChange: (v: number) => void; label: string }) {
  const drag = useDrag((t) => !locked && onChange(Math.round(t * max)))
  const pct = (value / max) * 100
  return (
    <div className={`level ${locked ? 'locked' : ''}`} {...drag} role="slider" aria-label={label} aria-valuenow={value}>
      <div className="level-fill" style={{ width: `${pct}%` }} />
      <div className="level-ticks">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      {locked && (
        <span className="level-lock" style={{ left: `${pct}%` }}>
          <Icon name="lock" size={18} />
        </span>
      )}
    </div>
  )
}

/** Vertical EQ band: -6..6 dB. */
export function Band({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const drag = useDrag((t) => onChange(Math.round(t * 12 - 6)), true)
  const pct = ((value + 6) / 12) * 100
  return (
    <div className="band">
      <div className="band-track" {...drag} role="slider" aria-label={label} aria-valuenow={value}>
        <span className="band-dot" style={{ bottom: `${pct}%` }} />
      </div>
      <span className="band-label">{label}</span>
    </div>
  )
}
