import {
  Scene,
  Mesh,
  BoxGeometry,
  SphereGeometry,
  MeshStandardMaterial,
  type BufferGeometry,
} from 'three'

/**
 * Maps ECS entity IDs to Three.js Mesh instances.
 * This is the ONLY file that bridges ECS and Three.js —
 * keeping them separated enables independent chunking and tree-shaking.
 */
export class SceneBridge {
  private meshes = new Map<number, Mesh>()
  private scene: Scene

  // Shared geometries — created once, reused for all entities of that type
  private geometries: BufferGeometry[] = [
    new BoxGeometry(1, 1, 1),
    new SphereGeometry(0.5, 16, 16),
  ]

  // Shared material — fewer unique materials = fewer draw calls
  private material = new MeshStandardMaterial({ color: 0x44aa88 })

  constructor(scene: Scene) {
    this.scene = scene
  }

  ensureMesh(eid: number, meshType: number): void {
    if (this.meshes.has(eid)) return

    const geometry = this.geometries[meshType] ?? this.geometries[0]
    const mesh = new Mesh(geometry, this.material)
    this.meshes.set(eid, mesh)
    this.scene.add(mesh)
  }

  updateTransform(
    eid: number,
    px: number, py: number, pz: number,
    rx: number, ry: number, rz: number,
  ): void {
    const mesh = this.meshes.get(eid)
    if (!mesh) return
    mesh.position.set(px, py, pz)
    mesh.rotation.set(rx, ry, rz)
  }

  removeMesh(eid: number): void {
    const mesh = this.meshes.get(eid)
    if (!mesh) return
    this.scene.remove(mesh)
    this.meshes.delete(eid)
  }

  dispose(): void {
    for (const geo of this.geometries) geo.dispose()
    this.material.dispose()
    this.meshes.clear()
  }
}
