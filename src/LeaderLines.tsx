import { useId, useLayoutEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { ids, type Probe, type ProbeConfig, type ProbeId } from './data'
import { turkeyProbePositions } from './turkey/Turkey'

export const turkeyBox = { x: 340, y: 60, size: 600 }
const portraitBox = { x: 3, y: 49, size: 384 }
const landscapeJoints = [[327, 159, 382], [953, 159, 897], [322, 436, 359], [960, 436, 921]]

type Point = { x: number; y: number }
export type TrackProbes = (locations: readonly Point[]) => void

function route(location: Point, index: number, portrait: boolean) {
  const box = portrait ? portraitBox : turkeyBox
  const anchor = { x: box.x + box.size * location.x, y: box.y + box.size * location.y }
  const left = index % 2 === 0
  if (portrait) {
    if (index < 2) {
      const x = left ? 96 : 294
      return [{ x, y: 425 }, { x, y: Math.min(425, anchor.y + 53) }, anchor]
    }
    const edge = left ? 5 : 385
    return [{ x: left ? 13 : 377, y: 594 }, { x: edge, y: 594 }, { x: edge, y: anchor.y + 26 }, anchor]
  }
  const [panel, y, elbow] = landscapeJoints[index]
  return [{ x: panel, y }, { x: elbow, y }, anchor]
}

const pathData = (points: Point[]) => points.map(({ x, y }, i) =>
  `${i === 0 ? 'M' : 'L'}${x.toFixed(3)} ${y.toFixed(3)}`).join('')
const position = ({ x, y }: Point) => `translate(${x.toFixed(3)} ${y.toFixed(3)})`

function intersection(a: Point, b: Point, c: Point, d: Point): Point | null {
  const abx = b.x - a.x, aby = b.y - a.y
  const cdx = d.x - c.x, cdy = d.y - c.y
  const divisor = abx * cdy - aby * cdx
  if (Math.abs(divisor) < .001) return null
  const acx = c.x - a.x, acy = c.y - a.y
  const first = (acx * cdy - acy * cdx) / divisor
  const second = (acx * aby - acy * abx) / divisor
  return first > 0 && first < 1 && second > 0 && second < 1
    ? { x: a.x + first * abx, y: a.y + first * aby } : null
}

function disc(point: Point, radius: number) {
  const x = (point.x - radius).toFixed(3)
  const y = point.y.toFixed(3)
  return `M${x} ${y}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0Z`
}

function passesMarker(route: Point[], marker: Point) {
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i]
    const dx = b.x - a.x, dy = b.y - a.y
    const lengthSquared = dx * dx + dy * dy
    if (!lengthSquared) continue
    const along = Math.max(0, Math.min(1, ((marker.x - a.x) * dx + (marker.y - a.y) * dy) / lengthSquared))
    if ((a.x + along * dx - marker.x) ** 2 + (a.y + along * dy - marker.y) ** 2 < 100) return true
  }
  return false
}

function crossingGaps(routes: Point[][], index: number) {
  const own = routes[index]
  let gaps = ''
  for (let other = 0; other < routes.length; other++) {
    if (other === index) continue
    const route = routes[other]
    const marker = route[route.length - 1]
    if (passesMarker(own, marker)) gaps += disc(marker, 10)
    // The later stroke passes over the gap in the earlier stroke.
    if (other < index) continue
    for (let i = 1; i < own.length; i++) {
      for (let j = 1; j < route.length; j++) {
        const crossing = intersection(own[i - 1], own[i], route[j - 1], route[j])
        if (crossing) gaps += disc(crossing, 5)
      }
    }
  }
  return gaps
}

export function LeaderLines({ probeConfigs, probes, alerts, portrait, trackRef }: {
  probeConfigs: ProbeConfig[]; probes: Probe[]; alerts: Set<ProbeId>; portrait: boolean;
  trackRef: RefObject<TrackProbes | null>
}) {
  const svg = useRef<SVGSVGElement>(null)
  const lastLocations = useRef<readonly Point[]>(turkeyProbePositions)
  const maskId = useId().replace(/[^\w-]/g, '')
  const width = portrait ? 390 : 1280
  const height = portrait ? 732 : 720
  useLayoutEffect(() => {
    const paths = svg.current?.querySelectorAll<SVGPathElement>('.leader-path')
    const markers = svg.current?.querySelectorAll<SVGGElement>('[data-probe-anchor]')
    const masks = svg.current?.querySelectorAll<SVGPathElement>('[data-crossing-mask]')
    if (!paths || !markers || !masks) return
    const track: TrackProbes = locations => {
      lastLocations.current = locations
      const routes = locations.map((point, index) => route(point, index, portrait))
      routes.forEach((points, index) => {
        paths[index].setAttribute('d', pathData(points))
        markers[index].setAttribute('transform', position(points[points.length - 1]))
        const gaps = crossingGaps(routes, index)
        if (gaps) {
          masks[index].setAttribute('d', gaps)
          paths[index].setAttribute('mask', `url(#${maskId}-${ids[index]})`)
        } else {
          paths[index].removeAttribute('mask')
        }
      })
    }
    trackRef.current = track
    track(lastLocations.current)
    return () => { trackRef.current = null }
  }, [portrait, trackRef, maskId])

  const routes = turkeyProbePositions.map((point, index) => route(point, index, portrait))
  return <svg ref={svg} className={`leader-lines ${portrait ? 'portrait-lines' : ''}`}
    viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
    <defs>
      {ids.map(id => <mask id={`${maskId}-${id}`} key={id} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
        <rect width={width} height={height} fill="white" />
        <path data-crossing-mask="" fill="black" />
      </mask>)}
    </defs>
    {ids.map((id, i) => {
      const points = routes[i]
      const good = probes[i]?.status === 'live'
      return <g key={id} data-probe-marker={id} data-state={good ? 'active' : 'quiet'}
        className="leader" style={{ '--tone': alerts.has(id) ? '#ffab55' : probeConfigs[i]?.color } as CSSProperties}>
        <path d={pathData(points)} className="leader-path" />
        <g data-probe-anchor="" transform={position(points[points.length - 1])}>
          <circle r="15.8" className="marker-halo" />
          <circle r="11" className="marker-shell" />
          <circle r="9.6" className="marker-pulse" style={{ animationDelay: `${i * -.56}s` }} />
          <g key={probes[i]?.observedAt ?? ''} className="marker-core"><circle r="5.5" /></g>
        </g>
      </g>
    })}
  </svg>
}
