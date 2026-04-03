import { createWorld, addEntity, addComponent } from 'bitecs'
import { componentDefs } from './components'

export function initWorld() {
  const world = createWorld({
    components: componentDefs,
    time: {
      delta: 0,
      elapsed: 0,
      then: performance.now(),
    },
  })
  return world
}

export type World = ReturnType<typeof initWorld>

export function spawnPlayer(world: World): number {
  const { Position, Velocity, Rotation, Renderable, MeshRef, PlayerControlled } = world.components

  const eid = addEntity(world)
  addComponent(world, eid, Position)
  addComponent(world, eid, Velocity)
  addComponent(world, eid, Rotation)
  addComponent(world, eid, Renderable)
  addComponent(world, eid, MeshRef)
  addComponent(world, eid, PlayerControlled)

  Position.x[eid] = 0
  Position.y[eid] = 1
  Position.z[eid] = 0

  MeshRef.meshType[eid] = 0 // cube

  return eid
}
