import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { writePreview } from './generate-turkey-preview.mjs'

// Sections are [height, centre x, centre depth, width radius, front radius, rear radius].
// Their outlines are interpolated before blending into one continuous skin.
const breast = [
  [-1.29, 0, .055, 0, 0, 0], [-1.16, 0, .14, .20, .24, .18],
  [-.96, 0, .25, .38, .39, .28], [-.70, 0, .23, .60, .52, .39],
  [-.36, 0, .16, .86, .69, .49], [.01, 0, .11, 1.03, .79, .58],
  [.39, 0, .04, 1.13, .87, .61], [.76, 0, 0, 1.10, .85, .60],
  [1.08, 0, -.04, .97, .76, .53], [1.34, 0, -.06, .78, .60, .43],
  [1.52, 0, -.08, .55, .39, .32], [1.62, 0, -.09, .35, .19, .18],
  [1.67, 0, -.13, 0, 0, 0],
]
const torso = [
  [-1.59, 0, -.13, 0, 0, 0], [-1.49, 0, -.14, .25, .28, .172],
  [-1.30, 0, -.20, .51, .34, .26], [-1.03, 0, -.25, .76, .42, .34],
  [-.69, 0, -.28, .93, .43, .44], [-.28, 0, -.31, .99, .42, .46],
  [.17, 0, -.33, .97, .39, .43], [.59, 0, -.34, .88, .32, .34],
  [.92, 0, -.32, .64, .26, .28], [1.22, 0, -.27, .35, .16, .16],
  [1.4, 0, -.26, 0, 0, 0],
]
const leg = [
  [-2.10, 1.41, .35, 0, 0, 0], [-2.056, 1.424, .36, .145, .121, .105],
  [-1.986, 1.43, .375, .219, .174, .149], [-1.89, 1.41, .38, .202, .172, .146],
  [-1.79, 1.36, .39, .129, .122, .105], [-1.68, 1.32, .39, .139, .13, .114],
  [-1.53, 1.255, .34, .183, .197, .172], [-1.36, 1.18, .23, .237, .257, .219],
  [-1.19, 1.125, .135, .327, .365, .29], [-.98, 1.10, .055, .415, .455, .355],
  [-.72, 1.113, .028, .500, .522, .42], [-.47, 1.092, -.026, .502, .513, .41],
  [-.24, 1.013, -.112, .451, .413, .35], [-.05, .926, -.16, .331, .292, .27],
  [.102, .83, -.19, .158, .15, .14], [.17, .79, -.20, 0, 0, 0],
]
const wing = [
  [.18, 1.55, -.21, 0, 0, 0], [.27, 1.55, -.23, .069, .10, .08],
  [.41, 1.51, -.24, .123, .16, .12], [.55, 1.41, -.26, .165, .23, .19],
  [.70, 1.32, -.28, .194, .29, .23], [.91, 1.23, -.29, .20, .33, .25],
  [1.12, 1.13, -.29, .234, .34, .24], [1.27, 1.06, -.27, .224, .29, .21],
  [1.40, .99, -.25, .172, .19, .15], [1.47, .96, -.239, .094, .10, .09],
  [1.50, .94, -.22, 0, 0, 0],
]

const parts = [
  { rows: breast, kind: 'breast', side: 1, rings: 69, ribs: 94 },
  { rows: torso, kind: 'torso', side: 1, rings: 41, ribs: 50 },
]
for (const side of [-1, 1]) {
  for (const [kind, rows, rings, ribs] of [['leg', leg, 52, 52], ['wing', wing, 37, 40]]) {
    const shift = side < 0 ? .018 : -.012
    const sections = rows.map(([y, x, z, w, f, b], index) => [
      y + shift * Math.sin(index * .47), x * side + .015 * Math.sin(index * .81), z,
      w * (1 + shift), f, b,
    ])
    parts.push({ rows: sections, kind, side, rings, ribs })
  }
}

function profile(part, y) {
  const rows = part.rows
  if (y <= rows[0][0]) return rows[0]
  if (y >= rows.at(-1)[0]) return rows.at(-1)
  let i = 0
  while (y > rows[i + 1][0]) i++
  const a = rows[i]
  const b = rows[i + 1]
  const prev = rows[Math.max(0, i - 1)]
  const next = rows[Math.min(rows.length - 1, i + 2)]
  const h = b[0] - a[0]
  const t = (y - a[0]) / h
  const t2 = t * t
  const t3 = t2 * t
  const row = [y]
  for (let j = 1; j < a.length; j++) {
    const m1 = (b[j] - prev[j]) / (b[0] - prev[0])
    const m2 = (next[j] - a[j]) / (next[0] - a[0])
    row[j] = (2 * t3 - 3 * t2 + 1) * a[j] + (t3 - 2 * t2 + t) * h * m1
      + (-2 * t3 + 3 * t2) * b[j] + (t3 - t2) * h * m2
  }
  return row
}

