export function setupCanvas(game) {
  applyCanvasSize(game.canvas, game.render)
  window.addEventListener('resize', () => applyCanvasSize(game.canvas, game.render))
}

function applyCanvasSize(canvas, render) {
  const dpr = window.devicePixelRatio || 1
  const w = window.innerWidth
  const h = window.innerHeight

  canvas.width = w * dpr
  canvas.height = h * dpr
  canvas.style.width = w + 'px'
  canvas.style.height = h + 'px'

  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  if (render) {
    render.options.width = w
    render.options.height = h
  }
}
