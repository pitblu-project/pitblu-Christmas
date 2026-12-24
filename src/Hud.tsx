import { useEffect, useId, useRef, type CSSProperties } from 'react'
import { temperature, statusLabels, type Point, type Probe, type ProbeConfig, type Unit } from './data'

const TAU = 2 * Math.PI
const point = (angle: number, radius: number) => [640 + Math.cos(angle) * radius, 334 + Math.sin(angle) * radius]
const tick = (angle: number, radius: number, length: number) => {
  const a = point(angle, radius)
  const b = point(angle, radius - length)
  return `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`
}
const ticks = Array.from({ length: 420 }, (_, i) => {
  const angle = i * TAU / 420
  return i % 105 < 3 || i % 105 > 101 ? '' : tick(angle, 294, i % 7 === 0 ? 7.5 : 4 + i % 2)
}).join('')
const axisTicks = Array.from({ length: 36 }, (_, i) => tick(i * TAU / 36, 274, i % 3 === 0 ? 8 : 3)).join('')
const random = (i: number) => {
  const value = Math.sin(i * 163.8167 + 59.782) * 43758.5453
  return value - Math.floor(value)
}
const stars = Array.from({ length: 129 }, (_, i) => ({
  x: random(i + 38) * 1280, y: random(i + 125) * 710 + 5,
  r: .55 + random(i + 350) ** 2.9 * 2.49, opacity: .32 + .58 * random(i + 900),
}))

export function Icon({ name, className }: { name: 'gear' | 'clock' | 'graph' | 'close' | 'mute' | 'expand'; className?: string }) {
  const paths = {
    gear: 'M9.7 3h4.6l.6 2.3 1.6.9 2.3-.6 2.3 4-1.7 1.7v2.1l1.7 1.7-2.3 4-2.3-.6-1.6.9-.6 2.3H9.7l-.6-2.3-1.6-.9-2.3.6-2.3-4 1.7-1.7v-2.1L2.9 9.6l2.3-4 2.3.6 1.6-.9z M15.3 12.2a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0z',
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 6v6l4 2.5',
    graph: 'M3 4v16h18 M6 15l4-4 4 2 5-7',
    close: 'M6 6l12 12M18 6 6 18',
    mute: 'M3 9v6h4l5 5V4L7 9H3zm13 0 5 6m0-6-5 6',
    expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  }
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}

