/**
 * Gera as imagens do jogo padrão em 3D. Não faz parte do site publicado.
 * Com `npm run dev`, abra /bingo/arte/?tipo=jogo ou /bingo/arte/?tipo=cartela.
 */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Font } from 'three/examples/jsm/loaders/FontLoader.js'
import { TTFLoader } from 'three/examples/jsm/loaders/TTFLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import titan from './TitanOne.ttf?url'
import lobster from './Lobster.ttf?url'

const card = new URLSearchParams(location.search).get('tipo') === 'cartela'
const [W, H] = card ? [2400, 740] : [2000, 1560]
let s = 7
const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z)

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
renderer.setSize(W, H)
renderer.toneMapping = THREE.NeutralToneMapping
renderer.toneMappingExposure = 0.95
renderer.shadowMap.enabled = true
renderer.domElement.style.cssText = 'width:100vw;height:auto'
document.body.append(renderer.domElement)
const scene = new THREE.Scene()
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture
scene.environmentIntensity = 0.55
const key = new THREE.DirectionalLight('#fff1d8', 2)
key.position.set(-4, 8, 11)
key.castShadow = true
key.shadow.mapSize.set(4096, 4096)
key.shadow.radius = 5
key.shadow.bias = -0.0006
key.shadow.normalBias = 0.02
Object.assign(key.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, far: 40 })
const warm = new THREE.PointLight('#ffb060', 18)
warm.position.set(5, -3, 5)
scene.add(key, warm)

const std = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o)
const gold = std({ color: '#ffc34d', metalness: 1, roughness: 0.22, envMapIntensity: 2 })
const red = std({ color: '#c80f22', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 })
const ivory = std({ color: '#fff3d6', roughness: 0.3, clearcoat: 0.8 })
const snowMat = std({ color: '#f4f9ff', roughness: 0.85, emissive: '#b9d6ff', emissiveIntensity: 0.22 })
const dark = std({ color: '#2a1205', roughness: 0.6 })

const add = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], p = V(0, 0), parent: THREE.Object3D = scene) => {
  const o = new THREE.Mesh(g, m)
  o.position.copy(p); o.castShadow = o.receiveShadow = true
  parent.add(o)
  return o
}
const instances = (g: THREE.BufferGeometry, m: THREE.Material, list: THREE.Matrix4[], colors?: THREE.Color[]) => {
  const o = new THREE.InstancedMesh(g, m, list.length)
  list.forEach((x, i) => { o.setMatrixAt(i, x); if (colors) o.setColorAt(i, colors[i]) })
  o.castShadow = o.receiveShadow = true
  scene.add(o)
}

function word(text: string, font: Font, size: number, at: THREE.Vector3, face: THREE.Material, side: THREE.Material, o: { snow?: boolean; bend?: number; depth?: number; bevel?: number } = {}) {
  const { bend = 0, depth = size * 0.28, bevel = size * 0.045 } = o
  const g = new TextGeometry(text, { font, size, depth, curveSegments: 14, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6 })
  g.computeBoundingBox()
  const cx = (g.boundingBox!.min.x + g.boundingBox!.max.x) / 2
  const warp = (x: number) => bend * (x - cx) ** 2
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) - cx, p.getY(i) + warp(p.getX(i)), p.getZ(i))
  g.computeVertexNormals()
  add(g, [face, side], at)
  if (!o.snow) return
  // Neve acumulada em tudo que aponta para cima no contorno das letras.
  const list: THREE.Matrix4[] = []
  for (const shape of font.generateShapes(text, size)) {
    const pts = shape.getSpacedPoints(170), area = THREE.ShapeUtils.area(pts)
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], len = a.distanceTo(b)
      if (len < 1e-5) return
      const up = ((area > 0 ? -1 : 1) * (b.x - a.x)) / len
      if (up < 0.72) return
      for (let k = 0; k < 7; k++) {
        const r = size * (0.045 + rnd() * 0.04)
        list.push(new THREE.Matrix4().compose(
          V(a.x - cx + (rnd() - 0.5) * 0.04, a.y + warp(a.x) + bevel * 0.8 + (rnd() - 0.25) * r * 0.5, rnd() * (depth + bevel * 1.2)).add(at),
          new THREE.Quaternion(), V(r * 1.25, r, r)))
      }
    })
  }
  instances(new THREE.SphereGeometry(1, 14, 10), snowMat, list)
}

