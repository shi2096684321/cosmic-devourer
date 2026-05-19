import { Body } from 'matter-js'
import gameRules from '../../game_rules.js'

export function updateEntities(game) {
  const detectionRange = game.aiDetectionRange || gameRules.ai.detectionRange
  const smallThreshold = gameRules.ai.smallSizeThreshold
  const chaseProb = game.aiChaseProbability || gameRules.ai.chaseProbability
  const maxSpeed = game.aiMaxSpeed || gameRules.entities.maxSpeed
  const pSpeedMult = game.predatorSpeedMult || 1

  game.entities.forEach(entity => {
    if (entity.label !== 'entity' && entity.label !== 'predator') return

    const ex = entity.position.x
    const ey = entity.position.y
    const radius = entity.circleRadius || 20

    if (entity.label === 'predator') {
      updatePredatorAI(entity, game.entities, detectionRange, chaseProb, maxSpeed, pSpeedMult)
      return
    }

    const pdx = ex - game.player.position.x
    const pdy = ey - game.player.position.y
    const playerDist = Math.sqrt(pdx * pdx + pdy * pdy)

    if (radius <= smallThreshold && playerDist < detectionRange) {
      if (Math.random() < chaseProb * 1.5 && playerDist > 0) {
        const speed = randomSpeed(maxSpeed)
        Body.setVelocity(entity, { x: (pdx / playerDist) * speed, y: (pdy / playerDist) * speed })
      }
      return
    }

    if (radius > smallThreshold) {
      updateMediumAI(entity, game.entities, game.player, detectionRange, chaseProb, maxSpeed)
      return
    }

    randomWalk(entity, maxSpeed)
  })
}

function randomSpeed(maxSpeed) {
  return Math.random() * (maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
}

function randomWalk(entity, maxSpeed) {
  if (Math.random() < 0.02) {
    const angle = Math.random() * Math.PI * 2
    const speed = randomSpeed(maxSpeed)
    Body.setVelocity(entity, { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed })
  }
}

function updatePredatorAI(entity, entities, detectionRange, chaseProb, maxSpeed, pSpeedMult) {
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
      const speed = randomSpeed(maxSpeed) * pSpeedMult
      Body.setVelocity(entity, { x: (-tdx / tdist) * speed, y: (-tdy / tdist) * speed })
    }
  } else if (Math.random() < 0.02) {
    goRandom = true
  }

  if (goRandom) randomWalk(entity, maxSpeed)
}

function updateMediumAI(entity, entities, player, detectionRange, chaseProb, maxSpeed) {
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
    const speed = randomSpeed(maxSpeed)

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
