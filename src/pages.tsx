import { Icon, Img, type IconName } from './icons'
import { useFocusList, type Route } from './nav'
import { ANC_LABEL, PERSONAL_LABEL, useHeadphones, type AncMode, type ControlAction, type Personal } from './state'
import { Band, LevelBar, Page, Toggle } from './ui'

// Inner pages, shared by all three home layouts.

const ANC_ICON: Record<AncMode, IconName> = { anc: 'hearing', aware: 'hearing', off: 'off' }
const ANC_HINT: Record<AncMode, string> = {
  anc: '此級別可阻隔大部分外界聲音。',
  aware: '此級別可允許部分外界聲音。',
  off: '降躁已關閉，無法調整級別。',
}

export function AncPage() {
  const { s, set } = useHeadphones()
  const modes: AncMode[] = ['anc', 'aware', 'off']
  const f = useFocusList(
    'anc',
    modes.map((m) => ({ id: m, activate: () => set({ anc: m }) })),
    modes.indexOf(s.anc),
  )
  return (
    <Page title="降躁模式">
      <Img className="page-photo" src="headphone.png" w={200} h={200} />
      <div className="section-title">
        <h2>降躁模式</h2>
        <p>管理您的噪音控制偏好設定</p>
      </div>
      <div className="segmented">
        {modes.map((m, i) => (
          <button key={m} className={`seg ${s.anc === m ? 'selected' : ''}`} {...f.bind(i)}>
            {m === 'anc' ? <Img src="noise.png" w={20} h={20} /> : <Icon name={ANC_ICON[m]} size={20} />}
            <span>{ANC_LABEL[m]}</span>
          </button>
        ))}
      </div>
      <LevelBar value={s.ancLevel} max={10} locked={s.anc === 'off'} onChange={(v) => set({ ancLevel: v })} label="降躁級別" />
      <p className="hint">{ANC_HINT[s.anc]}</p>
    </Page>
  )
}

const PERSONAL_ICON: Record<Personal, IconName> = { commute: 'train', work: 'work', music: 'music', movie: 'movie' }

export function PersonalPage() {
  const { s, set } = useHeadphones()
  const modes: Personal[] = ['commute', 'work', 'music', 'movie']
  const f = useFocusList(
    'personal',
    modes.map((m) => ({ id: m, activate: () => set({ personal: m }) })),
    modes.indexOf(s.personal),
  )
  return (
    <Page title="個人模式">
      <div className="stack">
        {modes.map((m, i) => (
          <button key={m} className={`row-card ${s.personal === m ? 'selected' : ''}`} {...f.bind(i)}>
            <Icon name={PERSONAL_ICON[m]} size={24} />
            <span className="row-label">{PERSONAL_LABEL[m]}</span>
            <Icon className="row-trail" name="more" size={24} />
          </button>
        ))}
      </div>
    </Page>
  )
}

export function EqPage() {
  const { s, set, preset } = useHeadphones()
  const presets = [
    ['bassUp', '低音加強'],
    ['bassDown', '低音減弱'],
    ['trebleUp', '高音加強'],
    ['trebleDown', '高音減弱'],
  ] as const
  const f = useFocusList(
    'eq',
    presets.map(([p]) => ({ id: p, activate: () => preset(p) })),
    Math.max(0, presets.findIndex(([p]) => p === s.eqPreset)),
  )
  const band = (k: 'bass' | 'mid' | 'treble') => (v: number) => set({ eq: { ...s.eq, [k]: v }, eqPreset: null })
  return (
    <Page title="等化器">
      <div className="bands">
        <Band label="低音" value={s.eq.bass} onChange={band('bass')} />
        <Band label="中音" value={s.eq.mid} onChange={band('mid')} />
        <Band label="高音" value={s.eq.treble} onChange={band('treble')} />
      </div>
      <div className="preset-grid">
        {presets.map(([p, label], i) => (
          <button key={p} className={`preset ${s.eqPreset === p ? 'selected' : ''}`} {...f.bind(i)}>
            {label}
          </button>
        ))}
      </div>
    </Page>
  )
}

export function SpatialPage() {
  const { s, set } = useHeadphones()
  const opts = [
    [true, '開啟', '依內容營造身歷其境的立體聲場。'],
    [false, '關閉', '以標準立體聲播放。'],
  ] as const
  const f = useFocusList(
    'spatial',
    opts.map(([v]) => ({ id: String(v), activate: () => set({ spatial: v }) })),
    s.spatial ? 0 : 1,
  )
  return (
    <Page title="空間音效">
      <div className="section-title">
        <h2>空間音效</h2>
        <p>透過空間音效增強和增加內容的深度</p>
      </div>
      <div className="stack">
        {opts.map(([v, label, desc], i) => (
          <button key={label} className={`row-card tall ${s.spatial === v ? 'selected' : ''}`} {...f.bind(i)}>
            <Img src="spatial.png" w={27} h={26} />
            <span className="row-label">
              {label}
              <small>{desc}</small>
            </span>
          </button>
        ))}
      </div>
    </Page>
  )
}

