import * as THREE from "three"
import type { BottleName } from "./bottles"

/** Things each scent is made of, drawn in 3D so they can float, spin and fly out of the bottle. */
export interface Floater { mesh: THREE.Object3D; home: THREE.Vector3; spin: THREE.Vector3; phase: number; /** which scroll chapter brings it out */ chapter: number }

/** Repeatable random numbers, so the arrangement never changes between visits. */
function dice(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
}

function bend(geometry: THREE.BufferGeometry, change: (p: THREE.Vector3) => void) {
  const at = geometry.attributes.position, p = new THREE.Vector3()
  for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i); change(p); at.setXYZ(i, p.x, p.y, p.z) }
  geometry.computeVertexNormals()
  return geometry
}

function bean() {
  return bend(new THREE.SphereGeometry(0.1, 40, 28), p => {
    const groove = Math.exp(-((p.x / 0.011) ** 2)) * (p.z > 0 ? 1 : 0)
    p.set(p.x * 0.72, p.y * 1.06, p.z * (p.z > 0 ? 0.36 : 0.56) - groove * 0.02)
  })
}
function date(small: boolean) {
  return bend(new THREE.SphereGeometry(0.15, small ? 60 : 96, small ? 44 : 72), p => {
    const a = Math.atan2(p.z, p.x), y = p.y / 0.15, end = 1 - Math.abs(y) ** 6 * 0.25
    // long uneven creases, the way the skin of a soft date folds
    const fold = Math.sin(a * 6 + Math.sin(y * 3.2) * 1.3) * 0.5 + Math.sin(a * 11 - y * 2.4 + Math.sin(a * 3) * 1.5) * 0.35 + Math.sin(a * 19 + y * 5) * 0.12
    const r = 0.74 * end * (1 - 0.085 * Math.abs(fold) * (1 - y * y * 0.6))
    p.set(p.x * r + 0.012 * Math.cos(y * 1.6), p.y * 1.55, p.z * r)
  })
}
function cinnamon() {
  const curl = new THREE.Shape()
  for (let i = 0; i <= 60; i++) { const a = i * 0.15, r = 0.016 + i * 0.00085; curl[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r) }
  for (let i = 60; i >= 0; i--) { const a = i * 0.15, r = 0.01 + i * 0.00085; curl.lineTo(Math.cos(a) * r, Math.sin(a) * r) }
  return new THREE.ExtrudeGeometry(curl, { depth: 0.62, bevelEnabled: false, curveSegments: 1 }).center()
}
function petal(width = 0.16, length = 0.2, cup = 2.6) {
  return bend(new THREE.CircleGeometry(1, 40, 0, Math.PI * 2).rotateZ(Math.PI / 2), p => {
    const x = p.x * width * (0.72 + 0.28 * p.y), y = p.y * length
    p.set(x, y, cup * x * x * 2 + 1.3 * y * y + 0.006 * Math.sin(x * 60))
  })
}
function mandarin() {
  return bend(new THREE.SphereGeometry(0.2, 56, 40), p => {
    const dimple = 0.03 * Math.exp(-(p.x * p.x + p.z * p.z) / 0.0035) * Math.sign(p.y)
    const pore = 0.0014 * Math.sin(p.x * 190) * Math.sin(p.y * 190) * Math.sin(p.z * 190)
    p.multiplyScalar(1 + pore * 5)
    p.y = p.y * 0.84 - dimple
  })
}
function drop() {
  return new THREE.LatheGeometry(Array.from({ length: 33 }, (_, i) => { const t = (i / 32) * Math.PI; return new THREE.Vector2(0.085 * Math.sin(t) * Math.sin(t / 2) ** 1.25, -0.13 * Math.cos(t)) }).reverse(), 36)
}

export function makeIngredients(name: BottleName, small: boolean, close = false): { group: THREE.Group; items: Floater[] } {
  const group = new THREE.Group(), items: Floater[] = [], roll = dice({ coffeeno: 71, ravla: 149, signature: 907 }[name])
  const place = (make: () => THREE.Object3D, count: number, chapter: number, scale: [number, number], near = 1.15, far = 2.6) => {
    for (let i = 0; i < count; i++) {
      const mesh = make(), side = (i + chapter) % 2 ? 1 : -1
      const home = new THREE.Vector3(side * (near + roll() * (far - near) * (close && side < 0 ? 0.3 : 1)) * (close ? 0.86 : 1), -1.25 + (2.9 * (i + roll() * 0.9)) / count, -1.3 + roll() * 2.1)
      mesh.scale.setScalar((scale[0] + roll() * (scale[1] - scale[0])) * (close ? 1.45 : 1))
      mesh.rotation.set(roll() * 6.3, roll() * 6.3, roll() * 6.3)
      mesh.position.copy(home)
      group.add(mesh)
      items.push({ mesh, home, spin: new THREE.Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).multiplyScalar(0.55), phase: roll() * 6.3, chapter })
    }
  }
  const shiny = (color: number, roughness: number, more: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.5, clearcoatRoughness: 0.3, ...more })
  const solid = (geometry: THREE.BufferGeometry, material: THREE.Material) => () => new THREE.Mesh(geometry, material)
  const n = (count: number) => (small ? Math.ceil(count * 0.6) : count)

  if (name === "coffeeno") {
    place(solid(bean(), shiny(0x54270f, 0.5, { clearcoat: 0.22, envMapIntensity: 0.7 })), n(22), 0, [0.8, 1.35])
    place(solid(date(small), shiny(0x641c08, 0.3, { clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.8 })), n(6), 1, [0.95, 1.25], 1.3)
    place(solid(cinnamon(), shiny(0xa9531f, 0.8, { clearcoat: 0, side: THREE.DoubleSide })), n(5), 2, [1, 1.3], 1.3)
  } else if (name === "ravla") {
    const soft = (color: number) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.4, emissive: color, emissiveIntensity: 0.12 })
    place(solid(petal(), soft(0xf28fb0)), n(14), 0, [0.9, 1.5])
    place(solid(petal(0.13, 0.15, 3.4), soft(0xfbd0da)), n(10), 2, [0.9, 1.5])
    const fruit = mandarin(), skin = shiny(0xf47a0c, 0.38), leafShape = petal(0.09, 0.19, 1.5), leaf = new THREE.MeshPhysicalMaterial({ color: 0x2f6b2c, roughness: 0.4, clearcoat: 0.6, side: THREE.DoubleSide })
    place(() => { const g = new THREE.Group(), l = new THREE.Mesh(leafShape, leaf); l.position.set(0.1, 0.2, 0); l.rotation.set(-1.1, 0, -1.1); g.add(new THREE.Mesh(fruit, skin), l); return g }, n(4), 1, [0.85, 1.15], 1.35)
  } else {
    const amber = new THREE.MeshPhysicalMaterial({ color: 0xffb020, roughness: 0.04, clearcoat: 1, emissive: 0xc26a00, emissiveIntensity: 0.5, transparent: true, opacity: 0.9, envMapIntensity: 1.8 })
    place(solid(drop(), amber), n(14), 0, [0.5, 1.25])
    const marigold = (color: number) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.2 })
    place(solid(petal(0.07, 0.15, 4), marigold(0xff8a00)), n(14), 1, [0.9, 1.5])
    place(solid(petal(0.07, 0.13, 4), marigold(0xffc21a)), n(12), 2, [0.9, 1.5])
  }
  return { group, items }
}
