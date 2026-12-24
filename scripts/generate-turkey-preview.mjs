import { deflateSync } from 'node:zlib'

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function rgb(normal, view, position, wire) {
  const facing = Math.max(0, dot(normal, view))
  const edge = (1 - facing) ** 2
  const key = Math.max(0, dot(normal, [-.39, .59, .70]))
  const [x, y, z] = position
  const shoulder = Math.exp(-((Math.abs(x) - .64) ** 2) / .28 - ((y - 1.03) ** 2) / .35) * Math.max(0, z + .22)
  const joint = Math.exp(-((Math.abs(x) - 1.4) ** 2) / .086 - ((y + 1.93) ** 2) / .28)
  const crease = Math.exp(-(x * x) / .020 - ((y - .45) ** 2) / 1.80) * Math.max(0, z)
  const sculptedLight = shoulder + .50 * joint - .50 * crease
  return wire ? [
    .08 + .16 * key + .30 * edge + sculptedLight * .10,
    .62 + .22 * key + .33 * edge + sculptedLight * .19,
    .40 + .19 * key + .31 * edge + sculptedLight * .15,
  ] : [
    .012 + .021 * key + .015 * edge + sculptedLight * .02,
    .077 + .15 * key + .16 * edge + sculptedLight * .18,
    .034 + .085 * key + .093 * edge + sculptedLight * .10,
  ]
}

function preview(surface, wires, camera, size) {
  const target = new Float32Array(size * size * 4)
  const depth = new Float32Array(size * size).fill(-Infinity)
  const { pitch, extent, aimY } = camera
  const scale = size / extent
  const view = [0, -Math.sin(pitch), Math.cos(pitch)]
  const up = [0, Math.cos(pitch), Math.sin(pitch)]
  const transform = (positions, normals, wire) => {
    const coords = []
    for (let i = 0; i < positions.length; i += 3) {
      const p = [positions[i], positions[i + 1] - aimY, positions[i + 2]]
      const n = normals.slice(i, i + 3)
      coords.push([(p[0] + extent / 2) * scale, size / 2 - dot(p, up) * scale, dot(p, view), ...rgb(n, view, positions.slice(i, i + 3), wire)])
    }
    return coords
  }
  const vertices = transform(surface.positions, surface.normals, false)
  for (let i = 0; i < surface.indices.length; i += 3) {
    const [a, b, c] = surface.indices.slice(i, i + 3).map(index => vertices[index])
    const denom = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if (Math.abs(denom) < .00001) continue
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(size - 1, Math.ceil(Math.max(a[1], b[1], c[1]))); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min(size - 1, Math.ceil(Math.max(a[0], b[0], c[0]))); x++) {
        const wx = x + .5 - c[0]
        const wy = y + .5 - c[1]
        const u = ((b[1] - c[1]) * wx + (c[0] - b[0]) * wy) / denom
        const v = ((c[1] - a[1]) * wx + (a[0] - c[0]) * wy) / denom
        const w = 1 - u - v
        if (Math.min(u, v, w) < -1e-6) continue
        const offset = y * size + x
        const z = a[2] * u + b[2] * v + c[2] * w
        if (z <= depth[offset]) continue
        depth[offset] = z
        for (let channel = 0; channel < 3; channel++) {
          target[4 * offset + channel] = a[3 + channel] * u + b[3 + channel] * v + c[3 + channel] * w
        }
        target[4 * offset + 3] = .98
      }
    }
  }
  const lines = transform(wires.positions, wires.normals, true)
  // Subpixel line coverage is accumulated across touching segments without bright knots.
  const exposure = new Float32Array(size * size)
  const wireRGB = new Float32Array(size * size * 3)
  for (let i = 0; i < wires.indices.length; i += 2) {
    const a = lines[wires.indices[i]]
    const b = lines[wires.indices[i + 1]]
    const weightA = wires.weights[wires.indices[i]]
    const weightB = wires.weights[wires.indices[i + 1]]
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const denominator = dx * dx + dy * dy || 1
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - 2)); y <= Math.min(size - 1, Math.ceil(Math.max(a[1], b[1]) + 2)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - 2)); x <= Math.min(size - 1, Math.ceil(Math.max(a[0], b[0]) + 2)); x++) {
        const t = Math.max(0, Math.min(1, ((x + .5 - a[0]) * dx + (y + .5 - a[1]) * dy) / denominator))
        const pixel = y * size + x
        const z = a[2] + (b[2] - a[2]) * t
        if (z < depth[pixel] - .004) continue
        const r = Math.hypot(x + .5 - a[0] - t * dx, y + .5 - a[1] - t * dy)
        if (r > 1.95) continue
        const weight = weightA + (weightB - weightA) * t
        const intensity = weight * (Math.exp(-1.38 * r * r) * .63 + Math.exp(-.21 * r * r) * .10)
        if (intensity <= exposure[pixel]) continue
        exposure[pixel] = intensity
        for (let channel = 0; channel < 3; channel++) wireRGB[3 * pixel + channel] = a[3 + channel] + (b[3 + channel] - a[3 + channel]) * t
      }
    }
  }
  for (let i = 0; i < exposure.length; i++) {
    const strength = exposure[i]
    if (!strength) continue
    const at = i * 4
    const alpha = target[at + 3]
    target[at + 3] = Math.max(alpha, strength)
    for (let c = 0; c < 3; c++) {
      target[at + c] = Math.min(1, target[at + c] + wireRGB[i * 3 + c] * strength / target[at + 3])
    }
  }
  return target
}

function chunk(type, bytes) {
  const table = Array.from({ length: 256 }, (_, n) => {
    let code = n
    for (let b = 0; b < 8; b++) code = code & 1 ? 0xedb88320 ^ (code >>> 1) : code >>> 1
    return code >>> 0
  })
  const data = Buffer.concat([Buffer.from(type), bytes])
  let crc = 0xffffffff
  for (const byte of data) crc = table[(crc ^ byte) & 255] ^ (crc >>> 8)
  const length = Buffer.alloc(4)
  const sum = Buffer.alloc(4)
  length.writeUInt32BE(bytes.length)
  sum.writeUInt32BE((crc ^ 0xffffffff) >>> 0)
  return Buffer.concat([length, data, sum])
}

export function writePreview(surface, wires, camera, size = 1200) {
  const pixels = preview(surface, wires, camera, size)
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = 6
  const scan = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    const offset = y * (size * 4 + 1)
    scan[offset] = 1
    for (let x = 0; x < size * 4; x++) {
      const pixel = Math.round(pixels[y * size * 4 + x] * 255)
      const previous = x >= 4 ? Math.round(pixels[y * size * 4 + x - 4] * 255) : 0
      scan[offset + x + 1] = (pixel - previous) & 255
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(scan, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