function sculpture(part, y, x, greatCircle) {
  if (part.kind === 'breast') {
    const along = Math.exp(-((y - .27) ** 2) / 1.54)
    const keel = -.283 * Math.exp(-(x * x) / .018) * along
    const lobes = .177 * Math.exp(-((Math.abs(x) - .39) ** 2) / .106) * along
    const lowerTuck = -.139 * Math.exp(-((y + 1.32) ** 2) / .063 - (x * x) / .095)
    return (keel + lobes + lowerTuck) * Math.max(0, greatCircle)
  }
  if (part.kind === 'wing') {
    const fold = (x * part.side - .11 * Math.sin(3.6 * (y - .16))) / .19
    const crest = -.080 * Math.exp(-(fold * fold) / .072 - ((y - .27) ** 2) / .68)
    return crest * Math.max(0, greatCircle)
  }
  if (part.kind === 'leg') {
    const joint = Math.exp(-((y + 1.983) ** 2) / .0051)
    return -.024 * joint * Math.exp(-(x * x) / .00135) * Math.max(0, greatCircle)
  }
  return 0
}

function distance(part, p, x, y, z) {
  const [height, cx, cz, w, front, back] = p
  if (height !== y || w < 1e-6) return Math.hypot(x - cx, y - height, z - cz)
  const ux = (x - cx) / w
  const rim = Math.sqrt(Math.max(0, 1 - ux * ux))
  const d = z - cz - sculpture(part, y, x - cx, rim)
  const depth = d > 0 ? front : back
  return (Math.hypot(ux, d / depth) - 1) * Math.min(w, depth)
}

function union(a, b, k) {
  const blend = Math.max(0, k - Math.abs(a - b)) / k
  return Math.min(a, b) - k * blend * blend * .25
}

function field(x, y, z, sections = parts.map(part => profile(part, y))) {
  let d = distance(parts[0], sections[0], x, y, z)
  for (let i = 1; i < parts.length; i++) {
    const blend = parts[i].kind === 'wing' ? .162 : .235
    d = union(d, distance(parts[i], sections[i], x, y, z), blend)
  }
  return d
}

function normal(x, y, z) {
  const e = .0024
  const nx = field(x + e, y, z) - field(x - e, y, z)
  const ny = field(x, y + e, z) - field(x, y - e, z)
  const nz = field(x, y, z + e) - field(x, y, z - e)
  const length = Math.hypot(nx, ny, nz) || 1
  return [nx / length, ny / length, nz / length]
}

function skin() {
  const bounds = [[-1.78, 1.78], [-2.22, 1.755], [-.86, 1.075]]
  const size = [108, 121, 61]
  const [nx, ny, nz] = size
  const steps = size.map((n, i) => (bounds[i][1] - bounds[i][0]) / (n - 1))
  const grid = new Float32Array(nx * ny * nz)
  const cells = new Int32Array(grid.length).fill(-1)
  const index = (x, y, z) => x + nx * (y + ny * z)
  const xs = Array.from({ length: nx }, (_, i) => bounds[0][0] + i * steps[0])
  const ys = Array.from({ length: ny }, (_, i) => bounds[1][0] + i * steps[1])
  const zs = Array.from({ length: nz }, (_, i) => bounds[2][0] + i * steps[2])
  const profiles = ys.map(y => parts.map(part => profile(part, y)))
  for (let z = 0; z < nz; z++) {
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) grid[index(x, y, z)] = field(xs[x], ys[y], zs[z], profiles[y])
    }
  }
  const positions = []
  const normals = []
  const indices = []
  const corners = Array.from({ length: 8 }, (_, i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1])
  const edges = corners.flatMap((_, i) => [1, 2, 4].filter(axis => !(i & axis)).map(axis => [i, i | axis]))
  const strides = [1, nx, nx * ny]
  for (let z = 0; z < nz - 1; z++) {
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        const values = corners.map(([cx, cy, cz]) => grid[index(x + cx, y + cy, z + cz)])
        const inside = values.filter(value => value < 0).length
        if (!inside || inside === 8) continue
        const center = [0, 0, 0]
        let count = 0
        for (const [a, b] of edges) {
          if ((values[a] < 0) === (values[b] < 0)) continue
          const t = values[a] / (values[a] - values[b])
          for (let axis = 0; axis < 3; axis++) center[axis] += corners[a][axis] * (1 - t) + corners[b][axis] * t
          count++
        }
        const vertex = center.map((offset, axis) => [xs[x], ys[y], zs[z]][axis] + steps[axis] * offset / count)
        const i = index(x, y, z)
        cells[i] = positions.length / 3
        positions.push(...vertex)
        normals.push(...normal(...vertex))
        for (let axis = 0; axis < 3; axis++) {
          if ((values[0] < 0) === (values[1 << axis] < 0)) continue
          const u = (axis + 1) % 3
          const v = (axis + 2) % 3
          if (![x, y, z][u] || ![x, y, z][v]) continue
          const a = cells[i]
          const b = cells[i - strides[u]]
          const c = cells[i - strides[u] - strides[v]]
          const d = cells[i - strides[v]]
          if (Math.min(a, b, c, d) < 0) continue
          if (values[0] < 0) indices.push(a, b, c, a, c, d)
          else indices.push(a, d, c, a, c, b)
        }
      }
    }
  }
  return { positions, normals, indices }
}

