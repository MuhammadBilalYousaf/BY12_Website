import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"

/**
 * The three real 50ml bottles, built from measurements of the product photos (1 unit = 500px).
 * The labels are cut from those photos. Nothing is downloaded except four small label images.
 */
export type BottleName = "coffeeno" | "ravla" | "signature"
export interface Bottle { group: THREE.Group; cap: THREE.Group; /** how far the cap lifts when the bottle opens */ lift: number; height: number }

const GOLD = { color: 0xeba63a, metalness: 1, roughness: 0.17 }

function texture(loader: THREE.TextureLoader, file: string, anisotropy: number) {
  const map = loader.load(`/brand/labels/${file}.webp`)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = anisotropy
  return map
}

const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, y = 0, order = 0) => {
  const m = new THREE.Mesh(geometry, material)
  m.position.y = y
  m.renderOrder = order
  return m
}

/** Only the reflections of clear glass; what is behind it stays visible. */
const shine = (strength = 1) => new THREE.MeshPhysicalMaterial({ color: 0x000000, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, roughness: 0.04, metalness: 0, ior: 1.52, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: strength, depthWrite: false })

/** Thick glass gathers colour where you look along it, so the tint grows towards the edges. */
const tint = (color: number, middle: number, edge: number, side: THREE.Side = THREE.FrontSide) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side, uniforms: { tint: { value: new THREE.Color(color) }, middle: { value: middle }, edge: { value: edge } },
  vertexShader: "varying vec3 n; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
  fragmentShader: "uniform vec3 tint; uniform float middle; uniform float edge; varying vec3 n; varying vec3 v; void main() { float f = pow(1. - abs(dot(normalize(n), normalize(v))), 2.2); gl_FragColor = vec4(mix(tint, tint * .55, f * .6), mix(middle, edge, f));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
})
const liquid = (color: number, glow: number, opacity = 0.92) => new THREE.MeshPhysicalMaterial({ color, emissive: glow, emissiveIntensity: 0.5, transparent: true, opacity, roughness: 0.16, clearcoat: 0.4, envMapIntensity: 0.5 })

/** Polished faces are never perfectly flat. A slight swell in the normals lets light slide across them. */
function swell(geometry: THREE.BufferGeometry, amount: number) {
  geometry.computeBoundingBox()
  const half = geometry.boundingBox!.getSize(new THREE.Vector3()).multiplyScalar(0.5), at = geometry.attributes.position, normal = geometry.attributes.normal, n = new THREE.Vector3()
  for (let i = 0; i < at.count; i++) {
    n.fromBufferAttribute(normal, i)
    n.x += (at.getX(i) / half.x) * amount; n.y += (at.getY(i) / half.y) * amount * 0.8; n.z += (at.getZ(i) / half.z) * amount
    n.normalize(); normal.setXYZ(i, n.x, n.y, n.z)
  }
  return geometry
}

/** The pump that shows once the cap is off. */
function pump(metal: THREE.Material, radius: number) {
  const g = new THREE.Group()
  g.add(mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, 0.16, 40), metal, 0.08))
  g.add(mesh(new THREE.CylinderGeometry(radius * 0.44, radius * 0.5, 0.2, 40), metal, 0.24))
  const nozzle = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 }), 0.25)
  nozzle.rotation.x = Math.PI / 2
  nozzle.position.z = radius * 0.47
  g.add(nozzle)
  return g
}

function coffeeno(loader: THREE.TextureLoader, aniso: number): Bottle {
  const group = new THREE.Group(), cap = new THREE.Group()
  const black = new THREE.MeshPhysicalMaterial({ color: 0x020202, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.85 })
  const gold = new THREE.MeshStandardMaterial(GOLD)
  const brushed = new THREE.MeshPhysicalMaterial({ ...GOLD, roughness: 0.24, clearcoat: 0.5, clearcoatRoughness: 0.15 })
  group.add(mesh(swell(new RoundedBoxGeometry(1.31, 0.42, 1.04, 6, 0.05), 0.2), black, 0.21))
  group.add(mesh(new RoundedBoxGeometry(1.22, 0.1, 0.95, 4, 0.04), black, 0.44))
  group.add(mesh(swell(new RoundedBoxGeometry(1.29, 1.24, 1.02, 8, 0.08), 0.2), black, 1.07))
  const label = mesh(new THREE.PlaneGeometry(1.19, 1.05), new THREE.MeshPhysicalMaterial({ map: texture(loader, "coffeeno", aniso), roughness: 0.55, specularIntensity: 0.25, envMapIntensity: 0.35 }), 1.06)
  label.position.z = 0.513
  group.add(label)
  group.add(mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.1, 64), gold, 1.73))
  group.add(mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 64), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.4 }), 1.79))
  const p = pump(gold, 0.3)
  p.position.y = 1.78
  group.add(p)
  cap.add(mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 64), gold, 0.045))
  cap.add(mesh(swell(new RoundedBoxGeometry(0.94, 0.6, 0.94, 6, 0.028), 0.42), brushed, 0.38))
  const mark = mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: texture(loader, "cap", aniso), transparent: true }), 0.6815)
  mark.rotation.x = -Math.PI / 2
  cap.add(mark)
  cap.position.y = 1.81
  group.add(cap)
  return { group, cap, lift: 0.95, height: 2.5 }
}

