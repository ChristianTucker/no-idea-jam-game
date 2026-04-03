import { query } from 'bitecs'
import type { World } from '../world'

export function movementSystem(world: World): void {
  const { Position, Velocity } = world.components

  for (const eid of query(world, [Position, Velocity])) {
    Position.x[eid] += Velocity.x[eid] * world.time.delta
    Position.y[eid] += Velocity.y[eid] * world.time.delta
    Position.z[eid] += Velocity.z[eid] * world.time.delta
  }
}