function cage() {
  const positions = []
  const normals = []
  const indices = []
  const weights = []
  for (const part of parts) {
    const start = part.rows[0][0]
    const end = part.rows.at(-1)[0]
    const minimum = start + .014
    const maximum = end - .014
    function point(angle, y) {
      if (part.kind === 'breast') {
        const latitude = Math.PI * (y - start) / (end - start)
        const shoulderBend = .096 * Math.sin(latitude) * Math.sin(angle) ** 2 * Math.max(0, Math.cos(angle))
        y += shoulderBend
      }
      const [, cx, cz, width, front, back] = profile(part, y)
      const x = width * Math.sin(angle)
      const rim = Math.cos(angle)
      const z = rim * (rim >= 0 ? front : back) + sculpture(part, y, x, rim)
      const worldX = cx + x
      const worldZ = cz + z
      const sectionProfiles = parts.map(component => profile(component, y))
      let otherSkinDistance = Infinity
      for (let i = 0; i < parts.length; i++) {
        if (parts[i] === part) continue
        otherSkinDistance = Math.min(otherSkinDistance, distance(parts[i], sectionProfiles[i], worldX, y, worldZ))
      }
      if (otherSkinDistance < -.041) return null
      const contact = Math.max(0, Math.min(1, (otherSkinDistance + .041) / .127))
      const weight = .07 + .93 * contact * contact * (3 - 2 * contact)
      const n = normal(worldX, y, worldZ)
      let p = [worldX, y, worldZ]
      for (let iteration = 0; iteration < 8; iteration++) {
        const depth = field(...p)
        if (depth >= .0011) break
        p = p.map((axis, i) => axis + n[i] * Math.max(.0015, Math.min(.028, .0025 - depth)))
      }
      p = p.map((axis, i) => axis + n[i] * .003)
      return { p, n, weight }
    }
    function trace(numSegments, evaluate) {
      let prev = evaluate(0)
      let previousIndex = null
      for (let i = 1; i <= numSegments; i++) {
        const vertex = evaluate(i / numSegments)
        if (prev && vertex) {
          if (previousIndex === null) {
            previousIndex = positions.length / 3
            positions.push(...prev.p)
            normals.push(...prev.n)
            weights.push(prev.weight)
          }
          const vertexIndex = positions.length / 3
          positions.push(...vertex.p)
          normals.push(...vertex.n)
          weights.push(vertex.weight)
          indices.push(previousIndex, vertexIndex)
          previousIndex = vertexIndex
        } else {
          previousIndex = null
        }
        prev = vertex
      }
    }
    for (let ring = 0; ring < part.rings; ring++) {
      const t = (ring + .5) / part.rings
      const y = minimum + (maximum - minimum) * (.5 - .5 * Math.cos(t * Math.PI))
      trace(128, t => point(t * Math.PI * 2, y))
    }
    for (let rib = 0; rib < part.ribs; rib++) {
      const angle = Math.PI * 2 * rib / part.ribs
      trace(part.rings * 4, t => {
        const y = minimum + (maximum - minimum) * t
        return point(angle + .045 * Math.sin(Math.PI * 2 * t), y)
      })
    }
  }
  return { positions, normals, indices, weights }
}

const pitch = .17
const extent = 4.06
const aimY = -.23
const camera = { pitch, extent, aimY }

function shoulderShape(x, y, z) {
  const crown = -.161 * Math.exp(-(x * x) / .050) + .14 * Math.exp(-((Math.abs(x) - .39) ** 2) / .086)
  const sternum = -.18 * Math.exp(-(x * x) / .026 - ((y - .62) ** 2) / .87)
  const hock = Math.max(0, -1.95 - y) * .22 * Math.exp(-((Math.abs(x) - 1.419) ** 2) / .0049)
  const legLength = .17 * Math.max(0, -1.16 - y) * Math.max(0, Math.min(1, (Math.abs(x) - .69) / .40))
  return y + Math.max(0, y - 1.1) * crown + Math.max(0, z) * sternum + hock - legLength
}

