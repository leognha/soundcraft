import { useState } from 'react'
import { Icon, Img } from './icons'
import { useFocusList, useNav, type Route } from './nav'
import { ANC_LABEL, PERSONAL_LABEL, useHeadphones, type AncMode, type ControlAction, type Personal } from './state'
import { Hero, MiniPlayer, StatusBar, Toggle } from './ui'

// The three home layouts under test. Only this screen differs between them;
// every inner page is shared.

export type Layout = 'grid' | 'list' | 'fat'
export const LAYOUT_LABEL: Record<Layout, string> = { grid: '網格', list: '條列', fat: '胖胖格' }

type Feature = { route: Route; label: string; icon: React.ReactNode }

const ic = {
  anc: <Img src="noise.png" w={26} h={26} />,
  personal: <Img src="personal.png" w={26} h={28} />,
  eq: <Icon name="tune" size={26} />,
  spatial: <Img src="spatial.png" w={27} h={26} />,
  device: <Img src="bt.png" w={14} h={24} />,
  control: <Img src="touch.png" w={18} h={24} />,
  tips: <Icon name="help" size={26} />,
  settings: <Icon name="settings" size={26} />,
}

const ALL: Feature[] = [
  { route: 'anc', label: '降躁模式', icon: ic.anc },
  { route: 'personal', label: '個人模式', icon: ic.personal },
  { route: 'eq', label: '等化器', icon: ic.eq },
  { route: 'spatial', label: '空間音效', icon: ic.spatial },
  { route: 'device', label: '裝置管理', icon: ic.device },
  { route: 'control', label: '耳機控制', icon: ic.control },
  { route: 'tips', label: '提示', icon: ic.tips },
  { route: 'settings', label: '設定', icon: ic.settings },
]

function Shell({ children, tabs }: { children: React.ReactNode; tabs?: React.ReactNode }) {
  return (
    <div className={`home ${tabs ? 'with-tabs' : ''}`}>
      <StatusBar />
      <div className="home-scroll">
        <Hero />
        {children}
        <div className="home-spacer" />
      </div>
      <MiniPlayer />
      {tabs}
    </div>
  )
}

/* ---------- 1. 網格 ---------- */

export function GridHome() {
  const nav = useNav()
  const f = useFocusList(
    'home-grid',
    ALL.map((x) => ({ id: x.route, activate: () => nav.push(x.route) })),
  )
  return (
    <Shell>
      <div className="grid">
        {ALL.map((x, i) => (
          <button key={x.route} className="tile" {...f.bind(i)}>
            <span className="tile-icon">{x.icon}</span>
            <span className="tile-label">{x.label}</span>
          </button>
        ))}
      </div>
    </Shell>
  )
}

/* ---------- 2. 條列 (two tabs) ---------- */

const TAB_AUDIO: Feature[] = [ALL[0], ALL[1], ALL[2], ALL[3]]
const TAB_DEVICE: Feature[] = [
  { route: 'control', label: '耳機控制設定', icon: ic.control },
  { route: 'device', label: '連線裝置', icon: ic.device },
  { route: 'tips', label: '提示', icon: ic.tips },
  { route: 'settings', label: '關於', icon: ic.settings },
]

export function ListHome() {
  const nav = useNav()
  const [tab, setTab] = useState<0 | 1>(() => (nav.memo.get('home-list-tab') as 0 | 1) ?? 0)
  const items = tab === 0 ? TAB_AUDIO : TAB_DEVICE
  const switchTab = (t: 0 | 1) => {
    nav.memo.set('home-list-tab', t)
    setTab(t)
  }
  return (
    <Shell
      tabs={
        <nav className="tabbar">
          <button className={tab === 0 ? 'active' : ''} onClick={() => switchTab(0)}>
            <Icon name="person" size={24} />
            <span>音訊設定</span>
          </button>
          <button className={tab === 1 ? 'active' : ''} onClick={() => switchTab(1)}>
            <Icon name="headphones" size={24} />
            <span>裝置管理</span>
          </button>
        </nav>
      }
    >
      {/* key remounts the focus list per tab so each tab keeps its own selection */}
      <ListItems key={tab} tab={tab} items={items} onPush={(r) => nav.push(r)} />
    </Shell>
  )
}

function ListItems({ tab, items, onPush }: { tab: number; items: Feature[]; onPush: (r: Route) => void }) {
  const f = useFocusList(
    `home-list-${tab}`,
    items.map((x) => ({ id: x.route, activate: () => onPush(x.route) })),
  )
  return (
    <div className="list">
      {items.map((x, i) => (
        <button key={x.route} className="list-row" {...f.bind(i)}>
          <span className="list-icon">{x.icon}</span>
          <span className="list-label">{x.label}</span>
          <Icon name="chevron" size={26} />
        </button>
      ))}
    </div>
  )
}

