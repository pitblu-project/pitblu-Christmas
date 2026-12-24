import { useEffect, useRef, useState } from 'react'
import {
  AdditiveBlending, Color, DoubleSide, Group, LineSegments, Mesh, Object3D,
  OrthographicCamera, Scene, ShaderMaterial, Vector3, WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { turkeyAnchors, turkeyCamera } from './turkeyData'
import './turkey.css'

const { aimY, extent, pitch } = turkeyCamera
const view = new Vector3(0, -Math.sin(pitch), Math.cos(pitch))
const up = new Vector3(0, Math.cos(pitch), Math.sin(pitch))
const base = import.meta.env.BASE_URL
const yawStart = 5
const pitchStart = 17.5
const turnStops = [
  { time: 0, angle: 0 },
  { time: 2.6, angle: Math.PI / 2 },
  { time: 3.65, angle: Math.PI / 2 },
  { time: 6.1, angle: Math.PI },
  { time: 7.15, angle: Math.PI },
  { time: 11.4, angle: Math.PI * 2 },
]
const turnDuration = turnStops[turnStops.length - 1].time
type RotationAxis = 'YAW' | 'PITCH'
type ProjectedPoint = { x: number; y: number }

function spinAngle(time: number) {
  for (let i = 1; i < turnStops.length; i++) {
    const left = turnStops[i - 1]
    const right = turnStops[i]
    if (time > right.time) continue
    const progress = Math.max(0, (time - left.time) / (right.time - left.time))
    const eased = progress * progress * (3 - 2 * progress)
    return left.angle + (right.angle - left.angle) * eased
  }
  return 0
}

export const turkeyProbePositions = turkeyAnchors.map(([x, y, z]) => ({
  x: .5 + x / extent,
  y: .5 - ((y - aimY) * up.y + z * up.z) / extent,
}))

const vertexShader = `
varying vec3 vSkinNormal;
varying vec3 vSkinPosition;
varying float vScanHeight;
#ifdef CONTOURS
attribute float _intensity;
varying float vContourIntensity;
#endif

void main() {
  vSkinNormal = mat3(modelMatrix) * normal;
  vSkinPosition = position;
#ifdef CONTOURS
  vContourIntensity = _intensity;
#endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vScanHeight = gl_Position.y / gl_Position.w;
}
`

const fragmentShader = `
uniform vec3 uView;
uniform float uTime;
uniform float uIntensity;
varying vec3 vSkinNormal;
varying vec3 vSkinPosition;
varying float vScanHeight;
#ifdef CONTOURS
varying float vContourIntensity;
#endif

float sq(float value) {
  return value * value;
}

void main() {
  vec3 normal = normalize(vSkinNormal);
  float facing = max(0.0, dot(normal, uView));
  float edge = sq(1.0 - facing);
  float key = max(0.0, dot(normal, vec3(-0.39, 0.59, 0.70)));
  float phase = mod(uTime, 10.5);
  float sweep = mix(1.01, -1.24, clamp(phase / 5.0, 0.0, 1.0));
  float scanOffset = vScanHeight - sweep;
  float strength = (1.0 - smoothstep(4.7, 5.0, phase)) * uIntensity;
  float beam = exp(-18000.0 * sq(scanOffset)) * strength;
  float halo = exp(-365.0 * sq(scanOffset)) * strength;
  float echo = exp(-9500.0 * sq(scanOffset - 0.055)) * strength;
  float wake = smoothstep(0.0, 0.025, scanOffset) * exp(-12.0 * max(0.0, scanOffset)) * strength;
  vec3 p = vSkinPosition;
  float shoulder = exp(-sq(abs(p.x) - 0.64) / 0.28 - sq(p.y - 1.03) / 0.35) * max(0.0, p.z + 0.22);
  float joint = exp(-sq(abs(p.x) - 1.4) / 0.086 - sq(p.y + 1.93) / 0.28);
  float crease = exp(-sq(p.x) / 0.020 - sq(p.y - 0.45) / 1.8) * max(0.0, p.z);
  float sculptedLight = shoulder + 0.5 * joint - 0.5 * crease;
#ifdef CONTOURS
  vec3 mint = vec3(0.05, 0.51, 0.32) + vec3(0.12, 0.19, 0.15) * key
    + vec3(0.18, 0.31, 0.30) * edge + vec3(0.10, 0.19, 0.15) * sculptedLight;
  float glow = 1.0 + 0.09 * sin(uTime * 0.83) * uIntensity + halo * 0.70 + wake * 0.28;
  vec3 scanLight = vec3(0.52, 1.0, 0.82) * (beam + 0.31 * echo);
  gl_FragColor = vec4(mint * glow + scanLight, (0.47 + edge * 0.23 + beam * 0.24) * vContourIntensity);
#else
  vec3 emerald = vec3(0.012, 0.077, 0.034) + vec3(0.021, 0.15, 0.085) * key
    + vec3(0.015, 0.16, 0.093) * edge + vec3(0.02, 0.18, 0.10) * sculptedLight;
  vec3 scanLight = vec3(0.28, 0.63, 0.48) * (beam + 0.20 * echo)
    + vec3(0.033, 0.16, 0.105) * (halo + 0.40 * wake);
  gl_FragColor = vec4(emerald + scanLight, 0.98);
#endif
}
`

function makeCamera() {
  const half = extent / 2
  const camera = new OrthographicCamera(-half, half, half, -half, .1, 30)
  camera.position.copy(view).multiplyScalar(8).add(new Vector3(0, aimY, 0))
  camera.up.copy(up)
  camera.lookAt(0, aimY, 0)
  camera.updateMatrixWorld()
  return camera
}

function disposeMeshes(scene: Object3D) {
  scene.traverse(object => {
    if (object instanceof Mesh || object instanceof LineSegments) {
      object.geometry.dispose()
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      for (const material of materials) material.dispose()
    }
  })
}

interface TurkeyProps {
  staticMode?: boolean
  intensity?: number
  rotate?: boolean
  onProbeFrame?: (locations: readonly ProjectedPoint[]) => void
  className?: string
}

export function Turkey({ staticMode = false, intensity = 1, rotate = true, onProbeFrame, className = '' }: TurkeyProps) {
  const imageStage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const angleLabel = useRef<SVGTextElement>(null)
  const axisLabel = useRef<SVGTextElement>(null)
  const angleNeedle = useRef<SVGPathElement>(null)
  const animation = useRef({ intensity, rotate, invalidate: () => {} })
  const [ready, setReady] = useState(false)
  useEffect(() => {
    animation.current.intensity = Math.max(0, Math.min(1, intensity))
    animation.current.rotate = rotate
    animation.current.invalidate()
  }, [intensity, rotate])

  useEffect(() => {
    const element = canvas.current
    const stage = imageStage.current
    if (staticMode || !element || !stage) return
    let renderer: WebGLRenderer
    const options: WebGLContextAttributes = { antialias: true, alpha: true, powerPreference: 'low-power' }
    try {
      const context = element.getContext('webgl2', options)
      if (!context) return
      renderer = new WebGLRenderer({ canvas: element, context, ...options })
    } catch {
      return
    }
    renderer.setClearColor(new Color(0), 0)
    const scene = new Scene()
    const modelPivot = new Group()
    modelPivot.position.y = aimY
    scene.add(modelPivot)
    const camera = makeCamera()
    const projected = turkeyAnchors.map(() => ({ x: 0, y: 0 }))
    const point = new Vector3()
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const uniforms = { uView: { value: view }, uTime: { value: 0 }, uIntensity: { value: 0 } }
    const skin = new ShaderMaterial({
      uniforms, vertexShader, fragmentShader, side: DoubleSide, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    })
    const cage = new ShaderMaterial({
      uniforms, vertexShader, fragmentShader, defines: { CONTOURS: 1 }, toneMapped: false,
      transparent: true, depthWrite: false, blending: AdditiveBlending,
    })
    let disposed = false
    let lost = false
    let loaded = false
    let painted = false
    let visible = true
    let frame = 0
    let seconds = 0
    let orbitSeconds = 0
    let orbiting = false
    let lastAngle = 0
    let lastAxis: RotationAxis = 'YAW'
    let previous = 0
    let lastPaint = 0
    let resolutionScale = Math.min(window.devicePixelRatio, 1.65)
    let frameOverruns = 0
    let width = 0
    let height = 0
    function resize() {
      if (!stage) return
      const bounds = stage.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      renderer.setPixelRatio(Math.min(resolutionScale, 1600 / Math.max(1, width, height)))
      renderer.setSize(width, height, false)
      invalidate()
    }
    function isVisible() {
      return visible && !document.hidden && !disposed && !lost
    }
    function invalidate() {
      if (!frame && loaded && isVisible() && width && height) frame = requestAnimationFrame(render)
    }
    function drawOrbit(active: boolean, axis: RotationAxis, angle: number) {
      if (orbiting !== active) {
        orbiting = active
        stage?.toggleAttribute('data-orbiting', active)
      }
      if (axis === lastAxis && angle === lastAngle) return
      if (axis !== lastAxis && axisLabel.current) axisLabel.current.textContent = axis
      const degrees = Math.round(angle * 180 / Math.PI) % 360
      const previousDegrees = Math.round(lastAngle * 180 / Math.PI) % 360
      if (degrees !== previousDegrees) {
        if (angleLabel.current) angleLabel.current.textContent = String(degrees).padStart(3, '0') + '°'
        angleNeedle.current?.setAttribute('transform', `rotate(${degrees})`)
      }
      lastAngle = angle
      lastAxis = axis
      modelPivot.rotation.set(axis === 'PITCH' ? angle : 0, axis === 'YAW' ? angle : 0, 0)
      const zoom = 1 - .14 * Math.sin(angle) ** 2 - .03 * Math.sin(angle / 2) ** 2
      if (camera.zoom !== zoom) {
        camera.zoom = zoom
        camera.updateProjectionMatrix()
      }
      if (angle === 0) {
        onProbeFrame?.(turkeyProbePositions)
        return
      }
      modelPivot.updateMatrix()
      turkeyAnchors.forEach(([x, y, z], index) => {
        point.set(x, y - aimY, z).applyMatrix4(modelPivot.matrix).project(camera)
        projected[index].x = (1 + point.x) / 2
        projected[index].y = (1 - point.y) / 2
      })
      onProbeFrame?.(projected)
    }
    function render(now: number) {
      frame = 0
      if (!isVisible()) return
      const amount = reducedMotion.matches ? 0 : animation.current.intensity
      const turning = amount > 0 && animation.current.rotate
      if (amount > 0) {
        const delta = previous ? Math.min(.1, (now - previous) / 1000) : 0
        seconds += delta
        orbitSeconds = turning ? (orbitSeconds + delta * (.7 + .55 * amount)) % 36 : 0
        previous = now
        frame = requestAnimationFrame(render)
        if (now - lastPaint < 1000 / 30 - 1) return
      } else {
        previous = 0
        orbitSeconds = 0
      }
      if (previous && lastPaint && now - lastPaint > 58) frameOverruns++
      else frameOverruns = Math.max(0, frameOverruns - 1)
      if (frameOverruns > 18 && resolutionScale > .85) {
        resolutionScale = Math.max(.85, resolutionScale * .8)
        frameOverruns = 0
        resize()
      }
      lastPaint = now
      uniforms.uTime.value = amount > 0 ? seconds : 8
      uniforms.uIntensity.value = amount
      const axis = orbitSeconds >= pitchStart ? 'PITCH' : 'YAW'
      const phase = orbitSeconds - (axis === 'PITCH' ? pitchStart : yawStart)
      const showOrbit = turning && phase >= 0 && phase < turnDuration
      drawOrbit(showOrbit, axis, showOrbit ? spinAngle(phase) : 0)
      renderer.render(scene, camera)
      if (!painted) {
        painted = true
        setReady(true)
      }
    }
    function showFallback(event: Event) {
      event.preventDefault()
      lost = true
      painted = false
      orbitSeconds = 0
      drawOrbit(false, 'YAW', 0)
      setReady(false)
    }
    function restore() {
      lost = false
      invalidate()
    }
    function visibilityChanged() {
      previous = 0
      if (isVisible()) invalidate()
      else if (frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
    }
    const size = new ResizeObserver(resize)
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      visibilityChanged()
    })
    size.observe(stage)
    onScreen.observe(stage)
    reducedMotion.addEventListener('change', invalidate)
    document.addEventListener('visibilitychange', visibilityChanged)
    element.addEventListener('webglcontextlost', showFallback)
    element.addEventListener('webglcontextrestored', restore)
    animation.current.invalidate = invalidate

    const loader = new GLTFLoader()
    void loader.loadAsync(`${base}assets/turkey.glb`).then(model => {
      if (disposed) {
        disposeMeshes(model.scene)
        return
      }
      model.scene.traverse(object => {
        if (object instanceof Mesh || object instanceof LineSegments) {
          object.material.dispose()
          object.material = object instanceof LineSegments ? cage : skin
          object.renderOrder = object instanceof LineSegments ? 1 : 0
        }
      })
      model.scene.position.y -= aimY
      modelPivot.add(model.scene)
      loaded = true
      resize()
    }).catch(() => {
      if (!disposed) setReady(false)
    })

    return () => {
      disposed = true
      if (frame) cancelAnimationFrame(frame)
      animation.current.invalidate = () => {}
      drawOrbit(false, 'YAW', 0)
      size.disconnect()
      onScreen.disconnect()
      reducedMotion.removeEventListener('change', invalidate)
      document.removeEventListener('visibilitychange', visibilityChanged)
      element.removeEventListener('webglcontextlost', showFallback)
      element.removeEventListener('webglcontextrestored', restore)
      disposeMeshes(scene)
      skin.dispose()
      cage.dispose()
      renderer.dispose()
      setReady(false)
    }
  }, [staticMode, onProbeFrame])

  return (
    <div className={`turkey-view ${className}`} role="img" aria-label="Emerald wireframe of a prepared turkey with four thermometer positions">
      <div className="turkey-view__frame" ref={imageStage}>
        <img className="turkey-view__fallback" src={`${base}assets/turkey-fallback.png`} alt="" draggable={false} hidden={ready && !staticMode} />
        {!staticMode && <canvas ref={canvas} className="turkey-view__canvas" aria-hidden="true" data-rendered={ready} />}
        <svg className="turkey-view__orbit" viewBox="0 0 600 600" aria-hidden="true">
          <path className="orbit-brackets" d="M80 156V112h44m352 0h44v44M80 436v44h44m352 0h44v-44" />
          <g transform="translate(461 62)">
            <path className="orbit-plate" d="M-23-22h97l7 7v37h-97l-7-7z" />
            <circle r="16" fill="#001b15" />
            <path d="M0-11v3m11 8H8m-8 11V8m-11-8h3" className="orbit-brackets" />
            <path d="M0-17v6" ref={angleNeedle} className="orbit-needle" />
            <text ref={axisLabel} x="26" y="-3" className="orbit-caption">YAW</text>
            <text ref={angleLabel} x="26" y="15" className="orbit-degrees">000°</text>
          </g>
        </svg>
      </div>
    </div>
  )
}
