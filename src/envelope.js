import * as T from 'three'
import { scene } from './settings.js'
import grainURL from './art/paper.webp'

const width = 4
const halfHeight = 1.18
const pi = Math.PI
const gold = '#bc8a39'

// Hot strips in an equirectangular studio surround give the raised wax a moving reflection.
function studio() {
  const w = 256,
    h = 128
  const pixels = new Float32Array(w * h * 4)
  const lights = [
    [0.63, 0.7, 0.065, 0.13, 5],
    [0.85, 0.57, 0.03, 0.24, 3],
    [0.51, 0.42, 0.04, 0.16, 2],
    [0.15, 0.78, 0.17, 0.08, 4],
    [0.72, 0.24, 0.13, 0.025, 1.8],
    [0.3, 0.5, 0.02, 0.28, 2],
  ]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 0.13 + (0.15 * y) / h
      for (const [a, b, s, t, power] of lights) {
        v += power * Math.exp(-(((x / w - a) / s) ** 2 + ((y / h - b) / t) ** 2))
      }
      pixels.set([v, v * 0.95, v * 0.89, 1], (y * w + x) * 4)
    }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.FloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.needsUpdate = true
  return map
}

function sparkle(ctx, x, y, r) {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 ? r * 0.22 : r
    ctx.lineTo(x + Math.cos((i * pi) / 4) * radius * 0.76, y + Math.sin((i * pi) / 4) * radius)
  }
  ctx.fill()
}

// Gold foil stems following the folds of the bottom pocket.
function stem(ctx, x, y, angle, length, count) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(length * 0.45, length * 0.09, length, -length * 0.14)
  ctx.stroke()
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1)
    ctx.save()
    ctx.translate(length * (0.9 * t + 0.1 * t * t), length * (0.18 * t - 0.32 * t * t))
    ctx.rotate(0.13 - 0.52 * t + (i % 2 ? 0.54 : -0.56))
    const size = length * (0.23 - 0.09 * t)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(size * 0.27, -size * 0.24, size * 0.66, -size * 0.07, size, 0)
    ctx.bezierCurveTo(size * 0.56, size * 0.05, size * 0.37, size * 0.22, 0, 0)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}

function emboss(ctx, part) {
  const w = 1600,
    h = 944
  ctx.fillStyle = ctx.strokeStyle = gold
  ctx.lineJoin = 'round'
  ctx.lineWidth = 3
  if (part === 'flap') {
    ctx.beginPath()
    ctx.moveTo(35, 0)
    ctx.lineTo(800, 510)
    ctx.lineTo(1565, 0)
    ctx.stroke()
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(52, 0)
    ctx.lineTo(800, 498)
    ctx.lineTo(1548, 0)
    ctx.stroke()
    for (const [x, y, r] of [
      [800, 171, 38],
      [748, 187, 13],
      [852, 187, 13],
      [773, 142, 8],
      [827, 142, 8],
      [800, 228, 7],
    ])
      sparkle(ctx, x, y, r)
  } else if (part === 'bottom') {
    for (let i = 0; i < 2; i++) {
      ctx.save()
      if (i) {
        ctx.translate(w, 0)
        ctx.scale(-1, 1)
      }
      stem(ctx, 71, 884, -0.2, 318, 11)
      stem(ctx, 96, 879, -0.5, 224, 8)
      stem(ctx, 145, 875, 0.04, 179, 6)
      sparkle(ctx, 391, 760, 13)
      sparkle(ctx, 331, 716, 8)
      sparkle(ctx, 429, 813, 8)
      ctx.restore()
    }
    ctx.fillRect(44, h - 30, w - 88, 3)
  } else if (part === 'letter') {
    ctx.lineWidth = 3
    ctx.strokeRect(38, 38, w - 76, h - 76)
    ctx.lineWidth = 1.4
    ctx.strokeRect(49, 49, w - 98, h - 98)
    for (const y of [170, 774]) {
      sparkle(ctx, 800, y, 25)
      ctx.fillRect(660, y - 1, 104, 2)
      ctx.fillRect(836, y - 1, 104, 2)
    }
  } else {
    ctx.fillRect(24, 40, 3, h - 80)
    ctx.fillRect(w - 27, 40, 3, h - 80)
  }
}

function paper(grain, part, tint) {
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 944
  const ctx = canvas.getContext('2d')
  ctx.drawImage(grain, 0, 0, 1600, 944)
  const gradient = ctx.createLinearGradient(0, 0, 300, 944)
  gradient.addColorStop(0, 'rgba(255,235,183,.12)')
  gradient.addColorStop(1, 'rgba(137,75,25,.085)')
  if (part === 'sides') {
    const shade = ctx.createRadialGradient(800, 520, 0, 800, 520, 820)
    shade.addColorStop(0, '#7b411d52')
    shade.addColorStop(0.85, '#ad7f4100')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, 1600, 944)
  }
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 1600, 944)
  emboss(ctx, part)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshStandardMaterial({
    color: tint,
    map,
    roughness: 0.88,
    bumpMap: map,
    bumpScale: 0.0018,
  })
}

