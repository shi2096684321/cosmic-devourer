import { Body } from 'matter-js'
import gameRules from '../../game_rules.js'

const AI_CELL = 300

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

export function updateEntities(game) {
  if (!game.entities || game.entities.length === 0) return

  if (!game.entities || game.entities.length === 0) return

  const detectionRange = game.aiDetectionRange || gameRules.ai.detectionRange
  const smallThreshold = gameRules.ai.smallSizeThreshold
  const chaseProb = game.aiChaseProbability || gameRules.ai.chaseProbability
  const maxSpeed = game.aiMaxSpeed || gameRules.entities.maxSpeed

  const grid = aiHash(game.entities)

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
        Body.setVelocity(entity, { x: (pdx / playerDist) * speed, y: (pdy / playerDist) * speed })
      }
      return
    }

    if (radius > smallThreshold) {
      const neighbors = cellNeighbors(grid, ex, ey)
      updateRobotAI(entity, neighbors, game.player, detectionRange, chaseProb, maxSpeed)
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

function updateRobotAI(entity, neighbors, player, detectionRange, chaseProb, maxSpeed) {
  const ex = entity.position.x
  const ey = entity.position.y
  const radius = entity.circleRadius || 20

  let closestPrey = null
  let closestThreat = null
  let preyDist = detectionRange
  let threatDist = detectionRange

  for (let i = 0; i < neighbors.length; i++) {
    const target = neighbors[i]
    if (!target || !target.position || target === entity) continue
    if (target.label !== 'robot' && target.label !== 'player') continue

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
