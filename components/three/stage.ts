import * as THREE from "three"
import { makeBottle, studio, type Bottle, type BottleName } from "./bottles"
import { makeIngredients, type Floater } from "./ingredients"

export interface StageOptions {
  bottles: BottleName[]
  /** where the bottle stands and how tall it is, as a share of the canvas height */
  foot: number
  tall: number
  cover?: boolean
  ingredients?: boolean
  /** scroll position from 0 to 1; when present it drives the opening of the bottle */
  progress?: { current: number }
  still?: boolean
  onReady?: () => void
  onLost?: () => void
}
export interface Stage { show: (name: BottleName) => void; still: (on: boolean) => void; dispose: () => void }

interface Actor { name: BottleName; bottle: Bottle; root: THREE.Group; turn: THREE.Group; extras?: THREE.Group; items: Floater[]; at: number; to: number; from: number; burst: number }

const clamp = THREE.MathUtils.clamp
const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b)
const ease = (t: number) => 1 - (1 - t) ** 4

function shadowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128
  const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 6, 64, 64, 64)
  r.addColorStop(0, "rgba(20,8,2,.75)"); r.addColorStop(0.45, "rgba(20,8,2,.36)"); r.addColorStop(1, "rgba(20,8,2,0)")
  g.fillStyle = r; g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

