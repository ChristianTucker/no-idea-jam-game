import { query } from 'bitecs'
import type { World } from '../world'
import type { SceneBridge } from '../../renderer/scene-bridge'

export function renderSyncSystem(world: World, bridge: SceneBridge): void {
  const { Position, Rotation, Renderable, MeshRef } = world.components

  for (const eid of query(world, [Position, Rotation, Renderable, MeshRef])) {
    bridge.ensureMesh(eid, MeshRef.meshType[eid])
    bridge.updateTransform(
      eid,
      Position.x[eid], Position.y[eid], Position.z[eid],
      Rotation.x[eid], Rotation.y[eid], Rotation.z[eid],
    )
  }
}
