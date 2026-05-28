import { Body } from 'matter-js'
import gameRules from '../../game_rules.js'

const AI_CELL = 300
const STEER_FACTOR = 0.15
const VELOCITY_DAMPING = 0.96
const MIN_SPEED = 0.15
const TARGET_LOCK_DURATION_MIN = 0.5
const TARGET_LOCK_DURATION_MAX = 1.0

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

function lerpVelocity(entity, targetVx, targetVy, dt) {
  const v = entity.velocity || { x: 0, y: 0 }
  const factor = 1 - Math.pow(1 - STEER_FACTOR, dt * 60)
  Body.setVelocity(entity, {
    x: v.x + (targetVx - v.x) * factor,
    y: v.y + (targetVy - v.y) * factor
  })
}

function clampSpeed(entity, dt) {
  const v = entity.velocity || { x: 0, y: 0 }
  const speed = Math.sqrt(v.x * v.x + v.y * v.y)
  if (speed < MIN_SPEED) {
    Body.setVelocity(entity, { x: 0, y: 0 })
    return
  }
  const damping = Math.pow(VELOCITY_DAMPING, dt * 60)
  Body.setVelocity(entity, {
    x: v.x * damping,
    y: v.y * damping
  })
}

function getRobotSpeedLimit(cm) {
  const maxCm = gameRules.player.maxRadius * gameRules.devour.radiusToCmFactor
  const maxSpeed = gameRules.movement.playerSpeed
  const minSpeed = gameRules.movement.minPlayerSpeed
  const t = Math.min(1, cm / maxCm)
  return maxSpeed - (maxSpeed - minSpeed) * Math.pow(t, gameRules.movement.speedCurveExponent || 1)
}

function clampRobotVelocity(entity) {
  const cm = entity.CM || 0
  const limit = getRobotSpeedLimit(cm)
  const v = entity.velocity || { x: 0, y: 0 }
  const speed = Math.sqrt(v.x * v.x + v.y * v.y)
  if (speed > limit) {
    const scale = limit / speed
    Body.setVelocity(entity, { x: v.x * scale, y: v.y * scale })
  }
}

export function updateEntities(game) {
  if (!game.entities?.length) return;

  const { detectionRange, smallThreshold, chaseProbability } = {
    detectionRange: game.aiDetectionRange || gameRules.ai.detectionRange,
    smallThreshold: gameRules.ai.smallSizeThreshold,
    chaseProbability: game.aiChaseProbability || gameRules.ai.chaseProbability,
  };

  const grid = aiHash(game.entities);

  game.entities.forEach(entity => {
    if (entity.label !== 'robot') return;

    if (entity._targetSpeed === undefined) {
      initRobotSpeed(entity)
    }

    const { x: ex, y: ey } = entity.position;
    const cm = entity.CM || 0;
    const dx = ex - game.player.position.x;
    const dy = ey - game.player.position.y;
    const playerDist = Math.hypot(dx, dy);

    if (cm <= smallThreshold && playerDist < detectionRange && playerDist > 0) {
      const awayX = -dx, awayY = -dy;
      setVelocityTowards(entity, awayX, awayY, entity._targetSpeed);
      return;
    }

    if (cm > smallThreshold) {
      const neighbors = cellNeighbors(grid, ex, ey);
      updateRobotAI(entity, neighbors, game.player, detectionRange, chaseProbability, game.dt);
      return;
    }

    randomWalk(entity, game.dt);
  });
}

// 辅助：将物体速度设置为指向目标方向，大小为给定速度
function setVelocityTowards(entity, dirX, dirY, speed) {
  const len = Math.hypot(dirX, dirY);
  if (len < 0.001) return;
  const vx = (dirX / len) * speed;
  const vy = (dirY / len) * speed;
  Body.setVelocity(entity, { x: vx, y: vy })
}

export function initRobotSpeed(entity) {
  entity._speedRatio = 0.8 + Math.random() * 0.5
  const limit = getRobotSpeedLimit(entity.CM || 0)
  entity._targetSpeed = Math.min(entity._speedRatio * limit, limit)
}

