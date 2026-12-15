import { createContext, useContext, useReducer, type ReactNode } from 'react'

// Mock headphone state. Kept in memory only: a reload or a layout switch
// remounts the provider and every tester starts from the same defaults.

export type AncMode = 'anc' | 'aware' | 'off'
export type Personal = 'commute' | 'work' | 'music' | 'movie'
export type EqPreset = 'bassUp' | 'bassDown' | 'trebleUp' | 'trebleDown' | null
export type ControlAction = 'spatial' | 'voice' | 'spotify'

export type HeadphoneState = {
  battery: number
  volume: number // 0-100
  anc: AncMode
  ancLevel: number // 0-10
  personal: Personal
  eq: { bass: number; mid: number; treble: number } // -6..6
  eqPreset: EqPreset
  spatial: boolean
  deviceStreaming: boolean
  control: boolean
  controlAction: ControlAction
  playing: boolean
}

export const initialState: HeadphoneState = {
  battery: 80,
  volume: 37,
  anc: 'anc',
  ancLevel: 5,
  personal: 'music',
  eq: { bass: 0, mid: 0, treble: 0 },
  eqPreset: null,
  spatial: true,
  deviceStreaming: true,
  control: true,
  controlAction: 'spatial',
  playing: true,
}

export const EQ_PRESETS: Record<Exclude<EqPreset, null>, HeadphoneState['eq']> = {
  bassUp: { bass: 5, mid: 0, treble: -1 },
  bassDown: { bass: -5, mid: 0, treble: 1 },
  trebleUp: { bass: -1, mid: 0, treble: 5 },
  trebleDown: { bass: 1, mid: 0, treble: -5 },
}

type Action = { type: 'set'; patch: Partial<HeadphoneState> } | { type: 'eqPreset'; preset: Exclude<EqPreset, null> }

function reducer(s: HeadphoneState, a: Action): HeadphoneState {
  switch (a.type) {
    case 'set':
      return { ...s, ...a.patch }
    case 'eqPreset':
      return { ...s, eqPreset: a.preset, eq: EQ_PRESETS[a.preset] }
  }
}

type Ctx = { s: HeadphoneState; set: (patch: Partial<HeadphoneState>) => void; preset: (p: Exclude<EqPreset, null>) => void }
const StateCtx = createContext<Ctx | null>(null)

export function StateProvider({ children }: { children: ReactNode }) {
  const [s, dispatch] = useReducer(reducer, initialState)
  const value: Ctx = {
    s,
    set: (patch) => dispatch({ type: 'set', patch }),
    preset: (preset) => dispatch({ type: 'eqPreset', preset }),
  }
  return <StateCtx.Provider value={value}>{children}</StateCtx.Provider>
}

export function useHeadphones() {
  const c = useContext(StateCtx)
  if (!c) throw new Error('useHeadphones outside StateProvider')
  return c
}

export const ANC_LABEL: Record<AncMode, string> = { anc: '降躁', aware: '環境音', off: '關閉' }
export const PERSONAL_LABEL: Record<Personal, string> = { commute: '通勤', work: '工作', music: '音樂', movie: '電影' }