export function HudBackground({ snow }: { snow: boolean }) {
  return <svg className="hud-back" viewBox="0 0 1280 720" aria-hidden="true">
    <defs>
      <pattern id="grid-small" width="18" height="18" patternUnits="userSpaceOnUse">
        <path d="M18 0H0V18" fill="none" stroke="#125245" strokeWidth=".65" opacity=".31" />
      </pattern>
      <pattern id="grid-large" width="90" height="90" patternUnits="userSpaceOnUse">
        <path d="M90 0H0V90" fill="none" stroke="#165445" strokeWidth=".65" opacity=".36" />
        <circle cx="0" cy="0" r="1.2" fill="#398965" opacity=".55" />
      </pattern>
      <radialGradient id="grid-shade">
        <stop offset=".12" stopColor="#00150f" stopOpacity=".25"/>
        <stop offset=".67" stopColor="#00150f" stopOpacity="0"/>
        <stop offset="1" stopColor="#000b08" stopOpacity=".40"/>
      </radialGradient>
      <radialGradient id="star-light">
        <stop stopColor="#fff8cb"/><stop offset=".18" stopColor="#ffdc84" stopOpacity=".88"/>
        <stop offset="1" stopColor="#ffd16a" stopOpacity="0"/>
      </radialGradient>
      <filter id="soft-snow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.15"/></filter>
      <linearGradient id="arc-shade" x1="0" y1="0" x2="0.9" y2="1">
        <stop stopColor="#cfac56" stopOpacity=".53"/><stop offset=".49" stopColor="#94773e" stopOpacity=".22"/><stop offset="1" stopColor="#f2cf76" stopOpacity=".5"/>
      </linearGradient>
      <clipPath id="dial-crop"><rect x="0" y="57" width="1280" height="584" /></clipPath>
    </defs>
    <rect width="1280" height="720" fill="url(#grid-small)" />
    <rect width="1280" height="720" fill="url(#grid-large)" />
    <rect width="1280" height="720" fill="url(#grid-shade)" />
    <g clipPath="url(#dial-crop)">
      <g fill="none" stroke="url(#arc-shade)">
        {[224, 242, 263, 275, 302, 332].map((r, i) => <circle key={r} cx="640" cy="334" r={r} strokeWidth={i === 5 ? 1.25 : .75} opacity={i >= 2 ? 1 : .51} />)}
        <path d={axisTicks} stroke="#c69e42" strokeWidth=".7" opacity=".43"/>
        <path className="dial-ticks" d={ticks} stroke="#d7ae50" strokeWidth=".8" opacity=".69"/>
        <path d="M274 312v76m732-76v76M381 94l26-20m492 0 26 20M382 575l26 23m490 0 28-23" stroke="#dcb956" strokeDasharray="1 6"/>
        <path d="M311 334h658M640 58v570" stroke="#c3a359" opacity=".4"/>
        <path d="M327 334h35m556 0h35M640 57v24m0 485v68" stroke="#f5d880" strokeWidth="1.3" opacity=".84"/>
        <path d="M351 329v10m578-10v10M634 70h12m-12 536h12" stroke="#edcc6c" strokeWidth=".75"/>
        <path className="dial-sweep" d="M640 334L794 105" stroke="#bcefad" strokeWidth="12" opacity=".045"/>
      </g>
    </g>
    {snow && <g fill="#cfe9e2">
      {stars.map(({ x, y, r, opacity }, i) => <circle key={i} cx={x} cy={y} r={r} opacity={opacity} filter={r > 1.4 ? 'url(#soft-snow)' : undefined}/>)}
    </g>}
    {[[28, 235, 8], [331, 593, 9], [923, 91, 7], [1257, 95, 10], [1226, 318, 11], [950, 593, 9]].map(([x, y, r], i) => (
      <g key={x} className="star-flare" style={{ '--star-delay': `${i * -2.8}s` } as CSSProperties} transform={`translate(${x} ${y})`}>
        <circle r={r * 1.6} fill="url(#star-light)" opacity=".6"/>
        <path d={`M0 ${-r * 1.35} .65 -1 ${r} 0 .65 1 0 ${r * 1.35} -.65 1 ${-r} 0 -.65 -1Z`} fill="#ffde9a"/>
        <path d="M-3-3 3 3m0-6-6 6" stroke="#ffeab4" strokeWidth=".5"/>
      </g>
    ))}
  </svg>
}
export type ChartData = { id: number; tone: string; points: Point[]; name?: string }
export function Chart({ series, detail = false, unit = 'C', targets = [] }: {
  series: ChartData[]; detail?: boolean; unit?: Unit; targets?: { value: number; tone: string }[]
}) {
  const gradient = useId().replaceAll(':', '')
  const valid = series.flatMap(item => item.points.filter(point => point.temperatureC !== null))
  const time = series.flatMap(item => item.points.map(point => Date.parse(point.at)))
  const values = valid.map(point => point.temperatureC!).concat(targets.map(target => target.value))
  const from = time.length ? Math.min(...time) : Date.now()
  const to = time.length ? Math.max(...time) : from
  const min = values.length ? Math.min(...values) : 0
  const max = values.length ? Math.max(...values) : 1
  const range = Math.max(1, max - min)
  const width = detail ? 720 : 238
  const height = detail ? 228 : 43
  const startX = detail ? 44 : 17
  const endX = width - (detail ? 19 : 3)
  const topY = detail ? 16 : 6
  const endY = height - (detail ? 26 : 4)
  const mapY = (value: number) => endY - (value - min) / range * (endY - topY)
  const mapPoint = (point: Point) => ({
    x: to > from ? startX + (Date.parse(point.at) - from) / (to - from) * (endX - startX) : endX,
    y: mapY(point.temperatureC ?? min),
  })
  const ticks = Array.from({ length: detail ? 6 : 7 }, (_, i) => i / (detail ? 5 : 6))
  return <svg role={detail ? 'img' : undefined} aria-hidden={detail ? undefined : true}
    aria-label={detail ? 'Temperature history chart' : undefined} className={detail ? 'chart chart-full' : 'chart'}
    viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
    <defs>
      {series.map(item => <linearGradient key={item.id} id={`${gradient}-${item.id}`} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor={item.tone} stopOpacity=".28" /><stop offset="1" stopColor={item.tone} stopOpacity="0.015" />
      </linearGradient>)}
    </defs>
    <g stroke="currentColor" strokeWidth=".7" opacity={detail ? .36 : .63}>
      <path d={`M${startX - (detail ? 0 : 11)} ${topY - 3}V${endY + 2}H${endX}`} fill="none"/>
      {ticks.map(i => {
        const y = endY - (endY - topY + (detail ? 0 : 3)) * i
        return <path key={i} d={`M${detail ? startX : 1} ${y}H${detail ? endX : 6}`} opacity={detail ? .56 : 1} />
      })}
    </g>
    {detail && ticks.map(i => {
      const y = endY - (endY - topY) * i
      return <text key={i} x="36" y={y + 4} textAnchor="end">{temperature(min + range * i, unit)}°</text>
    })}
    {detail && targets.map((target, i) => <path key={i} d={`M${startX} ${mapY(target.value)}H${endX}`} fill="none" strokeDasharray="5 4" stroke={target.tone} opacity=".75" />)}
    {series.map(item => {
      const sections: { x: number; y: number }[][] = []
      let section: { x: number; y: number }[] = []
      for (const point of item.points) {
        if (point.temperatureC === null) {
          if (section.length) sections.push(section)
          section = []
        } else {
          section.push(mapPoint(point))
        }
      }
      if (section.length) sections.push(section)
      return <g key={item.id} style={{ '--tone': item.tone } as CSSProperties}>
        {sections.map((points, index) => {
          const first = points[0], last = points[points.length - 1]
          const path = points.map((point, i) => `${i ? 'L' : 'M'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join('')
          return <g key={index}>
            {series.length === 1 && <path d={`${path}V${endY + 2}H${first.x}Z`} fill={`url(#${gradient}-${item.id})`} />}
            <path className="chart-trace" d={path} stroke={item.tone} />
            {(!detail || points.length <= 1) && [first, ...points.slice(-5, -1).filter((_, i) => i % 2 === 0), last]
              .map((point, i) => <circle key={i} cx={point.x} cy={point.y} r={i === 0 ? 1.8 : 2.05} fill={item.tone} />)}
          </g>
        })}
      </g>
    })}
    {detail && time.length > 0 && ticks.map(i => <text key={i} x={startX + i * (endX - startX)} y={height - 6} textAnchor={i === 0 ? 'start' : i === 1 ? 'end' : 'middle'}>
      {new Date(from + (to - from) * i).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
    </text>)}
  </svg>
}
const panelPath = 'M8 1H263L271 9V168L263 176H8L1 168V9Z'
const brackets = 'M1 21V9L8 1H21 M251 1H263L271 9V21 M271 156V168L263 176H251 M21 176H8L1 168V156'

export function ProbePanel({ config, sample, points, unit, warning, onClick }: {
  config: ProbeConfig; sample: Probe; points: Point[]; unit: Unit; warning: boolean; onClick: () => void
}) {
  const live = sample.status === 'live' && sample.temperatureC !== null
  return <button type="button" className={`probe-panel panel-${config.id} ${warning ? 'probe-warning' : ''}`}
    style={{ '--tone': warning ? '#ffab55' : config.color } as CSSProperties} onClick={onClick}
    aria-label={`Probe ${config.id}, ${config.name}, ${live ? temperature(sample.temperatureC, unit) + ' degrees ' + unit : statusLabels[sample.status]}. View graph.`}>
    <svg className="panel-frame" viewBox="0 0 272 177" preserveAspectRatio="none" aria-hidden="true">
      <path d={panelPath} className="panel-bg" />
      <path d={brackets} className="panel-brackets" />
    </svg>
    <span className="panel-title"><strong>0{config.id}</strong><span>{config.name}</span></span>
    <span className={`panel-value ${live ? '' : 'no-reading'}`}>{temperature(live ? sample.temperatureC : null, unit)}
      {live ? <small>°{unit}</small> : <small>{statusLabels[sample.status]}</small>}</span>
    <Chart series={[{ id: config.id, tone: warning ? '#ffab55' : config.color, points }]} />
  </button>
}

export function Snow({ enabled, intensity }: { enabled: boolean; intensity: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const target = canvas.current
    if (!target || !enabled || intensity === 0) return
    const context = target.getContext('2d')
    if (!context) return
    let width = 1, height = 1, frame = 0, previous = 0
    const particles = Array.from({ length: Math.round(24 + intensity * 28) }, (_, i) => ({
      x: random(i * 2 + 380), y: random(i * 2 + 381), size: .5 + random(i + 58) ** 4 * 1.8,
      speed: .008 + random(i + 112) * .016, depth: .3 + random(i + 360) * .45,
    }))
    const resize = () => {
      width = Math.max(1, target.clientWidth)
      height = Math.max(1, target.clientHeight)
      target.width = width
      target.height = height
    }
    const observer = new ResizeObserver(resize)
    resize()
    observer.observe(target)
    function draw(now: number) {
      frame = requestAnimationFrame(draw)
      if (document.hidden || !context || now - previous < 32) return
      const delta = Math.min(.08, (now - previous) / 1000)
      previous = now
      context.clearRect(0, 0, width, height)
      for (const flake of particles) {
        flake.y = (flake.y + flake.speed * delta * intensity) % 1
        flake.x = (flake.x + Math.sin(now * .0008 + flake.depth * 11) * delta * .006 + 1) % 1
        context.beginPath()
        context.fillStyle = `rgba(219,246,232,${flake.depth})`
        context.arc(flake.x * width, flake.y * height, flake.size, 0, TAU)
        context.fill()
      }
    }
    frame = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); context.clearRect(0, 0, width, height) }
  }, [enabled, intensity])
  return enabled ? <canvas className="snow" ref={canvas} aria-hidden="true" /> : null
}
