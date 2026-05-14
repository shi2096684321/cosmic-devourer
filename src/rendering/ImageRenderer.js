import { getTierConfig, getTierName } from '../systems/LevelSystem.js'

let stars = null

function generateStars() {
  stars = []
  for (let i = 0; i < 400; i++) {
    stars.push({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.5 + 0.5,
      a: Math.random() * 0.6 + 0.4,
      twinkle: Math.random()
    })
  }
}

export function renderImages(game) {
  const ctx = game.render.context
  const W = window.innerWidth
  const H = window.innerHeight

  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#000011'
  ctx.fillRect(0, 0, W, H)

  if (!stars) generateStars()

  const t = Date.now() * 0.001
  const offX = game.starOffsetX || 0
  const offY = game.starOffsetY || 0
  stars.forEach(s => {
    const a = s.a * (0.7 + 0.3 * Math.sin(t * 3 + s.twinkle * 100))
    const sx = ((s.x * W + offX) % W + W) % W
    const sy = ((s.y * H + offY) % H + H) % H
    ctx.beginPath()
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(255, 255, 255, ${a})`
    ctx.fill()
  })

  game.entities.forEach(e => {
    if (!e.position || !e.circleRadius) return

    const config = getTierConfig(e.CM || 0)
    const useImg = config && config.useImage
    const img = useImg ? game.loadedImages[config.imagePath] : null
    const ok = img && img.complete

    const x = e.position.x
    const y = e.position.y
    const r = e.circleRadius

    if (e.label !== 'player' && game.player) {
      const bw = 3
      const pr = game.player.circleRadius
      ctx.beginPath()
      ctx.arc(x, y, r + 4 + bw, 0, Math.PI * 2)
      ctx.arc(x, y, r + 4, 0, Math.PI * 2, true)
      ctx.fillStyle = r < pr ? '#00ff64' : '#ff3232'
      ctx.fill()

      if (r > 15) {
        const name = getTierName(e.CM || 0)
        ctx.save()
        ctx.font = `${Math.max(10, r * 0.6)}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'bottom'
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
        ctx.fillText(name, x, y - r - 8)
        ctx.restore()
      }
    }

    if (ok) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.clip()
      const s = r * 2 / Math.min(config.imageWidth, config.imageHeight)
      ctx.drawImage(img, x - config.imageWidth * s / 2, y - config.imageHeight * s / 2, config.imageWidth * s, config.imageHeight * s)
      ctx.restore()
    } else {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = (e.render && e.render.fillStyle) || '#ffcc00'
      ctx.fill()
    }
  })

  if (game.moveDirection && game.player) {
    const cx = W / 2
    const cy = H / 2
    const pr = game.player.circleRadius
    const dx = game.moveDirection.x
    const dy = game.moveDirection.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist > 0) {
      const nd = 1 / dist
      const sx = cx + dx * nd * pr
      const sy = cy + dy * nd * pr
      const ex = sx + dx * nd * pr * 1.5
      const ey = sy + dy * nd * pr * 1.5
      const aw = 8
      ctx.save()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.lineTo(ex, ey)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(ex, ey)
      ctx.lineTo(ex - dx * nd * aw - dy * nd * aw, ey - dy * nd * aw + dx * nd * aw)
      ctx.lineTo(ex - dx * nd * aw + dy * nd * aw, ey - dy * nd * aw - dx * nd * aw)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
  }

  ctx.restore()
}
