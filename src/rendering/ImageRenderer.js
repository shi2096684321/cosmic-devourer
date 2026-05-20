import { getTierConfig, getTierName, calculateLevel } from '../systems/LevelSystem.js'
import gameRules from '../../game_rules.js'

let stars = null
let evoParticles = []
let wasEvolving = false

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
  const boostRatio = 1
  const auraR = pr * (1.4 + 0.12 * Math.sin(t * 12))
  const auraAlpha = 0.15 + 0.06 * Math.sin(t * 10)
  const auraGrad = ctx.createRadialGradient(px, py, pr * 0.8, px, py, auraR)
  auraGrad.addColorStop(0, `rgba(255, 180, 30, ${auraAlpha * 0.6})`)
  auraGrad.addColorStop(0.5, `rgba(255, 120, 10, ${auraAlpha * 0.35})`)
  auraGrad.addColorStop(1, 'rgba(255, 60, 0, 0)')
  ctx.beginPath()
  ctx.arc(px, py, auraR, 0, Math.PI * 2)
  ctx.fillStyle = auraGrad
  ctx.fill()

  if (!renderImages._speedTrails) renderImages._speedTrails = []
  const trails = renderImages._speedTrails
  const tailCount = 14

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
    const tr = trails[i]
    const trAlpha = tr.life * 0.45 * boostRatio
    if (trAlpha < 0.01) continue
    const trSize = pr * (0.5 - i * 0.025)
    ctx.beginPath()
    ctx.arc(tr.x, tr.y, trSize, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(255, 140, 20, ${trAlpha})`
    ctx.shadowColor = `rgba(255, 100, 10, ${trAlpha * 0.5})`
    ctx.shadowBlur = trSize * 1.5
    ctx.fill()
    ctx.shadowBlur = 0
  }

  const streakCount = 6
  for (let i = 0; i < streakCount; i++) {
    const angle = t * 3 + i * 1.05
    const streakAlpha = 0.08 + 0.04 * Math.sin(t * 8 + i)
    ctx.beginPath()
    ctx.arc(px, py, pr * (1.1 + (i % 3) * 0.15), angle, angle + 0.35)
    ctx.strokeStyle = `rgba(255, 200, 50, ${streakAlpha})`
    ctx.lineWidth = 2 + Math.sin(t * 5 + i)
    ctx.lineCap = 'round'
    ctx.stroke()
  }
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

function renderPlanetAtmosphere(ctx, px, py, pr, time) {
  const lightX = px - pr * 0.45
  const lightY = py - pr * 0.45
  const sphereGrad = ctx.createRadialGradient(lightX, lightY, pr * 0.1, px, py, pr * 1.02)
  sphereGrad.addColorStop(0, 'rgba(180, 210, 255, 0.12)')
  sphereGrad.addColorStop(0.4, 'rgba(80, 140, 220, 0.05)')
  sphereGrad.addColorStop(0.7, 'rgba(20, 50, 120, 0.06)')
  sphereGrad.addColorStop(0.9, 'rgba(10, 25, 80, 0.1)')
  sphereGrad.addColorStop(1, 'rgba(5, 10, 40, 0)')
  ctx.beginPath()
  ctx.arc(px, py, pr, 0, Math.PI * 2)
  ctx.fillStyle = sphereGrad
  ctx.fill()

  const atmosLayers = [
    { count: 14, rMin: 0.97, rMax: 1.06, speed: 0.35, alpha: 0.14, lwMul: 0.14, hue: 200 },
    { count: 14, rMin: 1.02, rMax: 1.12, speed: -0.28, alpha: 0.11, lwMul: 0.11, hue: 210 },
    { count: 10, rMin: 0.93, rMax: 1.04, speed: 0.42, alpha: 0.10, lwMul: 0.16, hue: 190 },
    { count: 10, rMin: 1.07, rMax: 1.18, speed: -0.22, alpha: 0.08, lwMul: 0.09, hue: 220 },
    { count: 8,  rMin: 0.88, rMax: 1.00, speed: 0.50, alpha: 0.09, lwMul: 0.18, hue: 185 },
    { count: 8,  rMin: 1.12, rMax: 1.25, speed: -0.18, alpha: 0.06, lwMul: 0.07, hue: 230 },
  ]

  for (const layer of atmosLayers) {
    for (let i = 0; i < layer.count; i++) {
      const seed = i * 137.5
      const baseAngle = seed * 0.01745 + time * layer.speed * ((i & 1) ? 1 : -1)
      const arcLen = Math.PI * (0.35 + 0.3 * Math.sin(time * 0.7 + seed * 3))
      const midR = pr * ((layer.rMin + layer.rMax) / 2 + (layer.rMax - layer.rMin) * 0.3 * Math.sin(time * 0.45 + seed))
      const wobble = pr * 0.02 * Math.sin(baseAngle * 3 + time * 1.3)
      const dist = midR + wobble
      const pulse = 0.5 + 0.5 * Math.sin(time * 1.1 + seed)
      const alpha = layer.alpha * (0.55 + 0.45 * pulse)
      const lw = pr * layer.lwMul * (0.65 + 0.35 * pulse)

      const lightFactor = 0.5 + 0.5 * Math.cos(baseAngle - Math.PI * 0.75)
      const finalAlpha = alpha * (0.55 + 0.45 * lightFactor)

      ctx.beginPath()
      ctx.arc(px, py, dist, baseAngle, baseAngle + arcLen)
      ctx.strokeStyle = `hsla(${layer.hue}, 80%, 70%, ${finalAlpha})`
      ctx.lineWidth = lw
      ctx.lineCap = 'round'
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(px, py, dist * 0.97, baseAngle + 0.05, baseAngle + arcLen * 0.6)
      ctx.strokeStyle = `hsla(${layer.hue + 15}, 60%, 80%, ${finalAlpha * 0.4})`
      ctx.lineWidth = lw * 1.6
      ctx.stroke()
    }
  }

  const vortexCount = 6
  for (let i = 0; i < vortexCount; i++) {
    const vx = px + Math.cos(time * 0.6 + i * 1.05) * pr * 1.15
    const vy = py + Math.sin(time * 0.6 + i * 1.05) * pr * 1.15
    const vr = Math.max(0.02, pr * (0.15 + 0.2 * Math.sin(time * 1.5 + i)))
    const va = 0.06 + 0.04 * Math.sin(time * 2 + i * 2)
    const vGrad = ctx.createRadialGradient(vx, vy, 0, vx, vy, vr)
    vGrad.addColorStop(0, `rgba(160, 200, 240, ${va})`)
    vGrad.addColorStop(1, 'rgba(120, 170, 220, 0)')
    ctx.beginPath()
    ctx.arc(vx, vy, vr, 0, Math.PI * 2)
    ctx.fillStyle = vGrad
    ctx.fill()
  }

  const haloOuter = pr * 1.6
  const haloGrad = ctx.createRadialGradient(
    px - pr * 0.35, py - pr * 0.35, pr * 0.85,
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

  const orbitParticleCount = 50
  for (let i = 0; i < orbitParticleCount; i++) {
    const seed = i * 277.7
    const speed = 0.4 + (i % 5) * 0.25
    const orbitR = pr * (1.08 + (i % 4) * 0.1 + 0.06 * Math.sin(time * 0.3 + seed))
    const angle = time * speed * ((i & 1) ? 1 : -1) + seed * 0.01745
    const ox = px + Math.cos(angle) * orbitR
    const oy = py + Math.sin(angle) * orbitR
    const lightF = 0.5 + 0.5 * Math.cos(angle - Math.PI * 0.75)
    const oAlpha = (0.15 + 0.2 * Math.sin(time * 1.5 + seed)) * lightF * 0.6
    const oSize = Math.max(0.1, 1 + 2 * Math.sin(time * 2 + seed))
    if (oAlpha < 0.02) continue

    ctx.beginPath()
    ctx.arc(ox, oy, oSize, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(190, 225, 255, ${oAlpha})`
    ctx.shadowColor = `rgba(180, 220, 255, ${oAlpha * 0.7})`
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
  if (cfg.shadow && r > 8) {
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(x + r * 0.15, y + r * 0.3, r * 0.7, r * 0.25, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)'
    ctx.filter = 'blur(3px)'
    ctx.fill()
    ctx.filter = 'none'
    ctx.restore()
  }

  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.clip()

  if (cfg.image) {
    const s = r * 2 / Math.min(cfg.imgW, cfg.imgH)
    ctx.drawImage(cfg.image, x - cfg.imgW * s / 2, y - cfg.imgH * s / 2, cfg.imgW * s, cfg.imgH * s)
  } else {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = cfg.color
    ctx.fill()
  }

  const lightGrad = ctx.createRadialGradient(
    x - r * 0.35, y - r * 0.35, r * 0.1,
    x + r * 0.3, y + r * 0.35, r * 1.1
  )
  lightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.25)')
  lightGrad.addColorStop(0.3, 'rgba(255, 255, 255, 0.06)')
  lightGrad.addColorStop(0.7, 'rgba(0, 0, 0, 0.15)')
  lightGrad.addColorStop(1, 'rgba(0, 0, 0, 0.4)')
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
    const bandAlpha = 0.03 + 0.02 * Math.sin(t * 2 + i * 3)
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
  specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.55)')
  specGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.15)')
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

    const config = getTierConfig(e.CM || 0)
    const useImg = config && config.useImage
    const img = useImg ? game.loadedImages[config.imagePath] : null
    const ok = img && img.complete && img.naturalWidth > 0

    const x = e.position.x - cameraX
    const y = e.position.y - cameraY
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

    const t = now

    if (ok) {
      render3DSphere(ctx, x, y, r, t, {
        shadow: (e.label !== 'player'),
        image: img,
        imgW: config.imageWidth,
        imgH: config.imageHeight
      })
    } else {
      const color = (e.render && e.render.fillStyle) || '#ffcc00'
      render3DSphere(ctx, x, y, r, t, {
        shadow: (e.label !== 'player'),
        color
      })
    }
  })

  if (game.player) {
    renderPlanetAtmosphere(ctx, W / 2, H / 2, game.player.circleRadius, now)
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

  ctx.restore()
}