/* ---------- 3. 胖胖格 (dashboard cards with inline quick options) ---------- */

function Chips<T extends string | boolean>({
  options,
  value,
  onPick,
  scroll = false,
}: {
  options: [T, string][]
  value: T
  onPick: (v: T) => void
  /** a single row that scrolls sideways (horizontal swipes scroll it) */
  scroll?: boolean
}) {
  return (
    <div className={`chips${scroll ? ' scroll' : ''}`} data-count={options.length} data-hscroll={scroll ? '' : undefined}>
      {options.map(([v, label]) => (
        <button
          key={String(v)}
          className={`chip ${v === value ? 'selected' : ''}`}
          onClick={(e) => {
            e.stopPropagation()
            onPick(v)
          }}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export function FatHome() {
  const nav = useNav()
  const { s, set, preset } = useHeadphones()
  const f = useFocusList(
    'home-fat',
    ALL.map((x) => ({ id: x.route, activate: () => nav.push(x.route) })),
  )
  const desc: Record<string, string> = {
    anc: '您的噪音控制偏好設定',
    personal: '您的個人模式偏好設定',
    eq: '調整等化器設定',
    spatial: '透過空間音效增強和增加內容的深度',
    device: '管理已連接裝置和新增裝置',
    control: '按住耳機上的多功能按鍵來控制耳機',
    tips: '功能說明及操作提示',
    settings: '在此更改應用程式相關設定',
  }
  const body: Partial<Record<Route, React.ReactNode>> = {
    anc: (
      <Chips<AncMode>
        options={(['anc', 'aware', 'off'] as AncMode[]).map((m) => [m, ANC_LABEL[m]])}
        value={s.anc}
        onPick={(v) => set({ anc: v })}
      />
    ),
    personal: (
      <Chips<Personal>
        options={(['music', 'work', 'commute'] as Personal[]).map((m) => [m, PERSONAL_LABEL[m]])}
        value={s.personal}
        onPick={(v) => set({ personal: v })}
      />
    ),
    eq: (
      <Chips
        options={[
          ['bassUp', '低音加強'],
          ['bassDown', '低音減弱'],
          ['trebleUp', '高音加強'],
          ['trebleDown', '高音減弱'],
        ]}
        scroll
        value={s.eqPreset ?? ''}
        onPick={(v) => preset(v as 'bassUp')}
      />
    ),
    spatial: (
      <Chips<boolean>
        options={[
          [true, '開啟'],
          [false, '關閉'],
        ]}
        value={s.spatial}
        onPick={(v) => set({ spatial: v })}
      />
    ),
    device: (
      <div className="fat-device">
        <span className="device-icon dark">
          <Img src="speaker.png" w={20} h={16} />
        </span>
        <span className="fat-device-text">
          <b>THV’s iPhone</b>
          <small>主動式串流</small>
        </span>
        <Toggle on={s.deviceStreaming} onChange={(v) => set({ deviceStreaming: v })} label="主動式串流" />
      </div>
    ),
    control: (
      <Chips<ControlAction>
        options={[
          ['spatial', '變更\n空間音效'],
          ['voice', '呼叫\n語音助理'],
          ['spotify', '開啟\nSpotify'],
        ]}
        value={s.controlAction}
        onPick={(v) => set({ controlAction: v })}
      />
    ),
    settings: (
      <div className="fat-info">
        <div>
          <span>產品名稱</span>
          <span>Headphone xxxx</span>
        </div>
        <div>
          <span>產品版本</span>
          <span>27.20.01</span>
        </div>
      </div>
    ),
  }
  return (
    <Shell>
      <div className="cards">
        {ALL.map((x, i) => (
          <div key={x.route} className="fat-card" role="button" {...f.bind(i)}>
            <div className="fat-head">
              <span className="fat-icon">{x.icon}</span>
              <span className="fat-title">
                <b>{x.label}</b>
                <small>{desc[x.route]}</small>
              </span>
              {x.route === 'control' ? (
                <Toggle on={s.control} onChange={(v) => set({ control: v })} label="耳機控制" />
              ) : (
                <Icon className="fat-chevron" name="chevron" size={28} />
              )}
            </div>
            {body[x.route]}
          </div>
        ))}
      </div>
    </Shell>
  )
}

export const HOMES: Record<Layout, () => React.ReactElement> = { grid: GridHome, list: ListHome, fat: FatHome }
