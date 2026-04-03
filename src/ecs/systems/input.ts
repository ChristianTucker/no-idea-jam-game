import { query } from 'bitecs'
import type { World } from '../world'

const keys: Record<string, boolean> = {}

export function initInput(): void {
  window.addEventListener('keydown', (e) => { keys[e.code] = true })
  window.addEventListener('keyup', (e) => { keys[e.code] = false })
}

const SPEED = 5

export function inputSystem(world: World): void {
  const { Velocity, PlayerControlled } = world.components

  for (const eid of query(world, [PlayerControlled, Velocity])) {
    Velocity.x[eid] = 0
    Velocity.z[eid] = 0

    if (keys['KeyW'] || keys['ArrowUp']) Velocity.z[eid] = -SPEED
    if (keys['KeyS'] || keys['ArrowDown']) Velocity.z[eid] = SPEED
    if (keys['KeyA'] || keys['ArrowLeft']) Velocity.x[eid] = -SPEED
    if (keys['KeyD'] || keys['ArrowRight']) Velocity.x[eid] = SPEED
  }
}
