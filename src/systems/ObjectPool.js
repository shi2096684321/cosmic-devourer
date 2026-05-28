import { Bodies, Body, World } from 'matter-js'
import gameRules from '../../game_rules.js'

const MAX_POOL_SIZE = 300
const pool = []

export function poolSize() {
  return pool.length
}

export function acquireFromPool(engine, entities, opts) {
  const { x, y, radius, CM, label, render, collisionFilter } = opts

  let body
  if (pool.length > 0) {
    body = pool.pop()
    Body.setPosition(body, { x, y })
    Body.setVelocity(body, { x: 0, y: 0 })
    Body.setAngle(body, 0)
    Body.setAngularVelocity(body, 0)
    Body.scale(body, radius / (body.circleRadius || 1), radius / (body.circleRadius || 1))

    body.label = label
    body.CM = CM
    body.circleRadius = radius
    body.render = render
    body.collisionFilter = collisionFilter
    body.bossHp = undefined
    body.bossMaxHp = undefined
    body.bossTier = undefined
    body.bossName = undefined
    body.bossImage = undefined
    body.damageFlash = undefined
    body.hp = undefined
    body.isInvincible = false
    body._speedRatio = undefined
    body._targetSpeed = undefined
    body._aiLock = undefined
    body._cachedSpeed = undefined

    World.add(engine.world, body)
  } else {
    body = Bodies.circle(x, y, radius, {
      label,
      CM,
      render,
      collisionFilter
    })
    World.add(engine.world, body)
  }

  body.circleRadius = radius
  entities.push(body)
  return body
}

export function releaseToPool(engine, entities, body) {
  if (!body || body.label === 'player') return

  try {
    World.remove(engine.world, body)
  } catch (_) {
  }

  const idx = entities.indexOf(body)
  if (idx > -1) entities.splice(idx, 1)

  Body.setVelocity(body, { x: 0, y: 0 })
  Body.setAngularVelocity(body, 0)

  if (pool.length < MAX_POOL_SIZE) {
    pool.push(body)
  }
}

export function releaseAllToPool(engine, entities) {
  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i]
    if (e.label === 'player') continue
    try {
      World.remove(engine.world, e)
    } catch (_) {
    }
    entities.splice(i, 1)

    Body.setVelocity(e, { x: 0, y: 0 })
    Body.setAngularVelocity(e, 0)

    if (pool.length < MAX_POOL_SIZE) {
      pool.push(e)
    }
  }
}

export function clearPool() {
  pool.length = 0
}
