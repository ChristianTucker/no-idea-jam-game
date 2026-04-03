// Component definitions — Structure of Arrays for cache-friendly iteration.
// These are passed to createWorld() and accessed via world.components.

export const componentDefs = {
  Position: { x: [] as number[], y: [] as number[], z: [] as number[] },
  Velocity: { x: [] as number[], y: [] as number[], z: [] as number[] },
  Rotation: { x: [] as number[], y: [] as number[], z: [] as number[] },
  MeshRef: { meshType: [] as number[] },
  Renderable: {} as Record<string, never>,
  PlayerControlled: {} as Record<string, never>,
}

export type Components = typeof componentDefs