function bauble(letter: string, color: string, r: number, at: THREE.Vector3, tilt: number) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024
  const g = c.getContext('2d')!
  g.fillStyle = color; g.fillRect(0, 0, 2048, 1024)
  g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(512, 512, 262, 0, 7); g.fill()
  g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(512, 512, 244, 0, 7); g.fill()
  g.fillStyle = '#1f130c'; g.font = '410px Titan'; g.textAlign = 'center'; g.fillText(letter, 512, 654)
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16
  const o = new THREE.Group()
  o.position.copy(at); o.rotation.z = tilt
  add(new THREE.SphereGeometry(r, 96, 64), std({ map, roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.12, envMapIntensity: 0.7 }), V(0, 0), o)
  add(new THREE.CylinderGeometry(r * 0.2, r * 0.23, r * 0.22, 32), gold, V(0, r * 1.05), o)
  add(new THREE.TorusGeometry(r * 0.11, r * 0.03, 12, 32), gold, V(0, r * 1.24), o)
  scene.add(o)
}

const needles: THREE.Matrix4[] = [], needleColors: THREE.Color[] = [], frost: THREE.Matrix4[] = []
function pine(from: THREE.Vector3, angle: number, length: number, needle = 0.5) {
  const dir = V(Math.cos(angle), Math.sin(angle), 0.1), up = V(0, 1, 0)
  const stem = add(new THREE.CylinderGeometry(0.02, 0.045, length, 8), dark, from.clone().addScaledVector(dir, length / 2))
  stem.quaternion.setFromUnitVectors(up, dir)
  for (let i = 0; i < length * 210; i++) {
    const t = rnd(), a = rnd() * 7, side = V(-dir.y, dir.x, 0).multiplyScalar(Math.cos(a)).add(V(0, 0, Math.sin(a)))
    const d = dir.clone().multiplyScalar(0.75 + t * 0.5).add(side).normalize()
    const l = needle * (0.65 + rnd() * 0.5) * (1 - t * 0.45)
    const p = from.clone().addScaledVector(dir, length * t).addScaledVector(d, l / 2)
    const m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(up, d), V(1, l, 1))
    if (rnd() < 0.1 && d.y > -0.1) frost.push(m)
    else { needles.push(m); needleColors.push(new THREE.Color().setHSL(0.36 + rnd() * 0.05, 0.75, 0.07 + rnd() * 0.12)) }
  }
}
function finishPine() {
  const g = new THREE.ConeGeometry(0.02, 1, 5)
  instances(g, std({ roughness: 0.6 }), needles, needleColors)
  instances(g, snowMat, frost)
}

function holly(at: THREE.Vector3, k: number, rot = 0) {
  const leaf = new THREE.Shape()
  leaf.moveTo(0, 0)
  const tips = [[0.28, 0.2], [0.36, 0.55], [0.3, 0.92], [0, 1.35], [-0.3, 0.92], [-0.36, 0.55], [-0.28, 0.2], [0, 0]]
  let last = [0, 0]
  for (const [x, y] of tips) { leaf.quadraticCurveTo((x + last[0]) / 2 * 0.45, (y + last[1]) / 2, x, y); last = [x, y] }
  const g = new THREE.ExtrudeGeometry(leaf, { depth: 0.02, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 10 })
  const m = std({ color: '#0f7a38', roughness: 0.3, clearcoat: 0.9 })
  for (const [i, a] of [-1.15, 0.1, 1.2].entries()) {
    const o = add(g, m, at.clone().add(V(0, 0, i * 0.03)))
    o.scale.setScalar(k); o.rotation.set(0.25, 0, a + rot)
  }
  for (const [x, y] of [[-0.13, 0], [0.14, 0.03], [0, 0.2]]) add(new THREE.SphereGeometry(0.17 * k, 32, 24), red, at.clone().add(V(x * k * 1.2, y * k * 1.2, 0.2 * k)))
}