function ravla(loader: THREE.TextureLoader, aniso: number): Bottle {
  const group = new THREE.Group(), cap = new THREE.Group()
  const gold = new THREE.MeshStandardMaterial(GOLD)
  const body = swell(new RoundedBoxGeometry(1.47, 1.86, 0.84, 8, 0.13), 0.25)
  group.add(mesh(body, tint(0xf39ab6, 0.16, 0.8, THREE.BackSide), 0.93, 1))
  group.add(mesh(new RoundedBoxGeometry(1.25, 1.34, 0.6, 8, 0.13), liquid(0xee8d92, 0x8e2f3d, 0.86), 0.97, 2))
  group.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.25, 12), new THREE.MeshStandardMaterial({ color: 0xffe3df, transparent: true, opacity: 0.55 }), 1.04, 3))
  group.add(mesh(body, tint(0xf7a9c0, 0.05, 0.62), 0.93, 4))
  group.add(mesh(body, shine(1.1), 0.93, 6))
  const label = mesh(new THREE.PlaneGeometry(1.15, 1.235), new THREE.MeshStandardMaterial({ map: texture(loader, "ravla", aniso), roughness: 0.45, envMapIntensity: 0.6 }), 1.02, 5)
  label.position.z = 0.424
  const back = mesh(new THREE.PlaneGeometry(1.15, 1.235), new THREE.MeshStandardMaterial({ color: 0xf0d39a, roughness: 0.6 }), 1.02, 2)
  back.position.z = 0.418
  back.rotation.y = Math.PI
  group.add(label, back)
  const collar = new THREE.LatheGeometry([[0.36, 0], [0.37, 0.02], [0.37, 0.05], [0.345, 0.065], [0.36, 0.08], [0.375, 0.1], [0.375, 0.16], [0.355, 0.19], [0.1, 0.19]].map(([x, y]) => new THREE.Vector2(x, y)), 72)
  group.add(mesh(collar, gold, 1.86, 4))
  const p = pump(gold, 0.31)
  p.position.y = 2.03
  group.add(p)
  cap.add(mesh(new THREE.CapsuleGeometry(0.295, 0.06, 8, 56).scale(1, 0.42, 1), new THREE.MeshPhysicalMaterial({ color: 0xf08db0, roughness: 0.25, clearcoat: 1 }), 0.5, 1))
  cap.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 56), new THREE.MeshPhysicalMaterial({ color: 0xf08db0, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }), 0.26, 1))
  const shell = swell(new RoundedBoxGeometry(1.05, 0.74, 0.84, 3, 0.07), 0.3)
  cap.add(mesh(shell, tint(0xf7b4c8, 0.1, 0.7, THREE.BackSide), 0.37, 0))
  cap.add(mesh(shell, tint(0xf9c3d3, 0.04, 0.5), 0.37, 5))
  cap.add(mesh(shell, shine(1.1), 0.37, 6))
  cap.position.y = 2.06
  group.add(cap)
  return { group, cap, lift: 1, height: 2.8 }
}