function panel(points, material, thickness = 0.016) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.009,
    bevelThickness: 0.006,
  })
  const { position, uv } = geometry.attributes
  const bounds = new T.Box3().setFromBufferAttribute(position)
  const size = bounds.getSize(new T.Vector3())
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i)
    uv.setXY(i, (x - bounds.min.x) / size.x, (y - bounds.min.y) / size.y)
    position.setZ(i, position.getZ(i) + 0.004 * Math.sin(3 * x + 2 * y) + 0.002 * Math.cos(4 * y - x))
  }
  const mesh = new T.Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

function heartShape(radius, t) {
  const x = Math.sin(t) ** 3
  const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) / 16
  return [x * radius, y * radius]
}

// Each ring is a contour of the stamp, from the recessed centre to the rolled lip.
function wax() {
  const rings = [
    [0.001, 0.101],
    [0.14, 0.103],
    [0.32, 0.1],
    [0.48, 0.094],
    [0.51, 0.1],
    [0.55, 0.123],
    [0.58, 0.123],
    [0.61, 0.095],
    [0.63, 0.081],
    [0.66, 0.08],
    [0.68, 0.112],
    [0.7, 0.117],
    [0.72, 0.094],
    [0.75, 0.077],
    [0.77, 0.079],
    [0.82, 0.133],
    [0.87, 0.153],
    [0.93, 0.146],
    [0.98, 0.119],
    [1, 0.082],
    [1.005, 0.046],
    [0.98, 0.015],
    [0.92, 0],
    [0.001, 0],
  ]
  const vertices = [],
    indices = []
  const n = 160
  for (const [j, [radius, depth]] of rings.entries()) {
    for (let i = 0; i < n; i++) {
      const t = (2 * pi * i) / n
      const distortion =
        0.029 * Math.sin(7 * t) + 0.024 * Math.sin(11 * t + 2) + 0.014 * Math.cos(19 * t)
      const wavy = Math.max(0, (radius - 0.72) / 0.28)
      const [x, y] = heartShape(0.388 * radius * (1 + distortion * wavy), t)
      const z =
        depth +
        0.012 * wavy * Math.sin(9 * t) +
        0.003 * Math.sin(48 * x + 21 * y) * Math.sin(30 * y - 18 * x)
      vertices.push(x, y, z)
      if (j === 0) continue
      const a = (j - 1) * n + i,
        b = (j - 1) * n + ((i + 1) % n)
      indices.push(a, b, a + n, b, b + n, a + n)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material = new T.MeshStandardMaterial({
    color: 0xe9a33c,
    metalness: 0.9,
    roughness: 0.32,
    envMap: studio(),
    envMapIntensity: 1.1,
    emissive: 0xffae32,
    emissiveIntensity: 0,
    side: T.DoubleSide,
  })
  const seal = new T.Mesh(geometry, material)
  seal.castShadow = true
  seal.receiveShadow = true
  return seal
}

export async function makeEnvelope() {
  const grain = new Image()
  grain.src = grainURL
  await grain.decode()
  const body = new T.Group()
  const h = halfHeight,
    w = width / 2
  const rectangle = [
    [-w, h],
    [w, h],
    [w, -h],
    [-w, -h],
  ]
  const back = panel(rectangle, paper(grain, 'back', 0xd1a96a))
  back.position.z = -0.079
  const sideMaterial = paper(grain, 'sides', 0xf3ddbc)
  const sides = [-1, 1].map((sign) => {
    const mesh = panel(
      [
        [sign * w, h],
        [sign * w, -h],
        [-sign * 0.26, -0.1],
      ],
      sideMaterial,
    )
    mesh.position.z = 0.051
    if (sign > 0) mesh.position.z += 0.028
    // Use full envelope coordinates for the outer gold rules.
    const { position, uv } = mesh.geometry.attributes
    for (let i = 0; i < position.count; i++) uv.setX(i, position.getX(i) / width + 0.5)
    return mesh
  })
  const bottom = panel(
    [
      [-w, -h],
      [w, -h],
      [0.12, 0.154],
      [-0.12, 0.154],
    ],
    paper(grain, 'bottom', 0xffefcf),
  )
  bottom.position.z = 0.11
  const hinge = new T.Group()
  hinge.position.set(0, h, 0.15)
  const flap = panel(
    [
      [-w, 0],
      [w, 0],
      [0.045, -1.34],
      [0, -1.35],
      [-0.045, -1.34],
    ],
    paper(grain, 'flap', 0xfff2d5),
  )
  // Artwork on the top fold uses the full height of the flat envelope.
  const { uv, position } = flap.geometry.attributes
  for (let i = 0; i < position.count; i++) uv.setY(i, 1 + position.getY(i) / (2 * h))
  hinge.add(flap)
  const seal = wax()
  seal.position.set(0, -0.076, 0.186)
  const letter = panel(rectangle, paper(grain, 'letter', 0xfff5df), 0.023)
  letter.scale.set(0.93, (0.93 * width) / (scene.cardAspect * 2 * h), 1)
  letter.position.z = -0.018
  body.add(back, ...sides, bottom, hinge, seal, letter)
  return { body, seal, hinge, letter }
}
