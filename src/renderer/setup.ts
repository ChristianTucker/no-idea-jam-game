import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Color,
  DirectionalLight,
  AmbientLight,
} from 'three'

export interface RenderContext {
  renderer: WebGLRenderer
  scene: Scene
  camera: PerspectiveCamera
}

export function createRenderContext(canvas: HTMLCanvasElement): RenderContext {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  })

  // Cap at 2x — 3x displays cost 2.25x GPU fill rate with no visible benefit
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(window.innerWidth, window.innerHeight)

  const scene = new Scene()
  scene.background = new Color(0x111111)

  const camera = new PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000,
  )
  camera.position.set(0, 5, 10)
  camera.lookAt(0, 0, 0)

  const dirLight = new DirectionalLight(0xffffff, 1)
  dirLight.position.set(5, 10, 5)
  scene.add(dirLight)

  const ambLight = new AmbientLight(0x404040, 0.5)
  scene.add(ambLight)

  return { renderer, scene, camera }
}

export function handleResize(ctx: RenderContext): void {
  ctx.camera.aspect = window.innerWidth / window.innerHeight
  ctx.camera.updateProjectionMatrix()
  ctx.renderer.setSize(window.innerWidth, window.innerHeight)
}