function bell(at: THREE.Vector3, r: number, tilt: number) {
  const o = new THREE.Group(); o.position.copy(at); o.rotation.set(0.12, 0, tilt)
  add(new THREE.SphereGeometry(r, 64, 48), gold, V(0, 0), o)
  add(new THREE.TorusGeometry(r * 1.01, r * 0.07, 16, 64), gold, V(0, 0), o).rotation.x = Math.PI / 2
  add(new THREE.TorusGeometry(r * 0.2, r * 0.05, 12, 32), gold, V(0, r * 1.12), o)
  // Fenda e furos do guizo, colados na superfície.
  for (const a of [-0.55, 0, 0.55]) {
    const y = -0.42, z = Math.sqrt(1 - y * y)
    const h = add(new THREE.SphereGeometry(r * (a ? 0.1 : 0.12), 24, 16), dark, V(Math.sin(a) * z * r, y * r, Math.cos(a) * z * r * 0.985), o)
    h.scale.z = 0.35
  }
  const slit = new THREE.TorusGeometry(r * 0.905, r * 0.04, 10, 48, 1.1)
  slit.rotateZ(-0.55 - Math.PI / 2); slit.rotateX(-Math.PI / 2)
  add(slit, dark, V(0, -0.42 * r), o)
  scene.add(o)
}
function bow(at: THREE.Vector3, k: number) {
  const o = new THREE.Group(); o.position.copy(at); o.scale.setScalar(k)
  for (const d of [-1, 1]) {
    const loop = new THREE.CatmullRomCurve3([V(0, 0, 0), V(d * 0.5, 0.42, 0.12), V(d * 1.05, 0.42, 0.1), V(d * 1.12, 0, 0), V(d * 0.6, -0.12, 0.1)], true)
    add(new THREE.TubeGeometry(loop, 60, 0.19, 18, true), red, V(0, 0), o).scale.z = 1.5
    const tail = new THREE.CatmullRomCurve3([V(0, 0, -0.1), V(d * 0.35, -0.55, -0.05), V(d * 0.75, -1.05, -0.1)])
    add(new THREE.TubeGeometry(tail, 30, 0.17, 14), red, V(0, 0), o)
  }
  add(new THREE.SphereGeometry(0.3, 32, 24), red, V(0, 0, 0.2), o)
  scene.add(o)
}
function cane(at: THREE.Vector3, k: number, flip: number, tilt: number) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64
  const g = c.getContext('2d')!; g.fillStyle = '#fffaf2'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#d0142a'
  for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 32, 0); g.lineTo(i * 64 + 96, 64); g.lineTo(i * 64 + 64, 64); g.fill() }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1.6, 1); map.anisotropy = 16
  const path = new THREE.CatmullRomCurve3([V(0, -2), V(0, -1), V(0, 0), V(0, 0.55), V(0.14, 0.95), V(0.5, 1.12), V(0.86, 0.95), V(1, 0.6)])
  const m = std({ map, roughness: 0.2, clearcoat: 1 }), o = new THREE.Group()
  add(new THREE.TubeGeometry(path, 120, 0.17, 24), m, V(0, 0), o)
  for (const p of [V(0, -2), V(1, 0.6)]) add(new THREE.SphereGeometry(0.17, 24, 16), ivory, p, o)
  o.position.copy(at); o.scale.set(k * flip, k, k); o.rotation.z = tilt
  scene.add(o)
}
function ribbon(at: THREE.Vector3, w: number, h: number, bend: number) {
  const strip = (x0: number, x1: number, y: number, z: number, notch: number, m: THREE.Material, pad = 0) => {
    const g = new THREE.BoxGeometry(1, h - pad * 2, 0.07, 60, 1, 1), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) + 0.5, x = x0 + (x1 - x0) * t
      const cut = notch && ((notch < 0 && t < 0.5) || (notch > 0 && t > 0.5)) ? 1 : 0
      p.setXYZ(i, x, p.getY(i) + y + bend * x * x, p.getZ(i) + z + (cut ? Math.sin(t * 6) * 0.06 : 0))
    }
    g.computeVertexNormals()
    return add(g, m, at)
  }
  const satin = std({ color: card ? '#0b6a3a' : '#b30d20', roughness: 0.42 })
  const deep = std({ color: card ? '#043a1e' : '#7d0716', roughness: 0.5 })
  for (const d of [-1, 1]) {
    strip(d * (w / 2 - 0.45), d * (w / 2 + 0.65), -h * 0.3, -0.28, 0, satin)
    strip(d * (w / 2 - 0.45), d * (w / 2 - 0.02), -h * 0.15, -0.14, 0, deep)
  }
  strip(-w / 2, w / 2, 0, 0, 0, satin)
  for (const y of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const x = -w / 2 + (w * i) / 39; return V(x, y * h * 0.4 + bend * x * x, 0.05) }))
    add(new THREE.TubeGeometry(c, 90, 0.028, 8), gold, at)
  }
}
function star(at: THREE.Vector3, k: number, rot = 0) {
  const sh = new THREE.Shape()
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.45 : 1; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) }
  const o = add(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.2, bevelSegments: 5 }), gold, at)
  o.scale.setScalar(k); o.rotation.z = rot
}

