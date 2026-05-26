import { getTierConfig, getTierName, calculateLevel } from '../systems/LevelSystem.js'
import gameRules from '../../game_rules.js'

let stars = null
let evoParticles = []
let wasEvolving = false

const spherizedCache = new Map()

function getSpherizedTexture(img) {
  if (spherizedCache.has(img.src)) return spherizedCache.get(img.src)

  const size = 200
  const half = size / 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  const srcCanvas = document.createElement('canvas')
  srcCanvas.width = img.width
  srcCanvas.height = img.height
  const srcCtx = srcCanvas.getContext('2d')
  srcCtx.drawImage(img, 0, 0)
  const srcData = srcCtx.getImageData(0, 0, img.width, img.height).data

  const imageData = ctx.createImageData(size, size)
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const nx = (px - half) / half
      const ny = (py - half) / half
      const dist2 = nx * nx + ny * ny
      const idx = (py * size + px) * 4

      if (dist2 > 1) continue

      const nz = Math.sqrt(1 - dist2)
      const u = ((Math.atan2(nx, nz) / (Math.PI * 2)) + 0.5) * img.width
      const v = (0.5 - Math.asin(ny) / Math.PI) * img.height

      const sx = ((Math.floor(u) % img.width) + img.width) % img.width
      const sy = Math.min(img.height - 1, Math.max(0, Math.floor(v)))
      const si = (sy * img.width + sx) * 4

      const edgeFade = Math.pow(nz, 1.8)
      imageData.data[idx] = Math.round(srcData[si] * edgeFade)
      imageData.data[idx + 1] = Math.round(srcData[si + 1] * edgeFade)
      imageData.data[idx + 2] = Math.round(srcData[si + 2] * edgeFade)
      imageData.data[idx + 3] = 255
    }
  }

  ctx.putImageData(imageData, 0, 0)
  spherizedCache.set(img.src, canvas)
  return canvas
}

function initEvoParticles(px, py, pr) {
  evoParticles = []
  for (let i = 0; i < 40; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = pr * (0.02 + Math.random() * 0.06)
    const life = 0.3 + Math.random() * 0.7
    const hue = 180 + Math.random() * 60
    evoParticles.push({
      x: px, y: py,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life, maxLife: life,
      size: 1 + Math.random() * 3,
      hue,
      type: 'burst'
    })
  }
  for (let i = 0; i < 12; i++) {
    evoParticles.push({
      angle: (i / 12) * Math.PI * 2,
      orbitR: pr * (0.9 + Math.random() * 1.1),
      orbitSpeed: (0.003 + Math.random() * 0.01) * (Math.random() > 0.5 ? 1 : -1),
      life: 0.7 + Math.random() * 0.3,
      maxLife: 0.7 + Math.random() * 0.3,
      size: 1 + Math.random() * 2,
      hue: 40 + Math.random() * 30,
      type: 'sparkle',
      phase: Math.random() * Math.PI * 2
    })
  }
  for (let i = 0; i < 20; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = pr * (0.01 + Math.random() * 0.03)
    const life = 0.4 + Math.random() * 1.0
    evoParticles.push({
      x: px, y: py,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life, maxLife: life,
      size: 0.5 + Math.random() * 1.5,
      hue: 260 + Math.random() * 40,
      type: 'trail'
    })
  }
}

function updateEvoParticles(px, py, pr, dt) {
  for (let i = evoParticles.length - 1; i >= 0; i--) {
    const p = evoParticles[i]
    p.life -= dt
    if (p.life <= 0) {
      if (p.type === 'burst') {
        const angle = Math.random() * Math.PI * 2
        const speed = pr * (0.02 + Math.random() * 0.06)
        p.x = px; p.y = py
        p.vx = Math.cos(angle) * speed
        p.vy = Math.sin(angle) * speed
        p.life = p.maxLife
        p.hue = 180 + Math.random() * 60
      } else if (p.type === 'sparkle') {
        p.angle = Math.random() * Math.PI * 2
        p.orbitR = pr * (0.9 + Math.random() * 1.1)
        p.life = p.maxLife
        p.phase = Math.random() * Math.PI * 2
      } else if (p.type === 'trail') {
        const angle = Math.random() * Math.PI * 2
        const speed = pr * (0.01 + Math.random() * 0.03)
        p.x = px; p.y = py
        p.vx = Math.cos(angle) * speed
        p.vy = Math.sin(angle) * speed
        p.life = p.maxLife
      }
    }
    if (p.type === 'burst' || p.type === 'trail') {
      p.x += p.vx
      p.y += p.vy
    } else if (p.type === 'sparkle') {
      p.angle += p.orbitSpeed
      p.x = px + Math.cos(p.angle) * p.orbitR
      p.y = py + Math.sin(p.angle) * p.orbitR
    }
  }
}

