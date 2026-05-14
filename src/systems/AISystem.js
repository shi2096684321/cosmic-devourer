import { Body } from 'matter-js'
import gameRules from '../../game_rules.js'

export function updateEntities(game) {
  const aiConfig = gameRules.ai
  const detectionRange = aiConfig.detectionRange
  const smallThreshold = aiConfig.smallSizeThreshold
  const chaseProb = aiConfig.chaseProbability

  game.entities.forEach(entity => {
    if (entity.label !== 'entity' && entity.label !== 'predator') return

    const ex = entity.position.x
    const ey = entity.position.y
    const radius = entity.circleRadius || 20

    if (entity.label === 'predator') {
      updatePredatorAI(entity, game.entities, detectionRange, chaseProb)
      return
    }

    const pdx = ex - game.player.position.x
    const pdy = ey - game.player.position.y
    const playerDist = Math.sqrt(pdx * pdx + pdy * pdy)

    if (radius <= smallThreshold && playerDist < detectionRange) {
      if (Math.random() < chaseProb * 1.5 && playerDist > 0) {
        const speed = randomSpeed()
        Body.setVelocity(entity, { x: (pdx / playerDist) * speed, y: (pdy / playerDist) * speed })
      }
      return
    }

    if (radius > smallThreshold) {
      updateMediumAI(entity, game.entities, game.player, detectionRange, chaseProb)
      return
    }

    randomWalk(entity)
  })

  if (game.player) {
    if (game.player.dashCooldown > 0) game.player.dashCooldown--
    if (game.player.attractCooldown > 0) game.player.attractCooldown--
  }
}

function randomSpeed() {
  return Math.random() * (gameRules.entities.maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
}

function randomWalk(entity) {
  if (Math.random() < 0.02) {
    const angle = Math.random() * Math.PI * 2
    const speed = randomSpeed()
    Body.setVelocity(entity, { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed })
  }
}

function updatePredatorAI(entity, entities, detectionRange, chaseProb) {
  const ex = entity.position.x
  const ey = entity.position.y
  const radius = entity.circleRadius || 20

  let closestTarget = null
  let closestDist = detectionRange * 2
  let goRandom = false

  for (let i = 0; i < entities.length; i++) {
    const target = entities[i]
    if (!target || !target.position || target === entity) continue
    if (target.label !== 'entity' && target.label !== 'player') continue

    const tdx = ex - target.position.x
    const tdy = ey - target.position.y
    const tdist = Math.sqrt(tdx * tdx + tdy * tdy)

    if (tdist < closestDist && target.circleRadius < radius * gameRules.devour.sizeRatio) {
      closestDist = tdist
      closestTarget = target
    }
  }

  if (closestTarget && closestDist < detectionRange * 2 && Math.random() < chaseProb * 2) {
    const tdx = ex - closestTarget.position.x
    const tdy = ey - closestTarget.position.y
    const tdist = Math.sqrt(tdx * tdx + tdy * tdy)
    if (tdist > 0) {
      const speed = randomSpeed()
      Body.setVelocity(entity, { x: (-tdx / tdist) * speed, y: (-tdy / tdist) * speed })
    }
  } else if (Math.random() < 0.02) {
    goRandom = true
  }

  if (goRandom) randomWalk(entity)
}

function updateMediumAI(entity, entities, player, detectionRange, chaseProb) {
  const ex = entity.position.x
  const ey = entity.position.y
  const radius = entity.circleRadius || 20

  let closestPrey = null
  let closestThreat = null
  let preyDist = detectionRange
  let threatDist = detectionRange

  for (let i = 0; i < entities.length; i++) {
    const target = entities[i]
    if (!target || !target.position || target === entity) continue
    if (target.label !== 'entity' && target.label !== 'player') continue

    const tdx = ex - target.position.x
    const tdy = ey - target.position.y
    const tdist = Math.sqrt(tdx * tdx + tdy * tdy)

    if (tdist >= detectionRange) continue

    if (target.circleRadius < radius * gameRules.devour.sizeRatio * 0.9) {
      if (tdist < preyDist) {
        preyDist = tdist
        closestPrey = { dx: tdx, dy: tdy, dist: tdist }
      }
    }
    if (target.circleRadius > radius * gameRules.devour.sizeRatio * 1.1) {
      if (tdist < threatDist) {
        threatDist = tdist
        closestThreat = { dx: tdx, dy: tdy, dist: tdist }
      }
    }
  }

  if (Math.random() < chaseProb) {
    const speed = randomSpeed()

    if (closestThreat) {
      const t = closestThreat
      if (t.dist > 0) {
        Body.setVelocity(entity, { x: (t.dx / t.dist) * speed * 1.3, y: (t.dy / t.dist) * speed * 1.3 })
      }
    } else if (closestPrey) {
      const t = closestPrey
      if (t.dist > 0) {
        Body.setVelocity(entity, { x: (-t.dx / t.dist) * speed, y: (-t.dy / t.dist) * speed })
      }
    }
  }
}
