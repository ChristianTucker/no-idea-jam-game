import { createRenderContext, handleResize } from './renderer/setup'
import { SceneBridge } from './renderer/scene-bridge'
import { initWorld, spawnPlayer } from './ecs/world'
import { movementSystem } from './ecs/systems/movement'
import { inputSystem, initInput } from './ecs/systems/input'
import { renderSyncSystem } from './ecs/systems/render'
import { connect } from './net/transport'
import { showToast } from './ui/toast'

// Remove loading indicator
document.getElementById('loading')?.remove()

// Grab canvas from DOM (already in HTML — no JS DOM creation needed)
const canvas = document.getElementById('game') as HTMLCanvasElement

// Initialize Three.js
const ctx = createRenderContext(canvas)

// Initialize ECS
const world = initWorld()
const bridge = new SceneBridge(ctx.scene)

// Spawn player
spawnPlayer(world)

// Input
initInput()

// Resize handler
window.addEventListener('resize', () => handleResize(ctx))

// Game loop
function gameLoop(): void {
  const now = performance.now()
  const delta = now - world.time.then
  world.time.delta = delta / 1000 // seconds
  world.time.elapsed += delta
  world.time.then = now

  // ECS systems
  inputSystem(world)
  movementSystem(world)
  renderSyncSystem(world, bridge)

  // Render
  ctx.renderer.render(ctx.scene, ctx.camera)

  requestAnimationFrame(gameLoop)
}

requestAnimationFrame(gameLoop)

// Connect to server in background — does not block rendering
connect().then((transport) => {
  showToast(`Connected via ${transport.type}`)
  transport.onClose = () => showToast('Disconnected from server')
}).catch(() => {
  showToast('Failed to connect to server')
})