function renderEvoEffects(game, ctx, px, py, pr) {
  const animTime = Date.now() * 0.001
  const pulseSlow = 0.5 + 0.5 * Math.sin(animTime * 2)
  const pulseFast = 0.5 + 0.5 * Math.sin(animTime * 5)

  const outerR = pr * (2 + pulseSlow * 1.2)
  const grad1 = ctx.createRadialGradient(px, py, pr * 0.2, px, py, outerR)
  grad1.addColorStop(0, 'rgba(255, 255, 255, 0.5)')
  grad1.addColorStop(0.15, `rgba(180, 240, 255, ${0.45 + pulseFast * 0.15})`)
  grad1.addColorStop(0.4, `rgba(20, 160, 255, ${0.3 + pulseSlow * 0.15})`)
  grad1.addColorStop(0.7, `rgba(40, 60, 180, ${0.12 + pulseSlow * 0.08})`)
  grad1.addColorStop(1, 'rgba(10, 20, 80, 0)')
  ctx.beginPath()
  ctx.arc(px, py, outerR, 0, Math.PI * 2)
  ctx.fillStyle = grad1
  ctx.fill()

  const arcCount = 4
  for (let i = 0; i < arcCount; i++) {
    const rotSpeed = (0.8 + i * 0.4) * (i % 2 === 0 ? 1 : -1)
    const startAngle = animTime * rotSpeed + i * Math.PI * 0.5
    const arcLength = Math.PI * (0.4 + 0.25 * Math.sin(animTime * 1.7 + i))
    const arcR = pr * (1.05 + i * 0.12 + pulseSlow * 0.15)
    const alpha = 0.35 + pulseFast * 0.15
    const colors = [
      `rgba(100, 220, 255, ${alpha})`,
      `rgba(60, 180, 255, ${alpha * 0.85})`,
      `rgba(130, 255, 255, ${alpha * 0.7})`,
      `rgba(80, 200, 255, ${alpha * 0.75})`
    ]

    ctx.beginPath()
    ctx.arc(px, py, arcR, startAngle, startAngle + arcLength)
    ctx.strokeStyle = colors[i]
    ctx.lineWidth = 2.5 + pulseFast * 1.5
    ctx.shadowColor = colors[i]
    ctx.shadowBlur = 8 + pulseFast * 6
    ctx.stroke()
    ctx.shadowBlur = 0
  }

  const ringCount = 5
  for (let i = 0; i < ringCount; i++) {
    const ringPhase = (animTime * 0.8 + i * 0.2) % 1
    const ringR = pr * (1.3 + ringPhase * 2.2)
    const ringAlpha = (1 - ringPhase) * (1 - ringPhase) * 0.3
    const hue = 190 + i * 15
    ctx.beginPath()
    ctx.arc(px, py, ringR, 0, Math.PI * 2)
    ctx.strokeStyle = `hsla(${hue}, 100%, 65%, ${ringAlpha})`
    ctx.lineWidth = 1.5 + (1 - ringPhase) * 2
    ctx.shadowColor = `hsla(${hue}, 100%, 65%, ${ringAlpha * 0.6})`
    ctx.shadowBlur = 6
    ctx.stroke()
    ctx.shadowBlur = 0
  }

  evoParticles.forEach(p => {
    const ratio = p.life / p.maxLife
    let alpha, size
    if (p.type === 'burst') {
      alpha = ratio * 0.8
      size = p.size * (0.6 + ratio * 0.4)
    } else if (p.type === 'sparkle') {
      alpha = (0.3 + 0.7 * Math.abs(Math.sin(animTime * 8 + p.phase))) * ratio
      size = p.size * (0.8 + 0.4 * Math.abs(Math.sin(animTime * 12 + p.phase)))
    } else {
      alpha = ratio * 0.5
      size = p.size * ratio
    }
    if (alpha < 0.02) return

    ctx.beginPath()
    ctx.arc(p.x, p.y, size, 0, Math.PI * 2)
    ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${alpha})`
    ctx.shadowColor = `hsla(${p.hue}, 100%, 70%, ${alpha})`
    ctx.shadowBlur = size * 2 + 2
    ctx.fill()
    ctx.shadowBlur = 0
  })

  const vignetteAlpha = 0.03 + pulseSlow * 0.04
  const screenW = window.innerWidth
  const screenH = window.innerHeight
  const vignetteGrad = ctx.createRadialGradient(px, py, pr * 2, px, py, Math.max(screenW, screenH) * 0.7)
  vignetteGrad.addColorStop(0, 'rgba(100, 180, 255, 0)')
  vignetteGrad.addColorStop(1, `rgba(30, 80, 180, ${vignetteAlpha})`)
  ctx.beginPath()
  ctx.rect(0, 0, screenW, screenH)
  ctx.fillStyle = vignetteGrad
  ctx.fill()
}

function renderSpeedBoostEffect(ctx, px, py, pr, t, game) {
  if (!renderImages._speedTrails) renderImages._speedTrails = []
  const trails = renderImages._speedTrails
  const tailCount = 12
  const maxTrailDist = pr * 3

  while (trails.length < tailCount) {
    trails.push({ x: px, y: py, life: 0 })
  }
  while (trails.length > tailCount) {
    trails.shift()
  }

  for (let i = trails.length - 1; i > 0; i--) {
    trails[i] = { ...trails[i - 1], life: (trails.length - i) / trails.length }
  }
  trails[0] = { x: px, y: py, life: 1 }

  for (let i = 1; i < trails.length; i++) {
    const prev = trails[i - 1]
    const cur = trails[i]
    const alpha = cur.life * 0.7
    if (alpha < 0.02) continue

    const sx = prev.x - cur.x
    const sy = prev.y - cur.y
    const segDist = Math.sqrt(sx * sx + sy * sy)
    if (segDist > maxTrailDist) continue

    ctx.beginPath()
    ctx.moveTo(cur.x, cur.y)
    ctx.lineTo(prev.x, prev.y)
    ctx.strokeStyle = `rgba(255, 180, 60, ${alpha})`
    ctx.lineWidth = pr * cur.life * 0.4
    ctx.lineCap = 'round'
    ctx.stroke()

    ctx.strokeStyle = `rgba(255, 255, 200, ${alpha * 0.5})`
    ctx.lineWidth = pr * cur.life * 0.15
    ctx.stroke()
  }

  const glowR = pr * 1.25
  const glowAlpha = 0.08 + 0.04 * Math.sin(t * 8)
  const glowGrad = ctx.createRadialGradient(px, py, pr * 0.85, px, py, glowR)
  glowGrad.addColorStop(0, `rgba(255, 200, 50, ${glowAlpha})`)
  glowGrad.addColorStop(1, 'rgba(255, 100, 20, 0)')
  ctx.beginPath()
  ctx.arc(px, py, glowR, 0, Math.PI * 2)
  ctx.fillStyle = glowGrad
  ctx.fill()
}

function renderBubbleShield(ctx, px, py, pr, game) {
  if (!game.player || !game.player.shieldStartTime) return
  const elapsed = Date.now() - game.player.shieldStartTime
  const duration = gameRules.skills.shield.duration
  const t = elapsed / duration
  const fadeOut = t > 0.75 ? 1 - (t - 0.75) / 0.25 : 1

  const bubbleR = pr * 1.35
  const wobble = Math.sin(elapsed * 0.004) * 3 + Math.sin(elapsed * 0.007 + 1.5) * 2

  const grad = ctx.createRadialGradient(
    px - pr * 0.25, py - pr * 0.25, pr * 0.55,
    px, py, bubbleR + wobble
  )
  grad.addColorStop(0, `rgba(160, 220, 255, ${0.04 * fadeOut})`)
  grad.addColorStop(0.8, `rgba(80, 170, 255, ${0.1 * fadeOut})`)
  grad.addColorStop(0.93, `rgba(140, 220, 255, ${0.2 * fadeOut})`)
  grad.addColorStop(1, `rgba(200, 240, 255, ${0.06 * fadeOut})`)

  ctx.beginPath()
  ctx.arc(px, py, bubbleR + wobble, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()

  ctx.beginPath()
  ctx.arc(px - pr * 0.2, py - pr * 0.25, bubbleR * 0.55 + wobble * 0.3, -Math.PI * 0.7, -Math.PI * 0.15)
  ctx.strokeStyle = `rgba(210, 245, 255, ${0.35 * fadeOut})`
  ctx.lineWidth = 2.5
  ctx.stroke()

  const flickerCount = 10
  for (let i = 0; i < flickerCount; i++) {
    const angle = (elapsed * 0.0025 + i * 0.628) % (Math.PI * 2)
    const bx = px + Math.cos(angle) * (bubbleR + wobble * 0.6)
    const by = py + Math.sin(angle) * (bubbleR + wobble * 0.6)
    const bp = (0.25 + 0.35 * Math.sin(elapsed * 0.008 + i * 2.1)) * fadeOut
    if (bp < 0.05) continue
    ctx.beginPath()
    ctx.arc(bx, by, 1.5 + Math.sin(elapsed * 0.01 + i) * 0.8, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(200, 240, 255, ${bp})`
    ctx.shadowColor = `rgba(180, 230, 255, ${bp * 0.5})`
    ctx.shadowBlur = 3
    ctx.fill()
    ctx.shadowBlur = 0
  }

  ctx.beginPath()
  ctx.arc(px, py, pr, 0, Math.PI * 2)
  ctx.fillStyle = `rgba(140, 200, 255, ${0.04 * fadeOut})`
  ctx.fill()
}