export function recalcRobotSpeed(entity) {
  const limit = getRobotSpeedLimit(entity.CM || 0)
  entity._targetSpeed = Math.min(entity._speedRatio * limit, limit)
  clampRobotVelocity(entity)
}

function randomWalk(entity, dt) {
  if (Math.random() < 0.10) {
    const angle = Math.random() * Math.PI * 2
    const speed = entity._targetSpeed
    lerpVelocity(entity, Math.cos(angle) * speed, Math.sin(angle) * speed, dt)
  } else {
    clampSpeed(entity, dt)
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
      return { dx: tdx, dy: tdy, dist: tdist, isThreat: t.CM > (entity.CM || 0) * gameRules.devour.sizeRatio * 1.1 }
    }
  }
  return null
}

function applySteering(entity, target, speed, dt) {
  if (target.dist <= 0) return
  const nx = target.dx / target.dist
  const ny = target.dy / target.dist
  if (target.isThreat) {
    const limit = getRobotSpeedLimit(entity.CM || 0)
    const steerSpeed = Math.min(speed * 1.3, limit)
    lerpVelocity(entity, nx * steerSpeed, ny * steerSpeed, dt)
  } else {
    lerpVelocity(entity, -nx * speed, -ny * speed, dt)
  }
}

function updateRobotAI(entity, neighbors, player, detectionRange, chaseProb, dt) {
  const cm = entity.CM || 0
  const targetSpeed = entity._targetSpeed || getRobotSpeedLimit(cm)
  const detectionRangeSq = detectionRange * detectionRange

  if (!entity._aiLock) {
    entity._aiLock = { remainingTime: 0, targetId: null }
  }

  if (entity._aiLock.remainingTime > 0) {
    entity._aiLock.remainingTime -= dt
    const lockedTarget = findLockedTarget(entity, neighbors)
    if (lockedTarget) {
      applySteering(entity, lockedTarget, targetSpeed, dt)
    } else {
      entity._aiLock.remainingTime = 0
      randomWalk(entity, dt)
    }
    return
  }

  let closestPrey = null
  let closestThreat = null
  let preyDistSq = detectionRangeSq
  let threatDistSq = detectionRangeSq

  for (let i = 0; i < neighbors.length; i++) {
    const target = neighbors[i]
    if (!target || !target.position || target === entity) continue
    if (target.label !== 'robot' && target.label !== 'player') continue

    const tdx = entity.position.x - target.position.x
    const tdy = entity.position.y - target.position.y
    const distSq = tdx * tdx + tdy * tdy

    if (distSq >= detectionRangeSq) continue

    if (target.CM < cm * gameRules.devour.sizeRatio * 0.9) {
      if (distSq < preyDistSq) {
        preyDistSq = distSq
        closestPrey = { entity: target, dx: tdx, dy: tdy, dist: Math.sqrt(distSq), isThreat: false }
      }
    }
    if (target.CM > cm * gameRules.devour.sizeRatio * 1.1) {
      if (distSq < threatDistSq) {
        threatDistSq = distSq
        closestThreat = { entity: target, dx: tdx, dy: tdy, dist: Math.sqrt(distSq), isThreat: true }
      }
    }
  }

  if (closestThreat) {
    const newTargetId = closestThreat.entity.id
    if (entity._aiLock.targetId !== newTargetId) {
      entity._aiLock.remainingTime = TARGET_LOCK_DURATION_MIN +
        Math.random() * (TARGET_LOCK_DURATION_MAX - TARGET_LOCK_DURATION_MIN)
      entity._aiLock.targetId = newTargetId
    }
    applySteering(entity, closestThreat, targetSpeed, dt)
  } else if (closestPrey && Math.random() < chaseProb) {
    const newTargetId = closestPrey.entity.id
    if (entity._aiLock.targetId !== newTargetId) {
      entity._aiLock.remainingTime = TARGET_LOCK_DURATION_MIN +
        Math.random() * (TARGET_LOCK_DURATION_MAX - TARGET_LOCK_DURATION_MIN)
      entity._aiLock.targetId = newTargetId
    }
    applySteering(entity, closestPrey, targetSpeed, dt)
  } else {
    randomWalk(entity, dt)
  }
}
