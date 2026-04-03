export function showToast(message: string, durationMs = 3000): void {
  const el = document.createElement('div')
  el.textContent = message
  Object.assign(el.style, {
    position: 'fixed',
    bottom: '20px',
    left: '50%',
    transform: 'translateX(-50%)',
    padding: '8px 16px',
    background: 'rgba(255,255,255,0.12)',
    color: '#fff',
    font: '14px/1.4 system-ui, sans-serif',
    borderRadius: '6px',
    pointerEvents: 'none',
    opacity: '0',
    transition: 'opacity 0.3s',
    zIndex: '9999',
    backdropFilter: 'blur(8px)',
  } satisfies Partial<CSSStyleDeclaration>)

  document.body.appendChild(el)

  // Trigger fade in
  requestAnimationFrame(() => { el.style.opacity = '1' })

  setTimeout(() => {
    el.style.opacity = '0'
    el.addEventListener('transitionend', () => el.remove())
  }, durationMs)
}
