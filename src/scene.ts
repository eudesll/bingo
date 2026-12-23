import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { colorOf, letterOf, range, TOTAL } from './bingo'

const R = 2          // raio do globo
const r = 0.29       // raio da bolinha
const HERO_R = 1.2      // bola apresentada ao público
const TRAY_R = 0.3      // bola na canaleta
const SLOTS = 6
const STEP = 1 / 120
const GRAVITY = 9

const easeOut = (t: number) => 1 - (1 - t) ** 3
const easeBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2

function ballTexture(n: number, h: number) {
  const c = document.createElement('canvas')
  c.width = h * 2; c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = colorOf(n)
  g.fillRect(0, 0, c.width, h)
  for (const u of [0.25, 0.75]) {
    const x = u * c.width, y = h / 2
    g.fillStyle = '#fffaf0'
    g.beginPath(); g.arc(x, y, h * 0.235, 0, 7); g.fill()
    g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = h * 0.007
    g.beginPath(); g.arc(x, y, h * 0.215, 0, 7); g.stroke()
    g.fillStyle = '#21160f'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
    g.font = `${h * 0.095}px "Titan One", sans-serif`
    g.fillText(letterOf(n), x, y - h * 0.085)
    g.font = `${h * 0.22}px "Titan One", sans-serif`
    g.fillText(String(n), x, y + h * 0.105)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

interface Ball { n: number; p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; mesh: THREE.Mesh; inside: boolean }

interface TrayBall { mesh: THREE.Mesh; mode: 'drop' | 'roll' | 'shift' | 'rest' | 'exit'; t: number; s: number; s0: number; s1: number; from: THREE.Vector3; fromScale: number }

/** Globo de bingo em 3D com física própria. É só visual: o sorteio acontece fora daqui. */
export class GlobeScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60)
  private cage = new THREE.Group()
  private balls: Ball[] = []
  private hero: THREE.Mesh<THREE.SphereGeometry, THREE.MeshPhysicalMaterial>
  private halo: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>
  private heroAnim?: { mode: 'in' | 'rest'; t: number; from: THREE.Vector3; fromScale: number }
  private heroNumber = 0
  private tray: TrayBall[] = []
  private trayGeo = new THREE.SphereGeometry(1, 48, 32)
  private rail = new THREE.CatmullRomCurve3([[-2.3, 0.55, 1.75], [-2.52, -0.5, 2], [-2.4, -1.45, 2.2], [-1.8, -2.02, 2.3], [-0.9, -2.2, 2.35], [0.4, -2.27, 2.35], [2.3, -2.36, 2.35]].map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal')
  private railLength = this.rail.getLength()
  private spin = 0.35
  private targetSpin = 0.35
  private mixing = false
  /** Segundos que faltam do giro dado pela manivela. */
  private stir = 0
  /** Região por onde a manivela passa: um alvo fixo e folgado, mesmo com ela girando. */
  private crankArea = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.CylinderGeometry(0.95, 0.95, 0.6, 24).rotateZ(Math.PI / 2).translate(R + 0.58, 0, 0))
  private ray = new THREE.Raycaster()
  private raf = 0
  private last = 0
  private acc = 0
  private slow = 0
  private ratio = Math.min(devicePixelRatio, 1.75)
  private observer: ResizeObserver
  private env: THREE.WebGLRenderTarget

  constructor(
    private canvas: HTMLCanvasElement,
    /** Área livre da tela onde o globo deve caber. O canvas é maior, para nada ser cortado. */
    private stage: HTMLElement,
    colors: { metal: string; glow: string; wood: string },
    drawn: number[],
    private onLand: () => void,
  ) {
    const { metal, glow, wood } = colors
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.env = pmrem.fromScene(new RoomEnvironment(), 0.03)
    pmrem.dispose()
    this.scene.environment = this.env.texture
    this.scene.environmentIntensity = 0.55

    const key = new THREE.DirectionalLight('#fff3dc', 2.2)
    key.position.set(5, 9, 4)
    const rim = new THREE.PointLight(glow, 60)
    rim.position.set(-4, 2, -3)
    const low = new THREE.PointLight(metal, 30)
    low.position.set(3, -3, 4)
    this.scene.add(key, rim, low)

    this.buildMachine(metal, glow, wood)

    const geo = new THREE.SphereGeometry(r, 28, 20)
    for (const i of range(TOTAL)) {
      const n = i + 1
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: ballTexture(n, 128), roughness: 0.22 }))
      const p = new THREE.Vector3().randomDirection().multiplyScalar(Math.cbrt(Math.random()) * (R - r))
      mesh.quaternion.random()
      const inside = !drawn.includes(n)
      mesh.visible = inside
      this.balls.push({ n, p, v: new THREE.Vector3(), w: new THREE.Vector3(), mesh, inside })
      this.scene.add(mesh)
    }
    this.hero = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48),
      new THREE.MeshPhysicalMaterial({ roughness: 0.3, envMapIntensity: 0.5, emissive: '#ffffff', emissiveIntensity: 0.28 }))
    this.hero.visible = false
    this.halo = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 72),
      new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
    this.halo.visible = false
    this.scene.add(this.hero, this.halo)

    for (let i = 0; i < 240; i++) this.physics() // já começa com as bolas assentadas
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(canvas.parentElement!)
    this.observer.observe(stage)
    this.resize()
    this.raf = requestAnimationFrame(this.frame)
  }

  private buildMachine(metal: string, glow: string, woodColor: string) {
    const gold = new THREE.MeshStandardMaterial({ color: metal, metalness: 1, roughness: 0.24 })
    const wood = new THREE.MeshPhysicalMaterial({ color: woodColor, roughness: 0.45, clearcoat: 0.5, envMapIntensity: 0.45 })
    const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, mat)
      m.position.set(x, y, z)
      parent.add(m)
      return m
    }
    const wire = new THREE.TorusGeometry(R + 0.03, 0.022, 8, 96)
    for (const k of range(6)) add(this.cage, wire, gold).rotation.x = (k * Math.PI) / 6
    for (const x of [-1.15, 0, 1.15]) {
      add(this.cage, new THREE.TorusGeometry(Math.sqrt((R + 0.03) ** 2 - x * x), x ? 0.022 : 0.045, 8, 96), gold, x).rotation.y = Math.PI / 2
    }
    for (const s of [-1, 1]) {
      add(this.cage, new THREE.CylinderGeometry(0.2, 0.3, 0.18, 32), gold, s * (R + 0.08)).rotation.z = (-s * Math.PI) / 2
      add(this.cage, new THREE.CylinderGeometry(0.07, 0.07, 0.5, 16), gold, s * (R + 0.3)).rotation.z = Math.PI / 2
    }
    // Manivela
    add(this.cage, new THREE.CylinderGeometry(0.055, 0.055, 0.75, 12), gold, R + 0.52, 0.33)
    add(this.cage, new THREE.SphereGeometry(0.14, 24, 16), new THREE.MeshStandardMaterial({ color: '#d7263d', roughness: 0.25 }), R + 0.62, 0.72)
    this.scene.add(this.cage)

    for (const s of [-1, 1]) for (const z of [-1, 1]) {
      const leg = add(this.scene, new THREE.CylinderGeometry(0.06, 0.085, 2.3, 14), gold, s * (R + 0.3), -1.1, z * 0.4)
      leg.rotation.x = -z * 0.35
    }
    add(this.scene, new THREE.CylinderGeometry(2.7, 2.8, 0.24, 72), wood, 0, -2.32).scale.z = 0.5
    add(this.scene, new THREE.CylinderGeometry(2.72, 2.72, 0.05, 72, 1, true), gold, 0, -2.2).scale.z = 0.5

    // Canaleta: dois trilhos, travessas em U e um funil na entrada.
    const at = (t: number) => {
      const p = this.rail.getPointAt(t), d = this.rail.getTangentAt(t)
      return { p, down: new THREE.Vector3(d.y, -d.x, 0).normalize(), d }
    }
    const gap = 0.19, drop = Math.sqrt(TRAY_R ** 2 - gap ** 2) + 0.035
    for (const z of [-gap, gap]) {
      const line = new THREE.CatmullRomCurve3(range(61).map(i => { const { p, down } = at(i / 60); return p.addScaledVector(down, drop).add(new THREE.Vector3(0, 0, z)) }))
      add(this.scene, new THREE.TubeGeometry(line, 160, 0.036, 10), gold)
    }
    const tie = new THREE.TorusGeometry(gap + 0.02, 0.02, 8, 20, Math.PI)
    for (const i of range(17)) {
      const { p, down, d } = at((i + 0.5) / 17)
      const m = add(this.scene, tie, gold)
      m.position.copy(p).addScaledVector(down, drop)
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(down, d), down, d))
    }
    const mouth = at(0).p
    const funnel = new THREE.LatheGeometry([[0.33, -0.12], [0.35, 0.05], [0.44, 0.2], [0.58, 0.32]].map(([x, y]) => new THREE.Vector2(x, y)), 48)
    const cup = add(this.scene, funnel, new THREE.MeshStandardMaterial({ color: metal, metalness: 1, roughness: 0.24, side: THREE.DoubleSide }), mouth.x, mouth.y, mouth.z)
    cup.rotation.x = 0.12
    add(cup, new THREE.TorusGeometry(0.58, 0.035, 12, 48), gold, 0, 0.32).rotation.x = Math.PI / 2
    // Suporte de madeira da fila
    const shelf = add(this.scene, new THREE.BoxGeometry(4.5, 0.16, 0.62), wood, 0.2, -2.86, 2.35)
    shelf.rotation.z = -0.045
    for (const i of range(4)) {
      const { p } = at(0.5 + i * 0.155)
      add(this.scene, new THREE.CylinderGeometry(0.03, 0.03, 0.34, 10), gold, p.x, p.y - 0.42, p.z)
    }

    // Vidro: brilho apenas nas bordas, muito mais leve que refração real.
    const glass = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { tint: { value: new THREE.Color(glow).lerp(new THREE.Color('#fff'), 0.55) } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix*p; }',
      fragmentShader: 'uniform vec3 tint; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.-abs(dot(vN,vV)),3.); vec3 h = normalize(normalize(vec3(-.45,.7,.6))+vV); float s = pow(max(dot(vN,h),0.),90.); vec3 c = tint*f*.6+vec3(s*.4); float a = max(max(c.r,c.g),max(c.b,.001)); gl_FragColor = vec4(c/a, a); }',
    })
    add(this.scene, new THREE.SphereGeometry(R, 64, 48), glass).renderOrder = 2
  }

  mix() {
    this.mixing = true
    this.targetSpin = 7
  }

  /** O ponto da tela está sobre a manivela? */
  overCrank(x: number, y: number) {
    const box = this.canvas.getBoundingClientRect()
    this.ray.setFromCamera(new THREE.Vector2(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2), this.camera)
    return this.ray.intersectObject(this.crankArea).length > 0
  }

  /** Gira o globo por alguns segundos e embaralha as bolas. Não interfere no sorteio. */
  crank(seconds: number) {
    if (this.mixing || this.stir > 0) return false
    this.stir = seconds
    return true
  }

  /** Solta a bola `n` do globo em direção ao público. */
  release(n: number) {
    this.mixing = false
    this.stir = 0
    this.targetSpin = 0.35
    const ball = this.balls[n - 1]
    ball.inside = false
    ball.mesh.visible = false
    this.dressHero(n)
    this.hero.position.copy(ball.p)
    this.hero.scale.setScalar(r)
    this.startHero('in')
  }

  /** Mostra as últimas bolas já paradas na canaleta, ao reabrir um jogo. */
  restore(last: number[]) {
    for (const n of last.slice(-SLOTS)) this.tray.push(this.trayBall(n))
    this.tray.forEach((b, i) => { b.mode = 'rest'; b.s1 = this.slot(i) })
  }

  /** A bola apresentada cai no funil e corre pela canaleta até a fila das últimas. */
  sendToTray() {
    if (!this.heroAnim) return false
    const b = this.trayBall(this.heroNumber)
    b.mode = 'drop'
    b.from.copy(this.hero.position)
    b.fromScale = this.hero.scale.x
    this.hero.visible = false
    this.halo.visible = false
    this.heroAnim = undefined
    const queue = this.tray.filter(x => x.mode !== 'exit')
    if (queue.length >= SLOTS) this.leave(queue.shift()!)
    queue.forEach((x, i) => {
      if (x.mode === 'drop' || x.mode === 'roll') { x.s1 = this.slot(i); return }
      x.s0 = x.mode === 'shift' ? x.s : x.s1
      x.s1 = this.slot(i)
      if (x.s1 - x.s0 > 0.01) { x.mode = 'shift'; x.t = -0.25 }
    })
    b.s1 = this.slot(queue.length)
    this.tray.push(b)
    return true
  }

  /** A última bola volta ao globo e a fila mostra as anteriores. */
  undo(n: number, drawn: number[]) {
    this.heroAnim = undefined
    this.hero.visible = this.halo.visible = false
    for (const b of this.tray) this.discard(b.mesh)
    this.tray = []
    this.restore(drawn)
    const ball = this.balls[n - 1]
    ball.inside = ball.mesh.visible = true
    ball.p.set(0, R - r * 1.5, 0)
    ball.v.set((Math.random() - 0.5) * 3, -1, (Math.random() - 0.5) * 3)
  }

  private slot(i: number) { return this.railLength - TRAY_R * 1.15 - i * TRAY_R * 2.04 }
  private leave(b: TrayBall) { b.mode = 'exit'; b.t = 0; b.s0 = b.s || b.s1 }
  private trayBall(n: number): TrayBall {
    const mesh = new THREE.Mesh(this.trayGeo, new THREE.MeshPhysicalMaterial({ map: ballTexture(n, 256), roughness: 0.28, envMapIntensity: 0.6, emissive: '#fff', emissiveIntensity: 0.2 }))
    const m = mesh.material as THREE.MeshPhysicalMaterial
    m.emissiveMap = m.map
    this.scene.add(mesh)
    return { mesh, mode: 'rest', t: 0, s: 0, s0: 0, s1: 0, from: new THREE.Vector3(), fromScale: 1 }
  }

  private animateTray(dt: number) {
    const mouth = this.rail.getPointAt(0)
    for (const b of [...this.tray]) {
      b.t += dt
      const { mesh } = b
      let angle = 0
      if (b.mode === 'drop') {
        const t = Math.min(1, b.t / 0.55)
        mesh.position.lerpVectors(b.from, mouth, t * t * (3 - 2 * t))
        mesh.position.y += Math.sin(t * Math.PI) * 0.75
        mesh.scale.setScalar(THREE.MathUtils.lerp(b.fromScale, TRAY_R, easeOut(t)))
        mesh.rotation.set(0, 0, 0)
        if (t === 1) { b.mode = 'roll'; b.t = 0 }
        continue
      }
      if (b.mode === 'roll') {
        const t = Math.min(1, b.t / 1.2), e = 1 - (1 - t) ** 1.9
        b.s = b.s1 * e
        angle = Math.round(b.s1 / TRAY_R / (Math.PI * 2)) * Math.PI * 2 * (1 - e)
        if (t === 1) { b.mode = 'rest'; this.onLand() }
      } else if (b.mode === 'shift') {
        const t = THREE.MathUtils.clamp(b.t / 0.5, 0, 1), e = t * t * (3 - 2 * t)
        b.s = THREE.MathUtils.lerp(b.s0, b.s1, e)
        angle = Math.PI * 2 * (1 - e)
        if (t === 1) b.mode = 'rest'
      } else if (b.mode === 'exit') {
        const over = b.s0 + b.t * 2.6 - this.railLength
        this.rail.getPointAt(Math.min(1, (b.s0 + b.t * 2.6) / this.railLength), mesh.position)
        if (over > 0) { mesh.position.x += over; mesh.position.y -= (over / 2.6) ** 2 * 9 }
        mesh.rotation.set(0, 0, -b.t * 9)
        mesh.scale.setScalar(TRAY_R * Math.max(0.01, 1 - Math.max(0, over) * 0.5))
        if (b.t > 1.2) { this.tray.splice(this.tray.indexOf(b), 1); this.discard(mesh) }
        continue
      } else b.s = b.s1
      this.rail.getPointAt(Math.max(0, b.s) / this.railLength, mesh.position)
      mesh.scale.setScalar(TRAY_R)
      mesh.rotation.set(0, 0, angle)
    }
  }

  private discard(mesh: THREE.Mesh) {
    this.scene.remove(mesh)
    const m = mesh.material as THREE.MeshPhysicalMaterial
    m.map?.dispose(); m.dispose()
  }

  reset() {
    this.mixing = false
    this.stir = 0
    this.targetSpin = 0.35
    this.heroAnim = undefined
    this.hero.visible = this.halo.visible = false
    for (const b of this.tray) if (b.mode !== 'exit') this.leave(b)
    for (const b of this.balls) if (!b.inside) {
      b.inside = b.mesh.visible = true
      b.p.randomDirection().multiplyScalar(Math.random())
      b.v.set(0, 0, 0)
    }
  }

  private dressHero(n: number) {
    this.heroNumber = n
    const m = this.hero.material
    m.map?.dispose()
    m.map = m.emissiveMap = ballTexture(n, 512)
    m.needsUpdate = true
    this.hero.visible = true
    this.halo.material.color.set(colorOf(n)).lerp(new THREE.Color('#fff'), 0.35)
  }

  private startHero(mode: NonNullable<GlobeScene['heroAnim']>['mode']) {
    this.heroAnim = { mode, t: 0, from: this.hero.position.clone(), fromScale: this.hero.scale.x }
  }

  private animateHero(dt: number) {
    const a = this.heroAnim
    if (!a) return
    a.t += dt
    const front = this.camera.position.clone().addScaledVector(this.camera.getWorldDirection(new THREE.Vector3()), 6)
    const h = this.hero
    this.halo.visible = false
    if (a.mode === 'in') {
      const t = Math.min(1, a.t / 0.95), e = easeOut(t)
      h.position.lerpVectors(a.from, front, e)
      h.position.y += Math.sin(t * Math.PI) * 0.7
      h.scale.setScalar(THREE.MathUtils.lerp(a.fromScale, HERO_R, Math.max(0, easeBack(t))))
      h.rotation.set((1 - e) * 9, (1 - e) * -11, 0)
      if (t === 1) this.startHero('rest')
    } else if (a.mode === 'rest') {
      h.position.copy(front)
      h.scale.setScalar(HERO_R)
      h.rotation.set(Math.sin(a.t * 1.7) * 0.06, Math.sin(a.t * 1.3) * 0.13, 0)
      const k = Math.min(1, a.t / 0.8)
      this.halo.visible = k < 1
      this.halo.position.copy(front)
      this.halo.scale.setScalar(HERO_R + easeOut(k) * 1.1)
      this.halo.material.opacity = (1 - k) * 0.5
    }
  }

  private physics() {
    const mixing = this.mixing || this.stir > 0
    this.spin += ((this.stir > 0 ? 10 : this.targetSpin) - this.spin) * 0.012
    this.cage.rotation.x += this.spin * STEP
    const active = this.balls.filter(b => b.inside)
    const d = new THREE.Vector3()
    for (const b of active) {
      b.v.y -= GRAVITY * STEP
      // Sopro de ar: empurra as bolas de baixo para cima enquanto mistura.
      if (mixing && b.p.y < -0.5 && Math.random() < 0.05) {
        b.v.y += 4 + Math.random() * 5
        b.v.x += (Math.random() - 0.5) * 5
        b.v.z += (Math.random() - 0.5) * 5
      }
      b.v.multiplyScalar(0.9985)
      b.p.addScaledVector(b.v, STEP)
    }
    for (let i = 0; i < active.length; i++) for (let j = i + 1; j < active.length; j++) {
      const a = active[i], b = active[j]
      d.subVectors(b.p, a.p)
      const sq = d.lengthSq()
      if (sq >= 4 * r * r || sq < 1e-9) continue
      const len = Math.sqrt(sq)
      d.multiplyScalar(1 / len)
      const push = (2 * r - len) * 0.4
      a.p.addScaledVector(d, -push)
      b.p.addScaledVector(d, push)
      const rel = (b.v.x - a.v.x) * d.x + (b.v.y - a.v.y) * d.y + (b.v.z - a.v.z) * d.z
      if (rel < 0) {
        const imp = -rel * (rel < -0.6 ? 0.75 : 0.5)
        a.v.addScaledVector(d, -imp)
        b.v.addScaledVector(d, imp)
      }
    }
    for (const b of active) {
      const len = b.p.length()
      if (len > R - r) {
        d.copy(b.p).multiplyScalar(1 / len)
        b.p.copy(d).multiplyScalar(R - r)
        const out = b.v.dot(d)
        if (out > 0) b.v.addScaledVector(d, -out * (out > 0.6 ? 1.45 : 1))
        // Atrito com a parede, que gira junto com a manivela.
        b.v.y += (-this.spin * b.p.z - b.v.y) * 0.02
        b.v.z += (this.spin * b.p.y - b.v.z) * 0.02
        b.v.x *= 0.98
        b.w.lerp(new THREE.Vector3().crossVectors(b.v, d).divideScalar(r), 0.2)
      }
      const speed = b.w.length()
      if (speed > 0.05) b.mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(d.copy(b.w).divideScalar(speed), speed * STEP))
    }
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const dt = Math.min(0.25, (now - (this.last || now)) / 1000)
    this.last = now
    this.stir = Math.max(0, this.stir - dt)
    this.acc = Math.min(this.acc + dt, STEP * 5)
    while (this.acc >= STEP) { this.physics(); this.acc -= STEP }
    for (const b of this.balls) if (b.inside) b.mesh.position.copy(b.p)
    this.animateHero(dt)
    this.animateTray(dt)
    this.renderer.render(this.scene, this.camera)
    // Computador lento: reduz a resolução antes de perder fluidez.
    this.slow = dt > 0.028 ? this.slow + 1 : Math.max(0, this.slow - 1)
    if (this.slow > 45 && this.ratio > 0.75) {
      this.ratio = Math.max(0.75, this.ratio * 0.75)
      this.renderer.setPixelRatio(this.ratio)
      this.slow = 0
    }
  }

  private resize() {
    const box = this.canvas.parentElement!.getBoundingClientRect(), view = this.stage.getBoundingClientRect()
    if (!box.width || !box.height || !view.width || !view.height) return
    this.renderer.setSize(box.width, box.height, false)
    const half = Math.tan(THREE.MathUtils.degToRad(17.5)), aspect = view.width / view.height
    this.camera.aspect = aspect
    this.camera.position.set(-0.32, 0.45, Math.max(2.78 / half, 3.12 / (half * aspect)) + 0.6)
    this.camera.lookAt(-0.32, -0.42, 0) // compensa a canaleta, que fica à esquerda
    this.camera.setViewOffset(view.width, view.height, box.left - view.left, box.top - view.top, box.width, box.height)
    this.camera.updateMatrixWorld()
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.observer.disconnect()
    this.scene.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return
      o.geometry.dispose()
      const m = o.material as THREE.MeshStandardMaterial
      m.map?.dispose()
      m.dispose()
    })
    this.crankArea.geometry.dispose()
    this.crankArea.material.dispose()
    this.env.dispose()
    this.renderer.dispose()
  }
}