function reshape({ positions, normals }) {
  for (let i = 0; i < positions.length; i += 3) {
    const [x, y, z] = positions.slice(i, i + 3)
    const f = shoulderShape(x, y, z)
    const fx = (shoulderShape(x + .001, y, z) - f) * 1000
    const fy = (shoulderShape(x, y + .001, z) - f) * 1000
    const fz = (shoulderShape(x, y, z + .001) - f) * 1000
    positions[i + 1] = f
    const ny = normals[i + 1] / fy
    const n = [normals[i] - ny * fx, ny, normals[i + 2] - ny * fz]
    const length = Math.hypot(...n)
    for (let j = 0; j < 3; j++) normals[i + j] = n[j] / length
  }
}

function surfaceAnchor(x, y) {
  let z = 1.2
  while (field(x, y, z) > 0 && z > -.4) z -= .008
  return [x, shoulderShape(x, y, z), z + .008]
}

const anchors = [
  surfaceAnchor(-.55, .515), surfaceAnchor(.55, .515),
  surfaceAnchor(-1.145, -1.10), surfaceAnchor(1.145, -1.10),
]

function glb(surface, wires) {
  const buffers = []
  const views = []
  const accessors = []
  let offset = 0
  function add(values, type, target, limits = false) {
    const typed = target === 34963 ? new Uint32Array(values) : new Float32Array(values)
    const bytes = Buffer.from(typed.buffer)
    const attributes = { bufferView: views.length, componentType: target === 34963 ? 5125 : 5126, count: values.length / (type === 'SCALAR' ? 1 : 3), type }
    if (limits) {
      attributes.min = [Infinity, Infinity, Infinity]
      attributes.max = [-Infinity, -Infinity, -Infinity]
      for (let i = 0; i < values.length; i++) {
        const j = i % 3
        attributes.min[j] = Math.min(attributes.min[j], typed[i])
        attributes.max[j] = Math.max(attributes.max[j], typed[i])
      }
    }
    accessors.push(attributes)
    views.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target })
    buffers.push(bytes)
    offset += bytes.length
    return accessors.length - 1
  }
  const meshes = [{
    name: 'Prepared turkey skin',
    primitives: [{ attributes: { POSITION: add(surface.positions, 'VEC3', 34962, true), NORMAL: add(surface.normals, 'VEC3', 34962) }, indices: add(surface.indices, 'SCALAR', 34963), material: 0 }],
  }, {
    name: 'Flowing breast and limb contours',
    primitives: [{
      attributes: {
        POSITION: add(wires.positions, 'VEC3', 34962, true),
        NORMAL: add(wires.normals, 'VEC3', 34962),
        _INTENSITY: add(wires.weights, 'SCALAR', 34962),
      },
      indices: add(wires.indices, 'SCALAR', 34963), mode: 1, material: 1,
    }],
  }]
  const doc = {
    asset: { version: '2.0', generator: 'Pitblu Christmas procedural turkey modeller' },
    scene: 0,
    scenes: [{ nodes: [0, 1] }],
    nodes: [{ mesh: 0 }, { mesh: 1 }],
    meshes,
    materials: [
      { name: 'Emerald skin', pbrMetallicRoughness: { baseColorFactor: [.013, .19, .087, 1], metallicFactor: 0, roughnessFactor: .60 } },
      { name: 'Mint contours', emissiveFactor: [.10, .88, .49] },
    ],
    buffers: [{ byteLength: offset }],
    bufferViews: views,
    accessors,
  }
  const json = JSON.stringify(doc)
  const paddedJson = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4))
  const header = Buffer.alloc(12)
  header.write('glTF')
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(28 + offset + paddedJson.length, 8)
  const jsonHeader = Buffer.alloc(8)
  jsonHeader.writeUInt32LE(paddedJson.length)
  jsonHeader.write('JSON', 4)
  const binaryHeader = Buffer.alloc(8)
  binaryHeader.writeUInt32LE(offset)
  binaryHeader.write('BIN\0', 4)
  return Buffer.concat([header, jsonHeader, paddedJson, binaryHeader, ...buffers])
}

const model = skin()
const wires = cage()
reshape(model)
reshape(wires)
const out = fileURLToPath(new URL('../public/assets/', import.meta.url))
const source = fileURLToPath(new URL('../src/turkey/', import.meta.url))
mkdirSync(out, { recursive: true })
mkdirSync(source, { recursive: true })
writeFileSync(`${out}turkey.glb`, glb(model, wires))
const png = writePreview(model, wires, camera)
writeFileSync(`${out}turkey-fallback.png`, png)
writeFileSync(`${source}turkeyData.ts`, `// Generated by scripts/generate-turkey.mjs.\nexport const turkeyCamera = ${JSON.stringify(camera)}\nexport const turkeyAnchors = ${JSON.stringify(anchors)}\n`)
console.log(`Turkey GLB: ${model.positions.length / 3} skin vertices, ${wires.indices.length / 2} contour segments. Fallback: ${png.length} bytes.`)