function signature(loader: THREE.TextureLoader, aniso: number): Bottle {
  const group = new THREE.Group(), cap = new THREE.Group()
  const v = (points: number[][]) => points.map(([x, y]) => new THREE.Vector2(x, y))
  const outline = v([[0, 0], [0.52, 0], [0.57, 0.03], [0.594, 0.09], [0.594, 1.62], [0.58, 1.7], [0.53, 1.78], [0.46, 1.84], [0.385, 1.9], [0.35, 1.97], [0.36, 2.02], [0.395, 2.06], [0.4, 2.1], [0.385, 2.14], [0.34, 2.16]])
  group.add(mesh(new THREE.LatheGeometry(outline, 96), tint(0xf0c050, 0.16, 0.8, THREE.BackSide), 0, 1))
  const fill = v([[0, 0.3], [0.44, 0.3], [0.52, 0.34], [0.555, 0.42], [0.555, 1.6], [0.53, 1.68], [0.46, 1.76], [0.4, 1.8], [0, 1.8]])
  group.add(mesh(new THREE.LatheGeometry(fill, 96), liquid(0xf2a714, 0xa85a00, 0.9), 0, 2))
  group.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 12), new THREE.MeshStandardMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.5 }), 1.2, 3))
  group.add(mesh(new THREE.LatheGeometry(outline, 96), tint(0xf3c964, 0.04, 0.6), 0, 4))
  group.add(mesh(new THREE.LatheGeometry(outline, 96), shine(1), 0, 6))
  // The label photo is a straight-on view of a curve, so each strip is placed at the angle it was seen at.
  const reach = 1.19, steps = 64, positions: number[] = [], uvs: number[] = [], index: number[] = []
  for (let i = 0; i <= steps; i++) {
    const a = -reach + (2 * reach * i) / steps, u = (Math.sin(a) / Math.sin(reach) + 1) / 2
    for (const y of [0, 1]) { positions.push(Math.sin(a) * 0.599, 0.5 + y * 1.15, Math.cos(a) * 0.599); uvs.push(u, 0.012 + y * 0.972) }
    if (i < steps) { const k = i * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  }
  const wrap = new THREE.BufferGeometry()
  wrap.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  wrap.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  wrap.setIndex(index)
  wrap.computeVertexNormals()
  group.add(mesh(wrap, new THREE.MeshStandardMaterial({ map: texture(loader, "signature", aniso), roughness: 0.5, envMapIntensity: 0.6 }), 0, 5))
  group.add(mesh(wrap, new THREE.MeshStandardMaterial({ color: 0x2a211b, roughness: 0.7, side: THREE.BackSide }), 0, 2))
  const steel = new THREE.MeshStandardMaterial({ color: 0xd8d8da, metalness: 1, roughness: 0.16 })
  const p = pump(steel, 0.3)
  p.position.y = 2.14
  group.add(p)
  const black = new THREE.MeshPhysicalMaterial({ color: 0x080808, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.3 })
  const lathe = (points: number[][], material: THREE.Material, order = 0) => cap.add(mesh(new THREE.LatheGeometry(v(points), 80), material, 0, order))
  lathe([[0.27, 0], [0.315, 0.01], [0.315, 0.33], [0.27, 0.34]], new THREE.MeshPhysicalMaterial({ color: 0x3a3a3c, metalness: 0.75, roughness: 0.14, clearcoat: 1, envMapIntensity: 1.5 }))
  lathe([[0.3, 0.32], [0.4, 0.325], [0.42, 0.35], [0.42, 0.44], [0.4, 0.465], [0.28, 0.465]], tint(0xe6e6ea, 0.12, 0.8), 3)
  lathe([[0.29, 0.45], [0.29, 0.63], [0.42, 0.635], [0.44, 0.66], [0.44, 0.77], [0.415, 0.8], [0, 0.805]], black)
  cap.position.y = 2.16
  group.add(cap)
  return { group, cap, lift: 1, height: 2.96 }
}

export function makeBottle(name: BottleName, loader: THREE.TextureLoader, anisotropy: number): Bottle {
  return { coffeeno, ravla, signature }[name](loader, anisotropy)
}

/** A photographer's studio: tall soft boxes that give glass and metal something to reflect. */
export function studio(renderer: THREE.WebGLRenderer, warm = 0xffe2b8) {
  const room = new THREE.Scene()
  const box = (color: number, strength: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(warm).multiplyScalar(0.07), side: THREE.BackSide })))
  box(0xffffff, 7, 2.2, 9, -7, 2, 3)
  box(0xffffff, 5, 1.1, 9, 7.4, 2, 2)
  box(warm, 4, 9, 2.6, 0, 9, 1)
  box(warm, 1.5, 3, 2.2, 3.6, 3.4, 9)
  box(warm, 0.5, 9, 3, -1, -2.6, 9)
  box(0xffffff, 3, 1.4, 7, -3.4, 2, -8)
  box(warm, 1.1, 12, 3, 0, -7, 3)
  const generator = new THREE.PMREMGenerator(renderer)
  const map = generator.fromScene(room, 0.012).texture
  generator.dispose()
  room.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } })
  return map
}