function renderSwallowEffect(ctx, px, py, pr, game) {
  if (!game.lastSwallowTime) return
  const elapsed = Date.now() - game.lastSwallowTime
  const se = gameRules.visualEffects.swallowEffect
  const dur = se.ringDuration
  if (elapsed >= dur) return

  const progress = elapsed / dur
  const alpha = 1 - progress

  const ringR = pr * (1 + progress * 1.8)
  ctx.beginPath()
  ctx.arc(px, py, ringR, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.55})`
  ctx.lineWidth = 2.5 * (1 - progress)
  ctx.shadowColor = `rgba(255, 255, 255, ${alpha * 0.35})`
  ctx.shadowBlur = 10 * alpha
  ctx.stroke()
  ctx.shadowBlur = 0

  if (!renderImages._swallowParticles) renderImages._swallowParticles = []
  const particles = renderImages._swallowParticles

  if (elapsed < 30 && particles.length === 0) {
    for (let i = 0; i < 15; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = pr * (0.03 + Math.random() * 0.07)
      particles.push({
        x: px, y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        hue: 30 + Math.random() * 50,
        size: 1 + Math.random() * 2.5
      })
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.life -= 0.025
    if (p.life <= 0) {
      particles.splice(i, 1)
      continue
    }
    p.x += p.vx
    p.y += p.vy
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2)
    ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${p.life * 0.7})`
    ctx.shadowColor = `hsla(${p.hue}, 100%, 70%, ${p.life * 0.4})`
    ctx.shadowBlur = p.size * 2
    ctx.fill()
    ctx.shadowBlur = 0
  }
}

function renderWheel(game, ctx) {
  if (!game.wheel || !game.wheel.active) return
  const wc = gameRules.wheelControl
  const cx = game.wheel.centerX
  const cy = game.wheel.centerY
  const hx = game.wheel.handleX
  const hy = game.wheel.handleY
  const R = wc.radius
  const hR = wc.handleRadius
  const hasDir = game.wheel.direction.x !== 0 || game.wheel.direction.y !== 0

  ctx.save()

  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.fillStyle = `rgba(20, 30, 60, ${wc.fillAlpha})`
  ctx.fill()

  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(140, 200, 255, ${wc.ringAlpha})`
  ctx.lineWidth = wc.ringWidth
  ctx.shadowColor = `rgba(100, 180, 255, ${wc.ringAlpha * 0.6})`
  ctx.shadowBlur = 12
  ctx.stroke()
  ctx.shadowBlur = 0

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 - Math.PI / 2
    const innerR = R * 0.72
    const outerR = R * 0.82
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR)
    ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR)
    ctx.strokeStyle = `rgba(160, 210, 255, ${wc.ringAlpha * 0.5})`
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  ctx.beginPath()
  ctx.arc(cx, cy, 4, 0, Math.PI * 2)
  ctx.fillStyle = `rgba(255, 255, 255, ${wc.handleAlpha * 0.6})`
  ctx.fill()

  if (hasDir) {
    const dx = hx - cx
    const dy = hy - cy
    const dist = Math.sqrt(dx * dx + dy * dy)
    const ndx = dx / dist
    const ndy = dy / dist
    const innerStart = R * 0.15

    ctx.beginPath()
    ctx.moveTo(cx + ndx * innerStart, cy + ndy * innerStart)
    ctx.lineTo(hx, hy)
    ctx.strokeStyle = `rgba(255, 255, 255, ${wc.arrowAlpha})`
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.shadowColor = `rgba(255, 255, 255, ${wc.arrowAlpha * 0.4})`
    ctx.shadowBlur = 6
    ctx.stroke()
    ctx.shadowBlur = 0
  }

  const handleGrad = ctx.createRadialGradient(
    hx - hR * 0.3, hy - hR * 0.3, hR * 0.1,
    hx, hy, hR
  )
  handleGrad.addColorStop(0, `rgba(255, 255, 255, ${wc.handleAlpha})`)
  handleGrad.addColorStop(0.5, `rgba(180, 220, 255, ${wc.handleAlpha * 0.7})`)
  handleGrad.addColorStop(1, `rgba(80, 160, 240, ${wc.handleAlpha * 0.4})`)
  ctx.beginPath()
  ctx.arc(hx, hy, hR, 0, Math.PI * 2)
  ctx.fillStyle = handleGrad
  ctx.shadowColor = `rgba(140, 200, 255, ${wc.handleAlpha * 0.5})`
  ctx.shadowBlur = 10
  ctx.fill()
  ctx.shadowBlur = 0

  ctx.beginPath()
  ctx.arc(hx, hy, hR, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(255, 255, 255, ${wc.handleAlpha * 0.5})`
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.restore()
}