export function DevicePage() {
  const { s, set } = useHeadphones()
  const f = useFocusList('device', [
    { id: 'phone', activate: () => set({ deviceStreaming: !s.deviceStreaming }) },
    { id: 'add', activate: () => {} },
  ])
  return (
    <Page title="裝置管理">
      <div className="section-title">
        <h2>已連線裝置</h2>
        <p>管理已連接裝置和新增裝置</p>
      </div>
      <div className="stack">
        <div className="row-card tall" role="button" {...f.bind(0)}>
          <span className="device-icon">
            <Icon name="phone" size={22} />
          </span>
          <span className="row-label">
            THV’s iPhone
            <small>{s.deviceStreaming ? '主動式串流' : '已連線'}</small>
          </span>
          <Toggle on={s.deviceStreaming} onChange={(v) => set({ deviceStreaming: v })} label="主動式串流" />
        </div>
        <button className="row-card" {...f.bind(1)}>
          <Icon name="plus" size={24} />
          <span className="row-label">新增裝置</span>
        </button>
      </div>
    </Page>
  )
}

export function ControlPage() {
  const { s, set } = useHeadphones()
  const actions: [ControlAction, string, string, React.ReactNode][] = [
    ['spatial', '變更空間音效', '循環呈現靜態、動態和關閉設定。', <Img src="spatial.png" w={27} h={26} />],
    ['voice', '存取語音助理', '在您的行動裝置上使用語音控制。', <Icon name="mic" size={26} />],
    ['spotify', 'Spotify', '使用控制功能來恢復Spotify。請確認您的Spotify應用程式是最新版本。', <Img src="spotify.png" w={28} h={28} />],
  ]
  const f = useFocusList('control', [
    { id: 'toggle', activate: () => set({ control: !s.control }) },
    ...actions.map(([a]) => ({ id: a, activate: () => s.control && set({ controlAction: a }) })),
  ])
  return (
    <Page title="耳機控制">
      <Img className="ear" src="ear.png" w={300} h={217} />
      <p className="caption">觸摸並按住右耳罩上的音量條來使用功能。</p>
      <div className="card-row" role="button" {...f.bind(0)}>
        <span>耳機控制</span>
        <Toggle on={s.control} onChange={(v) => set({ control: v })} label="耳機控制" />
      </div>
      <div className={`radio-list ${s.control ? '' : 'disabled'}`}>
        {actions.map(([a, title, desc, icon], i) => (
          <button key={a} className="radio-row" {...f.bind(i + 1)}>
            <span className="radio-icon">{icon}</span>
            <span className="radio-text">
              <b>{title}</b>
              <small>{desc}</small>
            </span>
            <span className={`radio ${s.controlAction === a ? 'checked' : ''}`} />
          </button>
        ))}
      </div>
    </Page>
  )
}

const TIPS = [
  ['開關機', '按住電源鍵 2 秒即可開機或關機。'],
  ['電話設定', '來電時按一下多功能按鍵接聽，按住 1 秒拒接。'],
  ['模式設定', '連按兩下多功能按鍵可切換降躁模式。'],
  ['購買設定', '可在設定中查看保固與購買資訊。'],
]

export function TipsPage() {
  const f = useFocusList(
    'tips',
    TIPS.map(([t]) => ({ id: t, activate: () => {} })),
  )
  return (
    <Page title="提示">
      <div className="stack">
        {TIPS.map(([title, desc], i) => (
          <div key={title} className="row-card tall" role="button" {...f.bind(i)}>
            <Icon name="help" size={24} />
            <span className="row-label">
              {title}
              <small>{desc}</small>
            </span>
          </div>
        ))}
      </div>
    </Page>
  )
}

export function SettingsPage() {
  const rows: [string, string, string?][] = [
    ['關於', '產品名稱', 'Headphone xxxx'],
    ['關於', '產品版本', '27.20.01'],
    ['連接', '裝置'],
    ['支援', '技術資訊'],
    ['支援', '常見問題'],
  ]
  const f = useFocusList(
    'settings',
    rows.map(([, label]) => ({ id: label, activate: () => {} })),
  )
  const groups = ['關於', '連接', '支援']
  return (
    <Page title="設定">
      {groups.map((g) => (
        <div key={g} className="group">
          <h3>{g}</h3>
          <div className="group-card">
            {rows.map(([gg, label, value], i) =>
              gg !== g ? null : (
                <button key={label} className="group-row" {...f.bind(i)}>
                  <span>{label}</span>
                  {value && <span className="group-value">{value}</span>}
                  <Icon name="chevron" size={18} />
                </button>
              ),
            )}
          </div>
        </div>
      ))}
    </Page>
  )
}

export const PAGES: Record<Exclude<Route, 'home'>, () => React.ReactElement> = {
  anc: AncPage,
  personal: PersonalPage,
  eq: EqPage,
  spatial: SpatialPage,
  device: DevicePage,
  control: ControlPage,
  tips: TipsPage,
  settings: SettingsPage,
}