export function createStage(host: HTMLElement, options: StageOptions): Stage {
  const phone = Math.min(window.innerWidth, window.innerHeight) < 640
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone ? 1.75 : 1.6))
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block", touchAction: "pan-y" })
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 0.1, 60)
  const distance = 12, worldH = 2 * distance * Math.tan(THREE.MathUtils.degToRad(11))
  camera.position.z = distance
  scene.environment = studio(renderer)
  const key = new THREE.DirectionalLight(0xfff0d6, 1.6); key.position.set(-3, 5, 6); scene.add(key)
  const rim = new THREE.DirectionalLight(0xffc98a, 1.4); rim.position.set(4, 3, -5); scene.add(rim)

  const loading = new THREE.LoadingManager(), loader = new THREE.TextureLoader(loading)
  let floor = -worldH / 2 + worldH * options.foot
  const shade = shadowTexture()
  const actors: Actor[] = []
  let size = (worldH * options.tall) / 2.96, spread = 1, width = 1, height = 1, current = options.bottles[0]

  const actor = (name: BottleName) => {
    const known = actors.find(a => a.name === name)
    if (known) return known
    const bottle = makeBottle(name, loader, renderer.capabilities.getMaxAnisotropy())
    const root = new THREE.Group(), turn = new THREE.Group()
    root.scale.setScalar(size); root.position.y = floor; root.rotation.x = 0.07
    turn.add(bottle.group); root.add(turn)
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.7), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }))
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.004; shadow.renderOrder = -1
    root.add(shadow)
    scene.add(root)
    const a: Actor = { name, bottle, root, turn, items: [], at: 1, from: 1, to: 1, burst: 0 }
    actors.push(a)
    return a
  }
  // Ingredients are made apart from the bottle, so no single step keeps a phone busy for long.
  const fill = (a: Actor) => {
    if (!options.ingredients || a.extras) return
    const made = makeIngredients(a.name, phone, !!options.progress)
    a.extras = made.group; a.items = made.items; a.extras.visible = a.to === 0
    a.burst = options.still && a.to === 0 ? 1 : 0
    scene.add(made.group); wake()
  }

  // ---- turning by hand ----
  let angle = -0.22, speed = 0, held = false, lastX = 0, tiltX = 0, tiltY = 0
  const down = (e: PointerEvent) => { held = true; lastX = e.clientX; speed = 0; renderer.domElement.setPointerCapture(e.pointerId) }
  const move = (e: PointerEvent) => { if (!held) return; const d = (e.clientX - lastX) * 0.009; angle += d; speed = d; lastX = e.clientX; wake() }
  const up = () => { held = false }
  const look = (e: PointerEvent) => { tiltX = e.clientX / window.innerWidth - 0.5; tiltY = e.clientY / window.innerHeight - 0.5 }
  const el = renderer.domElement
  el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up)
  window.addEventListener("pointermove", look, { passive: true })

  // ---- drawing ----
  const neck = new THREE.Vector3(), spot = new THREE.Vector3()
  let time = 0, last = 0, camX = 0, camY = 0
  const draw = (now: number) => {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now
    if (!options.still) time += dt
    const p = options.progress ? clamp(options.progress.current, 0, 1) : null
    if (!held) { speed *= 0.94; angle += speed }
    if (!held && !options.still && p === null) {
      // idles gently around the front, so the label is always readable
      const front = Math.round(angle / (Math.PI * 2)) * Math.PI * 2 + Math.sin(time * 0.45) * 0.55
      if (Math.abs(speed) < 0.004) angle += (front - angle) * Math.min(1, dt * 1.1)
    }
    camX += (tiltX * 0.5 - camX) * 0.05; camY += (-tiltY * 0.25 - camY) * 0.05
    camera.position.set(options.still ? 0 : camX, options.still ? 0 : camY, distance); camera.lookAt(0, 0, 0)

    for (const a of actors) {
      a.at = clamp(a.at + dt / 1.15, 0, 1)
      const t = ease(a.at), x = THREE.MathUtils.lerp(a.from, a.to, t)
      a.root.visible = Math.abs(x) < 0.995
      a.root.position.x = x * (camera.aspect * worldH * 0.5 + 1.6)
      a.turn.rotation.y = (p === null ? angle : angle + Math.sin(p * Math.PI * 2.5) * 0.62) + x * 4.2
      const open = p === null ? 0 : smooth(0.06, 0.22, p) * (1 - smooth(0.84, 0.97, p))
      a.bottle.cap.position.y = capRest(a) + open * a.bottle.lift
      a.bottle.cap.rotation.y = open * 1.1; a.bottle.cap.rotation.z = open * 0.16; a.bottle.cap.position.x = open * 0.14
      if (!a.extras) continue
      a.extras.visible = Math.abs(a.to) < 0.5 || a.at < 1
      a.burst = clamp(a.burst + (a.to === 0 ? dt / 1.7 : -dt * 2.4), 0, 1)
      const s = a.root.scale.x
      neck.set(a.root.position.x, floor + s * a.bottle.height * 0.82, 0)
      for (const f of a.items) {
        let out = ease(a.burst), away = 0
        if (p !== null) {
          const start = 0.16 + f.chapter * 0.2
          const back = smooth(0.78, 0.92, p)
          out = Math.max(smooth(start, start + 0.14, p), back)
          away = smooth(start + 0.155, start + 0.215, p) * (1 - back)
        }
        spot.set(f.home.x * spread * (1 + away * 1.3), f.home.y * (1 + away * 0.5), f.home.z + away * 1.5)
        spot.x += Math.sin(time * 0.5 + f.phase) * 0.06; spot.y += Math.sin(time * 0.7 + f.phase * 1.7) * 0.08
        if (!options.still) { spot.x += camX * f.home.z * 0.25; spot.y += camY * f.home.z * 0.25 }
        f.mesh.position.lerpVectors(neck, spot, out)
        f.mesh.position.y += Math.sin(out * Math.PI) * 0.5
        const grow = clamp(out * 1.6, 0, 1) * (1 - away)
        f.mesh.visible = grow > 0.01
        f.mesh.scale.setScalar(Math.max(0.0001, (f.mesh.userData.size ??= f.mesh.scale.x) * grow))
        if (!options.still) { f.mesh.rotation.x += f.spin.x * dt; f.mesh.rotation.y += f.spin.y * dt; f.mesh.rotation.z += f.spin.z * dt }
      }
    }
    renderer.render(scene, camera)
  }
  const rest = new WeakMap<Bottle, number>()
  const capRest = (a: Actor) => { if (!rest.has(a.bottle)) rest.set(a.bottle, a.bottle.cap.position.y); return rest.get(a.bottle)! }

  let onScreen = true, queued = 0
  const running = () => onScreen && !document.hidden
  const loop = () => { last = 0; renderer.setAnimationLoop(running() && (!options.still || options.progress) ? draw : null); if (options.still) wake() }
  const wake = () => { if (options.still && running() && !queued) queued = requestAnimationFrame(n => { queued = 0; draw(n) }) }
  const seen = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; loop() }, { rootMargin: "80px" })
  seen.observe(host)
  document.addEventListener("visibilitychange", loop)
  const sized = new ResizeObserver(() => {
    width = host.clientWidth || 1; height = host.clientHeight || 1
    renderer.setSize(width, height, false)
    camera.aspect = width / height; camera.updateProjectionMatrix()
    spread = clamp((camera.aspect * worldH * 0.5) / 2.75, 0.44, 1.35)
    // Phones get an upright picture, so the plinth sits at a different height there.
    const upright = matchMedia("(max-width: 767px)").matches
    const fit = options.cover ? Math.max(1, width / height / (upright ? 860 / 1152 : 16 / 9)) : 1
    // On wide, short screens the picture is taller than the box. The bottle, and its lifted cap, must still fit below the header.
    const room = options.progress ? (0.87 - options.foot * fit) / 1.35 : (upright ? 0.85 : 0.9) - options.foot * fit
    size = (worldH * (options.cover ? Math.min(options.tall * fit, room) : options.tall)) / 2.96; floor = -worldH / 2 + worldH * options.foot * fit
    for (const a of actors) { a.root.scale.setScalar(size); a.root.position.y = floor }
    draw(performance.now())
  })
  const lost = (e: Event) => { e.preventDefault(); options.onLost?.() }
  el.addEventListener("webglcontextlost", lost)

  const firstActor = actor(current)
  firstActor.from = firstActor.to = 0; firstActor.burst = options.still ? 1 : 0
  loading.onLoad = () => { loading.onLoad = () => wake(); options.onReady?.(); wake() }
  sized.observe(host); loop()
  // The other bottles are prepared once the first one is on screen, so the page never stutters while opening.
  const steps = [() => fill(firstActor), ...options.bottles.slice(1).flatMap(name => [() => { const a = actor(name); if (name !== current) a.root.visible = false }, () => fill(actor(name))])]
  let idle = window.setTimeout(function next() { steps.shift()?.(); if (steps.length) idle = window.setTimeout(next, phone ? 700 : 350) }, 120)

  return {
    show(name) {
      if (name === current) return
      const order = options.bottles, forward = (order.indexOf(name) - order.indexOf(current) + order.length) % order.length <= order.length / 2
      const leaving = actor(current), coming = actor(name)
      fill(coming)
      leaving.from = THREE.MathUtils.lerp(leaving.from, leaving.to, ease(leaving.at)); leaving.to = forward ? -1 : 1; leaving.at = 0
      coming.from = forward ? 1 : -1; coming.to = 0; coming.at = options.still ? 1 : 0; coming.burst = options.still ? 1 : 0
      if (options.still) { leaving.at = 1; leaving.burst = 0 }
      angle = 0; speed = 0; current = name; wake()
    },
    still(on) { options.still = on; loop() },
    dispose() {
      clearTimeout(idle); cancelAnimationFrame(queued); renderer.setAnimationLoop(null); seen.disconnect(); sized.disconnect()
      document.removeEventListener("visibilitychange", loop); window.removeEventListener("pointermove", look); el.removeEventListener("webglcontextlost", lost)
      scene.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) { m.map?.dispose(); m.dispose() }
      })
      scene.environment?.dispose(); shade.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove()
    },
  }
}
