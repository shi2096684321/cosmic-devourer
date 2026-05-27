import { Body } from 'matter-js'
import gameRules from '../../game_rules.js'

const AI_CELL = 300
const STEER_FACTOR = 0.08
const VELOCITY_DAMPING = 0.96
const MIN_SPEED = 0.15
const TARGET_LOCK_MIN = 30
const TARGET_LOCK_MAX = 60

function aiHash(entities) {
  const grid = {}
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i]
    if (!e || !e.position) continue
    if (e.label !== 'robot') continue
    const gx = Math.floor(e.position.x / AI_CELL)
    const gy = Math.floor(e.position.y / AI_CELL)
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const key = `${gx + dx},${gy + dy}`
        if (!grid[key]) grid[key] = []
        grid[key].push(e)
      }
    }
  }
  return grid
}

function cellNeighbors(grid, x, y) {
  const gx = Math.floor(x / AI_CELL)
  const gy = Math.floor(y / AI_CELL)
  const all = []
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const cell = grid[`${gx + dx},${gy + dy}`]
      if (cell) {
        for (const e of cell) all.push(e)
      }
    }
  }
  return all
}

function lerpVelocity(entity, targetVx, targetVy) {
  const v = entity.velocity || { x: 0, y: 0 }
  Body.setVelocity(entity, {
    x: v.x + (targetVx - v.x) * STEER_FACTOR,
    y: v.y + (targetVy - v.y) * STEER_FACTOR
  })
}

function clampSpeed(entity, maxSpeed) {
  const v = entity.velocity || { x: 0, y: 0 }
  const speed = Math.sqrt(v.x * v.x + v.y * v.y)
  if (speed < MIN_SPEED) {
    Body.setVelocity(entity, { x: 0, y: 0 })
    return
  }
  const damping = VELOCITY_DAMPING
  Body.setVelocity(entity, {
    x: v.x * damping,
    y: v.y * damping
  })
}

export function updateEntities(game) {
  if (!game.entities || game.entities.length === 0) return

  const detectionRange = game.aiDetectionRange || gameRules.ai.detectionRange
  const smallThreshold = gameRules.ai.smallSizeThreshold
  const chaseProb = game.aiChaseProbability || gameRules.ai.chaseProbability
  const maxSpeed = game.aiMaxSpeed || gameRules.entities.maxSpeed

  const grid = aiHash(game.entities)
  const now = game._frameCount || 0

  game.entities.forEach(entity => {
    if (entity.label !== 'robot') return

    const ex = entity.position.x
    const ey = entity.position.y
    const radius = entity.circleRadius || 20

    const pdx = ex - game.player.position.x
    const pdy = ey - game.player.position.y
    const playerDist = Math.sqrt(pdx * pdx + pdy * pdy)

    if (radius <= smallThreshold && playerDist < detectionRange) {
      if (Math.random() < chaseProb * 1.5 && playerDist > 0) {
        const speed = randomSpeed(maxSpeed)
        lerpVelocity(entity, (pdx / playerDist) * speed, (pdy / playerDist) * speed)
      } else {
        clampSpeed(entity)
      }
      return
    }

    if (radius > smallThreshold) {
      const neighbors = cellNeighbors(grid, ex, ey)
      updateRobotAI(entity, neighbors, game.player, detectionRange, chaseProb, maxSpeed, now)
      return
    }

    randomWalk(entity, maxSpeed)
  })
}

function randomSpeed(maxSpeed) {
  return Math.random() * (maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
}

function randomWalk(entity, maxSpeed) {
  if (Math.random() < 0.05) {
    const angle = Math.random() * Math.PI * 2
    const speed = randomSpeed(maxSpeed)
    lerpVelocity(entity, Math.cos(angle) * speed, Math.sin(angle) * speed)
  } else {
    clampSpeed(entity)
  }
}

function findLockedTarget(entity, neighbors) {
  if (!entity._aiLock || !entity._aiLock.targetId) return null
  for (let i = 0; i < neighbors.length; i++) {
    const t = neighbors[i]
    if (t && t.id === entity._aiLock.targetId) {
      const ex = entity.position.x
      const ey = entity.position.y
      const tdx = ex - t.position.x
      const tdy = ey - t.position.y
      const tdist = Math.sqrt(tdx * tdx + tdy * tdy)
      return { dx: tdx, dy: tdy, dist: tdist, isThreat: t.circleRadius > (entity.circleRadius || 20) * gameRules.devour.sizeRatio * 1.1 }
    }
  }
  return null
}

function applySteering(entity, target, speed) {
  if (target.dist <= 0) return
  const nx = target.dx / target.dist
  const ny = target.dy / target.dist
  if (target.isThreat) {
    lerpVelocity(entity, nx * speed * 1.3, ny * speed * 1.3)
  } else {
    lerpVelocity(entity, -nx * speed, -ny * speed)
  }
}

function updateRobotAI(entity, neighbors, player, detectionRange, chaseProb, maxSpeed, now) {
  const radius = entity.circleRadius || 20

  if (!entity._aiLock) {
    entity._aiLock = { timer: 0, targetId: null }
  }

  if (entity._aiLock.timer > 0) {
    entity._aiLock.timer--
    const lockedTarget = findLockedTarget(entity, neighbors)
    if (lockedTarget) {
      const speed = randomSpeed(maxSpeed)
      applySteering(entity, lockedTarget, speed)
    } else {
      entity._aiLock.timer = 0
      clampSpeed(entity)
    }
    return
  }

  let closestPrey = null
  let closestThreat = null
  let preyDist = detectionRange
  let threatDist = detectionRange

  for (let i = 0; i < neighbors.length; i++) {
    const target = neighbors[i]
    if (!target || !target.position || target === entity) continue
    if (target.label !== 'robot' && target.label !== 'player') continue

    const ex = entity.position.x
    const ey = entity.position.y
    const tdx = ex - target.position.x
    const tdy = ey - target.position.y
    const tdist = Math.sqrt(tdx * tdx + tdy * tdy)

    if (tdist >= detectionRange) continue

    if (target.circleRadius < radius * gameRules.devour.sizeRatio * 0.9) {
      if (tdist < preyDist) {
        preyDist = tdist
        closestPrey = { entity: target, dx: tdx, dy: tdy, dist: tdist, isThreat: false }
      }
    }
    if (target.circleRadius > radius * gameRules.devour.sizeRatio * 1.1) {
      if (tdist < threatDist) {
        threatDist = tdist
        closestThreat = { entity: target, dx: tdx, dy: tdy, dist: tdist, isThreat: true }
      }
    }
  }

  if (Math.random() < chaseProb) {
    const speed = randomSpeed(maxSpeed)
    const newTargetId = closestThreat ? closestThreat.entity.id : (closestPrey ? closestPrey.entity.id : null)

    if (newTargetId != null && entity._aiLock.targetId !== newTargetId) {
      entity._aiLock.timer = TARGET_LOCK_MIN + Math.floor(Math.random() * (TARGET_LOCK_MAX - TARGET_LOCK_MIN))
      entity._aiLock.targetId = newTargetId
    }

    if (closestThreat) {
      applySteering(entity, closestThreat, speed)
    } else if (closestPrey) {
      applySteering(entity, closestPrey, speed)
    } else {
      clampSpeed(entity)
    }
  } else {
    clampSpeed(entity)
  }
}