function renderPlanetAtmosphere(ctx, px, py, pr, time, dangerFactor, breathFactor, sizeRatio) {
  const slowdown = 1 / (1 + sizeRatio * 2)
  const scaledTime = time * slowdown
  const br = pr * breathFactor
  const lightX = px - br * 0.45
  const lightY = py - br * 0.45
  const sphereGrad = ctx.createRadialGradient(lightX, lightY, br * 0.1, px, py, br * 1.02)
  sphereGrad.addColorStop(0, `rgba(${180 + dangerFactor * 75}, ${210 - dangerFactor * 60}, ${255 - dangerFactor * 55}, ${0.12 + dangerFactor * 0.06})`)
  sphereGrad.addColorStop(0.4, `rgba(${80 + dangerFactor * 80}, ${140 - dangerFactor * 60}, ${220 - dangerFactor * 60}, 0.05)`)
  sphereGrad.addColorStop(0.7, `rgba(${20 + dangerFactor * 60}, ${50 - dangerFactor * 20}, ${120 - dangerFactor * 20}, ${0.06 + dangerFactor * 0.04})`)
  sphereGrad.addColorStop(0.9, `rgba(${10 + dangerFactor * 40}, ${25 - dangerFactor * 10}, ${80 - dangerFactor * 10}, ${0.1 + dangerFactor * 0.05})`)
  sphereGrad.addColorStop(1, 'rgba(5, 10, 40, 0)')
  ctx.beginPath()
  ctx.arc(px, py, br, 0, Math.PI * 2)
  ctx.fillStyle = sphereGrad
  ctx.fill()

  const atmosLayers = [
    { count: Math.round(14 * (1 - sizeRatio * 0.6)), rMin: 0.97, rMax: 1.06, speed: 0.35, alpha: 0.14, lwMul: 0.14, hue: 200 },
    { count: Math.round(14 * (1 - sizeRatio * 0.6)), rMin: 1.02, rMax: 1.12, speed: -0.28, alpha: 0.11, lwMul: 0.11, hue: 210 },
    { count: Math.round(10 * (1 - sizeRatio * 0.6)), rMin: 0.93, rMax: 1.04, speed: 0.42, alpha: 0.10, lwMul: 0.16, hue: 190 },
    { count: Math.round(10 * (1 - sizeRatio * 0.6)), rMin: 1.07, rMax: 1.18, speed: -0.22, alpha: 0.08, lwMul: 0.09, hue: 220 },
    { count: Math.round(8 * (1 - sizeRatio * 0.6)), rMin: 0.88, rMax: 1.00, speed: 0.50, alpha: 0.09, lwMul: 0.18, hue: 185 },
    { count: Math.round(8 * (1 - sizeRatio * 0.6)), rMin: 1.12, rMax: 1.25, speed: -0.18, alpha: 0.06, lwMul: 0.07, hue: 230 },
  ]

  for (const layer of atmosLayers) {
    if (layer.count <= 0) continue
    for (let i = 0; i < layer.count; i++) {
      const seed = i * 137.5
      const baseAngle = seed * 0.01745 + scaledTime * layer.speed * slowdown * ((i & 1) ? 1 : -1)
      const arcLen = Math.PI * (0.35 + 0.3 * Math.sin(scaledTime * 0.7 + seed * 3))
      const midR = br * ((layer.rMin + layer.rMax) / 2 + (layer.rMax - layer.rMin) * 0.3 * Math.sin(scaledTime * 0.45 + seed))
      const wobble = br * 0.02 * Math.sin(baseAngle * 3 + scaledTime * 1.3)
      const dist = midR + wobble
      const pulse = 0.5 + 0.5 * Math.sin(scaledTime * 1.1 + seed)
      const alpha = layer.alpha * (0.55 + 0.45 * pulse)
      const lw = br * layer.lwMul * (0.65 + 0.35 * pulse)

      const lightFactor = 0.5 + 0.5 * Math.cos(baseAngle - Math.PI * 0.75)
      const finalAlpha = alpha * (0.55 + 0.45 * lightFactor)

      const hueShift = layer.hue - dangerFactor * 20

      ctx.beginPath()
      ctx.arc(px, py, dist, baseAngle, baseAngle + arcLen)
      ctx.strokeStyle = `hsla(${hueShift}, 80%, 70%, ${finalAlpha})`
      ctx.lineWidth = lw
      ctx.lineCap = 'round'
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(px, py, dist * 0.97, baseAngle + 0.05, baseAngle + arcLen * 0.6)
      ctx.strokeStyle = `hsla(${hueShift + 15}, 60%, 80%, ${finalAlpha * 0.4})`
      ctx.lineWidth = lw * 1.6
      ctx.stroke()
    }
  }

  const vortexCount = Math.max(2, Math.round(6 * (1 - sizeRatio * 0.5)))
  for (let i = 0; i < vortexCount; i++) {
    const vx = px + Math.cos(scaledTime * 0.6 + i * 1.05) * br * 1.15
    const vy = py + Math.sin(scaledTime * 0.6 + i * 1.05) * br * 1.15
    const vr = Math.max(0.02, br * (0.15 + 0.2 * Math.sin(scaledTime * 1.5 + i)))
    const va = 0.06 + 0.04 * Math.sin(scaledTime * 2 + i * 2)
    const vGrad = ctx.createRadialGradient(vx, vy, 0, vx, vy, vr)
    vGrad.addColorStop(0, `rgba(${160 + dangerFactor * 40}, ${200 - dangerFactor * 50}, ${240 - dangerFactor * 40}, ${va})`)
    vGrad.addColorStop(1, 'rgba(120, 170, 220, 0)')
    ctx.beginPath()
    ctx.arc(vx, vy, vr, 0, Math.PI * 2)
    ctx.fillStyle = vGrad
    ctx.fill()
  }

  const haloOuter = br * 1.6
  const haloGrad = ctx.createRadialGradient(
    px - br * 0.35, py - br * 0.35, br * 0.85,
    px, py, haloOuter
  )
  haloGrad.addColorStop(0, 'rgba(200, 225, 255, 0)')
  haloGrad.addColorStop(0.75, 'rgba(140, 190, 240, 0.04)')
  haloGrad.addColorStop(0.88, 'rgba(80, 140, 220, 0.07)')
  haloGrad.addColorStop(0.97, 'rgba(40, 80, 180, 0.04)')
  haloGrad.addColorStop(1, 'rgba(20, 40, 120, 0)')
  ctx.beginPath()
  ctx.arc(px, py, haloOuter, 0, Math.PI * 2)
  ctx.fillStyle = haloGrad
  ctx.fill()

  if (gameRules.visualEffects.edgeGlow.enabled) {
    const eg = gameRules.visualEffects.edgeGlow
    const glowAlpha = eg.baseIntensity + eg.pulseAmplitude * Math.sin(scaledTime * eg.pulseSpeed)
    const glowR = br * (1.08 + 0.06 * Math.sin(scaledTime * 2.5 + 1.5))
    ctx.beginPath()
    ctx.arc(px, py, glowR, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(${140 + dangerFactor * 100}, ${200 - dangerFactor * 100}, ${255 - dangerFactor * 80}, ${glowAlpha + dangerFactor * 0.1})`
    ctx.lineWidth = 3 + 2 * Math.sin(scaledTime * 2.5)
    ctx.shadowColor = `rgba(${120 + dangerFactor * 120}, ${180 - dangerFactor * 100}, ${255 - dangerFactor * 80}, ${(glowAlpha + dangerFactor * 0.1) * 0.7})`
    ctx.shadowBlur = 15 + 10 * Math.sin(scaledTime * 2)
    ctx.stroke()
    ctx.shadowBlur = 0

    if (dangerFactor > 0.1) {
      const warnAlpha = dangerFactor * 0.25
      const warnR = br * (1.2 + dangerFactor * 0.3 + 0.12 * Math.sin(scaledTime * 6))
      const warnGrad = ctx.createRadialGradient(px, py, br * 0.9, px, py, warnR)
      warnGrad.addColorStop(0, 'rgba(255, 60, 30, 0)')
      warnGrad.addColorStop(0.6, `rgba(255, 40, 20, ${warnAlpha * 0.4})`)
      warnGrad.addColorStop(1, 'rgba(255, 20, 0, 0)')
      ctx.beginPath()
      ctx.arc(px, py, warnR, 0, Math.PI * 2)
      ctx.fillStyle = warnGrad
      ctx.fill()
    }
  }

  const orbitParticleCount = Math.max(8, Math.round(50 * (1 - sizeRatio * 0.6)))
  for (let i = 0; i < orbitParticleCount; i++) {
    const seed = i * 277.7
    const speed = (0.4 + (i % 5) * 0.25) * slowdown
    const orbitR = br * (1.08 + (i % 4) * 0.1 + 0.06 * Math.sin(scaledTime * 0.3 + seed))
    const angle = scaledTime * speed * ((i & 1) ? 1 : -1) + seed * 0.01745
    const ox = px + Math.cos(angle) * orbitR
    const oy = py + Math.sin(angle) * orbitR
    const lightF = 0.5 + 0.5 * Math.cos(angle - Math.PI * 0.75)
    const oAlpha = (0.15 + 0.2 * Math.sin(scaledTime * 1.5 + seed)) * lightF * 0.6
    const oSize = Math.max(0.1, 1 + 2 * Math.sin(scaledTime * 2 + seed))
    if (oAlpha < 0.02) continue

    ctx.beginPath()
    ctx.arc(ox, oy, oSize, 0, Math.PI * 2)
    const iceR = 190 + dangerFactor * 50
    const iceG = 225 - dangerFactor * 60
    const iceB = 255 - dangerFactor * 40
    ctx.fillStyle = `rgba(${iceR}, ${iceG}, ${iceB}, ${oAlpha})`
    ctx.shadowColor = `rgba(${iceR - 10}, ${iceG - 5}, ${iceB - 5}, ${oAlpha * 0.7})`
    ctx.shadowBlur = oSize * 1.5 + 1
    ctx.fill()
    ctx.shadowBlur = 0
  }
}

function generateStars() {
  const worldW = gameRules.world.width
  const worldH = gameRules.world.height
  stars = []
  for (let i = 0; i < 800; i++) {
    stars.push({
      x: Math.random() * worldW,
      y: Math.random() * worldH,
      r: Math.random() * 1.5 + 0.5,
      a: Math.random() * 0.6 + 0.4,
      twinkle: Math.random(),
      hue: Math.random() * 360
    })
  }
}

function lerpColor(c1, c2, t) {
  const r1 = parseInt(c1.slice(1, 3), 16)
  const g1 = parseInt(c1.slice(3, 5), 16)
  const b1 = parseInt(c1.slice(5, 7), 16)
  const r2 = parseInt(c2.slice(1, 3), 16)
  const g2 = parseInt(c2.slice(3, 5), 16)
  const b2 = parseInt(c2.slice(5, 7), 16)
  const r = Math.round(r1 + (r2 - r1) * t)
  const g = Math.round(g1 + (g2 - g1) * t)
  const b = Math.round(b1 + (b2 - b1) * t)
  return `rgb(${r}, ${g}, ${b})`
}

function getCurrentVenue(game) {
  const list = gameRules.venues.list
  const idx = Math.min(game.currentVenueIndex || 0, list.length - 1)
  return list[idx]
}

function renderVenueBackground(game, ctx, W, H, cameraX, cameraY) {
  const t = Date.now() * 0.001
  const venue = getCurrentVenue(game)

  let transT = 0
  let prevVenue = null
  if (game.venueTransition) {
    const elapsed = Date.now() - game.venueTransition.startTime
    transT = Math.min(1, elapsed / game.venueTransition.duration)
    if (transT >= 1) {
      game.venueTransition = null
    } else {
      prevVenue = gameRules.venues.list[game.venueTransition.from]
    }
  }

  const bgColor = prevVenue
    ? lerpColor(prevVenue.bgColor, venue.bgColor, transT)
    : venue.bgColor
  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, W, H)

  if (venue.bgImage && game.loadedImages) {
    let bgImg = game.loadedImages[venue.bgImage]
    if (!bgImg) {
      bgImg = new Image()
      bgImg.src = venue.bgImage
      game.loadedImages[venue.bgImage] = bgImg
    }
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      const worldW = gameRules.world.width
      const worldH = gameRules.world.height
      const iw = bgImg.naturalWidth
      const ih = bgImg.naturalHeight
      const sx = (cameraX / worldW) * iw
      const sy = (cameraY / worldH) * ih
      const sw = (W / worldW) * iw
      const sh = (H / worldH) * ih
      ctx.globalAlpha = 0.35
      ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, W, H)
      ctx.globalAlpha = 1
    }
  }

  const worldW = gameRules.world.width
  const worldH = gameRules.world.height

  for (let i = 0; i < 3; i++) {
    const seed = i * 1234.5
    const cx = (worldW * (0.3 + i * 0.2) + Math.sin(t * 0.03 + seed) * 400) - cameraX
    const cy = (worldH * (0.3 + (i % 2) * 0.35) + Math.cos(t * 0.035 + seed) * 300) - cameraY
    if (cx < -300 || cx > W + 300 || cy < -300 || cy > H + 300) continue

    const ni = venue.nebulaIntensity
    const nh = venue.nebulaHue + i * 15
    const slowPulse = 0.5 + 0.5 * Math.sin(t * 0.25 + seed)
    const alpha = ni * (0.6 + 0.4 * slowPulse)
    const r = 600 + 200 * slowPulse

    if (prevVenue) {
      const prevNi = prevVenue.nebulaIntensity
      const prevNh = prevVenue.nebulaHue + i * 15
      const blendNi = prevNi + (ni - prevNi) * transT
      const blendNh = prevNh + (nh - prevNh) * transT
      const blendAlpha = blendNi * (0.6 + 0.4 * slowPulse)
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      grad.addColorStop(0, `hsla(${blendNh}, 60%, 50%, ${blendAlpha * 0.6})`)
      grad.addColorStop(1, `hsla(${blendNh}, 60%, 30%, 0)`)
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fillStyle = grad
      ctx.fill()
    } else {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      grad.addColorStop(0, `hsla(${nh}, 60%, 50%, ${alpha * 0.6})`)
      grad.addColorStop(1, `hsla(${nh}, 60%, 30%, 0)`)
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fillStyle = grad
      ctx.fill()
    }
  }

  if (game.venueTransition && transT < 1) {
    const flashAlpha = Math.sin(transT * Math.PI) * 0.3
    ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`
    ctx.fillRect(0, 0, W, H)
  }
}

function render3DSphere(ctx, x, y, r, t, cfg) {
  if (cfg.shadow && r > 8 && r <= 25) {
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(x + r * 0.15, y + r * 0.3, r * 0.7, r * 0.25, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)'
    ctx.filter = 'blur(3px)'
    ctx.fill()
    ctx.filter = 'none'
    ctx.restore()
  } else if (cfg.shadow && r > 25) {
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(x + r * 0.15, y + r * 0.3, r * 0.7, r * 0.25, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'
    ctx.fill()
    ctx.restore()
  }

  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.clip()

  if (cfg.image) {
    const sphereTex = getSpherizedTexture(cfg.image)
    const texSize = 200
    ctx.drawImage(sphereTex,
      x - r, y - r,
      r * 2, r * 2
    )
  } else {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = cfg.color
    ctx.fill()
  }

  const imgAlpha = cfg.image ? 0.6 : 1
  const lightGrad = ctx.createRadialGradient(
    x - r * 0.35, y - r * 0.35, r * 0.1,
    x + r * 0.3, y + r * 0.35, r * 1.1
  )
  lightGrad.addColorStop(0, `rgba(255, 255, 255, ${0.25 * imgAlpha})`)
  lightGrad.addColorStop(0.3, `rgba(255, 255, 255, ${0.06 * imgAlpha})`)
  lightGrad.addColorStop(0.7, `rgba(0, 0, 0, ${0.15 * imgAlpha})`)
  lightGrad.addColorStop(1, `rgba(0, 0, 0, ${0.4 * imgAlpha})`)
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = lightGrad
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r * 0.96, 0, Math.PI * 2)
  ctx.clip()

  for (let i = 0; i < 3; i++) {
    const bandOffset = (t * 0.4 + i * 2.1) % (Math.PI * 2)
    const bandY = y + Math.sin(bandOffset) * r * 0.5
    const bandAlpha = (0.03 + 0.02 * Math.sin(t * 2 + i * 3)) * imgAlpha
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(x, bandY, r * 1.1, r * 0.22, 0, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = `rgba(255, 255, 255, ${bandAlpha})`
    ctx.fillRect(x - r, bandY - r * 0.22, r * 2, r * 0.44)
    ctx.restore()
  }

  ctx.restore()

  ctx.beginPath()
  ctx.arc(x - r * 0.35, y - r * 0.4, r * 0.18, 0, Math.PI * 2)
  const specGrad = ctx.createRadialGradient(
    x - r * 0.35, y - r * 0.4, 0,
    x - r * 0.35, y - r * 0.4, r * 0.2
  )
  specGrad.addColorStop(0, `rgba(255, 255, 255, ${0.55 * imgAlpha})`)
  specGrad.addColorStop(0.5, `rgba(255, 255, 255, ${0.15 * imgAlpha})`)
  specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = specGrad
  ctx.fill()

  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  const rimGrad = ctx.createRadialGradient(x, y, r * 0.85, x, y, r)
  rimGrad.addColorStop(0, 'rgba(0,0,0,0)')
  rimGrad.addColorStop(0.85, 'rgba(255,255,255,0.04)')
  rimGrad.addColorStop(1, 'rgba(255,255,255,0.12)')
  ctx.strokeStyle = rimGrad
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.restore()
}

export function renderImages(game) {
  const ctx = game.render.context
  const W = window.innerWidth
  const H = window.innerHeight

  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)

  const playerX = game.player ? game.player.position.x : gameRules.world.width / 2
  const playerY = game.player ? game.player.position.y : gameRules.world.height / 2
  const cameraX = playerX - W / 2
  const cameraY = playerY - H / 2

  const now = Date.now() * 0.001

  const ve = gameRules.visualEffects
  let breathFactor = 1
  let sizeRatio = 0
  if (ve.breathing.enabled) {
    const pr = game.player ? game.player.circleRadius : gameRules.player.initialRadius
    const t = Math.min(1, (pr - gameRules.player.initialRadius) / (gameRules.player.maxRadius - gameRules.player.initialRadius))
    sizeRatio = t
    const speed = ve.breathing.speedMin + (ve.breathing.speedMax - ve.breathing.speedMin) * Math.pow(t, ve.breathing.speedExponent || 0.5)
    breathFactor = 1 + ve.breathing.amplitude * Math.sin(now * Math.PI * 2 * speed)
  }

  if (game.lastSwallowTime) {
    const se = ve.swallowEffect
    const selapsed = Date.now() - game.lastSwallowTime
    if (selapsed < se.duration) {
      const seProgress = selapsed / se.duration
      const elastic = se.elasticScale * Math.sin(seProgress * Math.PI * 3) * (1 - seProgress)
      breathFactor += elastic
    }
  }

  let dangerFactor = game._dangerFactor || 0
  if (game._dangerTick == null) game._dangerTick = 0
  game._dangerTick++
  if (game._dangerTick % 4 === 0) {
    dangerFactor = 0
    if (ve.warning.enabled && game.player) {
      const playerR = game.player.circleRadius
      for (const e of game.entities) {
        if (e.label !== 'venueBoss') continue
        const dx = game.player.position.x - e.position.x
        const dy = game.player.position.y - e.position.y
        const d = Math.sqrt(dx * dx + dy * dy)
        if (d < ve.warning.range + playerR) {
          dangerFactor = Math.max(dangerFactor, (1 - d / (ve.warning.range + playerR)) * ve.warning.dangerMaxFactor)
        }
      }
    }
    game._dangerFactor = dangerFactor
  }

  renderVenueBackground(game, ctx, W, H, cameraX, cameraY)

  if (!stars) generateStars()

  const worldW = gameRules.world.width
  const worldH = gameRules.world.height

  const venue = getCurrentVenue(game)

  let transT = 0
  let prevVenue = null
  if (game.venueTransition) {
    const elapsed = Date.now() - game.venueTransition.startTime
    transT = Math.min(1, elapsed / game.venueTransition.duration)
    if (transT < 1) {
      prevVenue = gameRules.venues.list[game.venueTransition.from]
    }
  }

  stars.forEach(s => {
    const sx = s.x - cameraX
    const sy = s.y - cameraY
    if (sx < -2 || sx > W + 2 || sy < -2 || sy > H + 2) return
    const a = s.a * (0.7 + 0.3 * Math.sin(now * 3 + s.twinkle * 100))

    let starHue, starSat, starLight
    if (prevVenue) {
      const spread1 = prevVenue.starHueSpread
      const center1 = prevVenue.starHueCenter
      const spread2 = venue.starHueSpread
      const center2 = venue.starHueCenter
      starHue = (center1 + (s.hue % spread1)) * (1 - transT) + (center2 + (s.hue % spread2)) * transT
      starSat = prevVenue.starSat + (venue.starSat - prevVenue.starSat) * transT
      starLight = prevVenue.starLight + (venue.starLight - prevVenue.starLight) * transT
    } else {
      starHue = venue.starHueCenter + (s.hue % venue.starHueSpread)
      starSat = venue.starSat
      starLight = venue.starLight
    }

    ctx.beginPath()
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2)
    ctx.fillStyle = `hsla(${starHue}, ${starSat}%, ${starLight}%, ${a})`
    ctx.fill()
  })

  game.entities.forEach(e => {
    if (!e.position || !e.circleRadius) return

    const x = e.position.x - cameraX
    const y = e.position.y - cameraY

    if (e.label !== 'player') {
      const margin = 100
      if (x < -margin || x > W + margin || y < -margin || y > H + margin) return
    }

    const isPlayer = e.label === 'player'
    let imagePath
    if (isPlayer && game.activeSkin) {
      imagePath = game.activeSkin.imagePath
    } else {
      const config = getTierConfig(e.CM || 0)
      imagePath = config ? config.imagePath : null
    }
    const useImg = !!imagePath
    const img = useImg ? game.loadedImages[imagePath] : null
    const ok = img && img.complete && img.naturalWidth > 0

    const r = isPlayer ? e.circleRadius * breathFactor : e.circleRadius

    if (e.label !== 'player' && game.player) {
      const pr = game.player.circleRadius
      const borderAlpha = Math.min(0.25, 0.05 + pr / Math.max(e.circleRadius, 1) * 0.04)
      ctx.beginPath()
      ctx.arc(x, y, r + 2, 0, Math.PI * 2)
      ctx.strokeStyle = r < pr ? `rgba(0, 255, 100, ${borderAlpha})` : `rgba(255, 50, 50, ${borderAlpha})`
      ctx.lineWidth = 1.5
      ctx.stroke()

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

    const t = now

    if (isPlayer && ve.movementStretch.enabled && game.moveDirection) {
      const ms = ve.movementStretch
      const dirLen = Math.sqrt(game.moveDirection.x * game.moveDirection.x + game.moveDirection.y * game.moveDirection.y)
      const speedRatio = Math.min(1, dirLen)
      const stretch = 1 + speedRatio * ms.maxStretch
      const angle = Math.atan2(game.moveDirection.y, game.moveDirection.x)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.scale(stretch, 1 / stretch)
      ctx.rotate(-angle)
      ctx.translate(-x, -y)
    }

    if (ok) {
      render3DSphere(ctx, x, y, r, t, {
        shadow: (e.label !== 'player'),
        image: img
      })
    } else {
      const color = (e.render && e.render.fillStyle) || '#ffcc00'
      render3DSphere(ctx, x, y, r, t, {
        shadow: (e.label !== 'player'),
        color
      })
    }

    if (isPlayer && ve.movementStretch.enabled && game.moveDirection) {
      ctx.restore()
    }

    if (e.label === 'venueBoss') {
      ctx.save()
      const glowPulse = 0.6 + 0.4 * Math.sin(now * 0.003)
      const glowR = r * (1.2 + 0.15 * glowPulse)
      const glowGrad = ctx.createRadialGradient(x, y, r * 0.9, x, y, glowR)
      glowGrad.addColorStop(0, 'rgba(255, 80, 0, 0)')
      glowGrad.addColorStop(0.5, `rgba(255, 50, 0, ${0.25 * glowPulse})`)
      glowGrad.addColorStop(1, 'rgba(255, 20, 0, 0)')
      ctx.beginPath()
      ctx.arc(x, y, glowR, 0, Math.PI * 2)
      ctx.fillStyle = glowGrad
      ctx.fill()
      ctx.restore()

      const hpPct = Math.max(0, (e.hp || 0) / (e.maxHp || 1))
      const barW = r * 2
      const barH = Math.max(3, r * 0.15)
      const barY = y - r - 12
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.fillRect(x - barW / 2 - 1, barY - 1, barW + 2, barH + 2)
      ctx.fillStyle = '#ff3300'
      ctx.fillRect(x - barW / 2, barY, barW, barH)
      ctx.fillStyle = hpPct > 0.5 ? '#ffcc00' : hpPct > 0.25 ? '#ff6600' : '#ff2200'
      ctx.fillRect(x - barW / 2, barY, barW * hpPct, barH)
    }
  })

  if (game._bossBullets && game._bossBullets.length > 0) {
    game._bossBullets.forEach(b => {
      const bx = b.x - cameraX
      const by = b.y - cameraY
      ctx.beginPath()
      ctx.arc(bx, by, b.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255, 60, 20, 0.9)`
      ctx.shadowColor = 'rgba(255, 0, 0, 0.6)'
      ctx.shadowBlur = 8
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.beginPath()
      ctx.arc(bx, by, b.r * 1.3, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(255, 100, 50, 0.4)`
      ctx.lineWidth = 1
      ctx.stroke()
    })
  }

  if (game._bullets && game._bullets.length > 0) {
    game._bullets.forEach(b => {
      const bx = b.x - cameraX
      const by = b.y - cameraY
      ctx.beginPath()
      ctx.arc(bx, by, b.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(100, 220, 255, 0.9)`
      ctx.shadowColor = 'rgba(80, 180, 255, 0.7)'
      ctx.shadowBlur = 6
      ctx.fill()
      ctx.shadowBlur = 0
    })
  }

  if (game._bossItems && game._bossItems.length > 0) {
    game._bossItems.forEach(item => {
      const ix = item.x - cameraX
      const iy = item.y - cameraY
      if (ix < -50 || ix > W + 50 || iy < -50 || iy > H + 50) return

      const pulse = item.r + Math.sin(now * 0.006 + item.pulse) * 3
      ctx.beginPath()
      ctx.arc(ix, iy, pulse * 1.5, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255, 215, 0, ${0.15 + Math.sin(now * 0.005 + item.pulse) * 0.08})`
      ctx.fill()

      ctx.beginPath()
      ctx.arc(ix, iy, pulse, 0, Math.PI * 2)
      const itemGrad = ctx.createRadialGradient(ix, iy, 0, ix, iy, pulse)
      itemGrad.addColorStop(0, '#ffd700')
      itemGrad.addColorStop(0.6, '#ff8c00')
      itemGrad.addColorStop(1, '#ff4500')
      ctx.fillStyle = itemGrad
      ctx.fill()

      ctx.fillStyle = '#fff'
      ctx.font = `bold ${pulse * 0.7}px Arial`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('⚡', ix, iy)

      if (game.player) {
        const ddx = game.player.position.x - item.x
        const ddy = game.player.position.y - item.y
        const d = ddx * ddx + ddy * ddy
        const pickR = game.player.circleRadius + pulse
        if (d < pickR * pickR) {
          game._bulletAmmo += item.ammo
          const idx = game._bossItems.indexOf(item)
          if (idx >= 0) game._bossItems.splice(idx, 1)
        }
      }
    })
  }

  if (game._boss && game._bulletAmmo != null) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
    ctx.font = 'bold 14px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(`🔫 子弹: ${game._bulletAmmo}  |  按空格发射`, W / 2, 50)
  }

  if (game.player) {
    renderPlanetAtmosphere(ctx, W / 2, H / 2, game.player.circleRadius, now, dangerFactor, breathFactor, sizeRatio)
    renderSwallowEffect(ctx, W / 2, H / 2, game.player.circleRadius * breathFactor, game)
    if (game.player.shield) {
      renderBubbleShield(ctx, W / 2, H / 2, game.player.circleRadius, game)
    }
    if (game.speedBoostActive) {
      renderSpeedBoostEffect(ctx, W / 2, H / 2, game.player.circleRadius, now, game)
    }
  }

  if (game.player && game.player.evolving) {
    if (!wasEvolving) {
      initEvoParticles(W / 2, H / 2, game.player.circleRadius)
    }
    const dt = Math.min(0.1, now - (renderImages._lastEvoTime || now))
    renderImages._lastEvoTime = now
    updateEvoParticles(W / 2, H / 2, game.player.circleRadius, dt)
    renderEvoEffects(game, ctx, W / 2, H / 2, game.player.circleRadius)

    const elapsed = Date.now() - game.player.evolutionStartTime
    const dur = gameRules.player.evolutionDuration
    const progress = Math.min(1, elapsed / dur)
    const fadeIn = Math.min(1, progress / 0.15)
    const fadeOut = progress > 0.7 ? 1 - (progress - 0.7) / 0.3 : 1
    const textAlpha = fadeIn * fadeOut
    const evoPulse = 0.5 + 0.5 * Math.sin(now * 2)

    ctx.fillStyle = `rgba(0, 0, 20, ${textAlpha * 0.3})`
    ctx.fillRect(0, 0, W, H)

    const cx = W / 2
    const cy = H / 2
    const tierName = getTierName(game.player.CM)
    const level = calculateLevel(game.player.CM)

    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    ctx.font = `bold ${36 + 8 * evoPulse}px sans-serif`
    ctx.fillStyle = `rgba(255, 220, 100, ${textAlpha})`
    ctx.shadowColor = `rgba(255, 200, 50, ${textAlpha * 0.8})`
    ctx.shadowBlur = 20
    ctx.fillText('等级提升!', cx, cy - 50)

    ctx.font = `bold ${24 + 4 * evoPulse}px sans-serif`
    ctx.fillStyle = `rgba(255, 255, 255, ${textAlpha * 0.9})`
    ctx.shadowColor = `rgba(100, 200, 255, ${textAlpha * 0.6})`
    ctx.shadowBlur = 15
    ctx.fillText(`Lv.${level}  ${tierName}`, cx, cy + 5)

    ctx.shadowBlur = 0
    ctx.restore()
  }
  wasEvolving = game.player ? game.player.evolving : false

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
      const ex = cx + dx * nd * pr * 2.5
      const ey = cy + dy * nd * pr * 2.5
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

  renderWheel(game, ctx)

  ctx.restore()
}