const loader = new TTFLoader()
const [titanF, lobsterF] = await Promise.all([titan, lobster].map(async u => new Font(await loader.loadAsync(u) as never)))
document.fonts.add(await new FontFace('Titan', `url(${titan})`).load())
const COLORS = ['#1f5fe0', '#c8142a', '#7a35c9', '#0d7f45', '#e0700c']

let width: number
if (card) {
  width = 13.4
  for (const d of [-1, 1]) for (const i of [0, 1, 2, 3, 4, 5]) pine(V(d * (3.4 + i * 0.55), -0.15 - i * 0.02, -1.2), d > 0 ? -0.75 + i * 0.3 : Math.PI + 0.75 - i * 0.3, 2.0, 0.45)
  for (let i = 0; i < 9; i++) pine(V(-4 + i, 0, -1.3), Math.PI / 2 + (4 - i) * 0.16, 1.2, 0.42)
  finishPine()
  word('Jingle', titanF, 1.5, V(-3.15, -0.02, -0.2), ivory, gold, { snow: true })
  'BINGO'.split('').forEach((l, i) => bauble(l, COLORS[i], 0.6, V(0.75 + i * 1.23, 0.5 + (i % 2 ? -0.07 : 0.07), 0.2), (i - 2) * -0.04))
  ribbon(V(0, -1.02, 0.55), 5.6, 0.86, -0.012)
  word('dos Milfont', lobsterF, 0.62, V(0, -1.24, 0.68), ivory, gold, { bend: -0.012, depth: 0.1, bevel: 0.022 })
  holly(V(-3.5, -1.0, 0.7), 0.5, 0.5); holly(V(3.5, -1.0, 0.7), 0.5, -0.5)
  bell(V(-4.75, -0.95, 0.5), 0.42, 0.3); bell(V(4.75, -0.95, 0.5), 0.42, -0.3)
} else {
  width = 11.6
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; pine(V(Math.cos(a) * 2.7, Math.sin(a) * 1.9 + 0.1, -1.6), a + (rnd() - 0.5) * 0.4, 1.7 + rnd() * 0.5, 0.55) }
  finishPine()
  cane(V(-4.25, 1.15, -0.7), 0.95, -1, 0.3); cane(V(4.25, 1.15, -0.7), 0.95, 1, -0.3)
  word('Jingle', titanF, 1.95, V(0, 0.95, -0.1), red, gold, { snow: true, bend: -0.028 })
  'BINGO'.split('').forEach((l, i) => bauble(l, COLORS[i], 0.84, V((i - 2) * 1.68, -0.38 - Math.abs(i - 2) * 0.1, 0.4), (i - 2) * -0.06))
  ribbon(V(0, -2.1, 0.9), 6.6, 1.2, -0.018)
  word('dos Milfont', lobsterF, 0.92, V(0, -2.42, 1.05), ivory, gold, { bend: -0.018, depth: 0.14, bevel: 0.03 })
  bell(V(-0.52, 3.1, 0.1), 0.48, -0.35); bell(V(0.52, 3.1, 0.1), 0.48, 0.35)
  bow(V(0, 3.62, 0.45), 0.62)
  holly(V(-3.75, -1.75, 1), 0.72, 0.6); holly(V(3.75, -1.75, 1), 0.72, -0.6)
  star(V(-3.35, 2.75, 0), 0.3, 0.3); star(V(3.35, 2.75, 0), 0.3, -0.3)
}
const camera = new THREE.PerspectiveCamera(16, W / H, 1, 100)
const dist = width / 2 / (Math.tan(THREE.MathUtils.degToRad(8)) * camera.aspect)
const cy = card ? 0.06 : 0.5
camera.position.set(0, cy + 0.6, dist); camera.lookAt(0, cy, 0)
renderer.render(scene, camera)

/** Imagem final: recorta as sobras transparentes e reduz com suavização. */
Object.assign(window, { exportar(w: number) {
  const full = document.createElement('canvas'); full.width = W; full.height = H
  const f = full.getContext('2d')!; f.drawImage(renderer.domElement, 0, 0)
  const px = f.getImageData(0, 0, W, H).data
  let x0 = W, x1 = 0, y0 = H, y1 = 0
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 8) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  const c = document.createElement('canvas'); c.width = w; c.height = Math.round((w * (y1 - y0 + 1)) / (x1 - x0 + 1))
  const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'
  g.drawImage(full, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, c.width, c.height)
  return c.toDataURL('image/webp', 0.92)
} })
