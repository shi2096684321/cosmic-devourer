import { Body } from 'matter-js'
import Matter from 'matter-js'
import gameRules from '../../game_rules.js'
import { calculateLevel, cmToRadius } from '../systems/LevelSystem.js'
import { acquireFromPool, releaseAllToPool } from '../systems/ObjectPool.js'

function getViewportMinDist() {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const viewHalfDiag = Math.sqrt(vw * vw + vh * vh) / 2
  return viewHalfDiag + gameRules.entities.viewportMargin
}

export function getSpawnPosition(player) {
  const worldW = gameRules.world.width
  const worldH = gameRules.world.height
  const angle = Math.random() * Math.PI * 2
  const minDist = Math.min(getViewportMinDist(), worldW * 0.5)
  const maxDist = worldW * 0.7
  const range = Math.max(200, maxDist - minDist)
  const distance = minDist + Math.random() * range
  const cx = player ? player.position.x : worldW / 2
  const cy = player ? player.position.y : worldH / 2
  const x = cx + Math.cos(angle) * distance
  const y = cy + Math.sin(angle) * distance
  return {
    x: Math.max(20, Math.min(worldW - 20, x)),
    y: Math.max(20, Math.min(worldH - 20, y))
  }
}

export function getSpawnSize(player, venue, level) {
  level = level || 1
export function getSpawnSize(player, venue, level) {
  level = level || 1
  const playerRadius = player ? player.circleRadius : gameRules.player.initialRadius
  const minSize = gameRules.entities.minSize
  const maxSize = gameRules.entities.maxSize
  const baseEdibleRatio = gameRules.entities.edibleRatio || 0.45
  const levelBias = Math.min(gameRules.entities.maxBigBias || 0.6, (level - 1) * (gameRules.entities.levelBigBias || 0.04))
  const edibleRatio = baseEdibleRatio - levelBias
  const baseEdibleRatio = gameRules.entities.edibleRatio || 0.45
  const levelBias = Math.min(gameRules.entities.maxBigBias || 0.6, (level - 1) * (gameRules.entities.levelBigBias || 0.04))
  const edibleRatio = baseEdibleRatio - levelBias

  let capMaxSize = maxSize
  if (venue) {
    const maxEntityCm = venue.entityCmMax
    const maxFromCm = maxEntityCm * gameRules.devour.cmToRadiusFactor
    capMaxSize = Math.min(maxSize, maxFromCm)
  }

  if (Math.random() < edibleRatio) {
    return Math.max(minSize, playerRadius * (0.1 + Math.random() * 0.3))
    return Math.max(minSize, playerRadius * (0.1 + Math.random() * 0.3))
  } else {
    return Math.max(minSize, Math.min(capMaxSize, playerRadius * (0.7 + Math.random() * 0.6)))
    return Math.max(minSize, Math.min(capMaxSize, playerRadius * (0.7 + Math.random() * 0.6)))
  }
}

function getTotalCmForLevel(targetLevel) {
  let total = 0
  for (let l = 1; l < targetLevel; l++) {
    total += gameRules.levels.initialCmPerLevel + (l - 1) * gameRules.levels.cmPerLevelGrowth
  }
  return total
}

function getPredatorCM(player) {
  const playerLevel = player ? calculateLevel(player.CM || 0) : 1
  const minLevel = Math.max(2, playerLevel + 1)
  const maxLevel = Math.max(minLevel, playerLevel + 3)
  const targetLevel = minLevel + Math.floor(Math.random() * (maxLevel - minLevel + 1))

  const cmMin = getTotalCmForLevel(targetLevel)
  const cmMax = cmMin + gameRules.levels.initialCmPerLevel + (targetLevel - 1) * gameRules.levels.cmPerLevelGrowth - 1
  const cm = cmMin + Math.floor(Math.random() * Math.max(1, cmMax - cmMin + 1))

  const minR = gameRules.entities.minPredatorSize || 10
  const maxR = gameRules.entities.maxPredatorSize || 60
  const r = Math.max(minR, Math.min(maxR, cmToRadius(cm)))
  return Math.round(r * gameRules.devour.radiusToCmFactor)
}

function setRandomVelocity(entity, maxSpeed) {
  const ms = maxSpeed || gameRules.entities.maxSpeed
  const angle = Math.random() * Math.PI * 2
  const speed = Math.random() * (ms - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
  Body.setVelocity(entity, { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed })
}

function robotRender(isImage) {
  if (isImage) return { visible: false }
  const ec = gameRules.appearance.robot
  return {
    fillStyle: `hsl(${Math.random() * (ec.hueMax - ec.hueMin) + ec.hueMin}, ${ec.saturation}%, ${ec.lightness}%)`,
    strokeStyle: '#ffffff',
    lineWidth: 1
  }
}

export function spawnEntities(engine, entities, player, venue) {
  const robotConfig = gameRules.appearance.robot

  const count = venue ? venue.robotCount : gameRules.entities.initialRobotCount

  for (let i = 0; i < count; i++) {
    const size = getSpawnSize(player, venue, 1)
    const size = getSpawnSize(player, venue, 1)
    const CM = size * gameRules.devour.radiusToCmFactor
    const actualRadius = cmToRadius(CM)
    const pos = getSpawnPosition(player)
    const entity = acquireFromPool(engine, entities, {
      x: pos.x, y: pos.y, radius: actualRadius, CM,
      label: 'robot',
      render: robotRender(robotConfig.useImage),
      collisionFilter: { category: 0x0002, mask: 0 }
    })
    setRandomVelocity(entity)
  }
}

export function clearAllEntities(engine, entities) {
  releaseAllToPool(engine, entities)
}

export function respawnForVenue(engine, entities, player, venue) {
  if (!venue) return
  clearAllEntities(engine, entities)

  const robotConfig = gameRules.appearance.robot

  for (let i = 0; i < venue.robotCount; i++) {
    const size = getSpawnSize(player, venue)
    const CM = Math.max(gameRules.entities.minSize * gameRules.devour.radiusToCmFactor,
      size * gameRules.devour.radiusToCmFactor)
    const actualRadius = cmToRadius(CM)
    const pos = getSpawnPosition(player)
    const entity = acquireFromPool(engine, entities, {
      x: pos.x, y: pos.y, radius: actualRadius, CM,
      label: 'robot',
      render: robotRender(robotConfig.useImage),
      collisionFilter: { category: 0x0002, mask: 0 }
    })
    setRandomVelocity(entity)
  }
}

export function spawnSmallEntity(engine, entities, player, venue) {
  const robotConfig = gameRules.appearance.robot
  const size = getSpawnSize(player, venue)
  const CM = size * gameRules.devour.radiusToCmFactor
  const actualRadius = cmToRadius(CM)
  const pos = getSpawnPosition(player)
  const entity = acquireFromPool(engine, entities, {
    x: pos.x, y: pos.y, radius: actualRadius, CM,
    label: 'robot',
    render: robotRender(robotConfig.useImage),
    collisionFilter: { category: 0x0002, mask: 0 }
  })
  setRandomVelocity(entity)
}

export function checkAndSpawnEntities(game) {
  if (!game.player) return

  const maxEntities = gameRules.entities.maxEntityCount || 200
  const currentEntityCount = game.entities.filter(e => e.label === 'robot').length
  if (currentEntityCount >= maxEntities) {
    game.lastSpawnTime = Date.now()
    return
  }

  const currentTime = Date.now()
  if (currentTime - game.lastSpawnTime < game.spawnInterval) return
  game.lastSpawnTime = currentTime

  const spawnCount = Math.max(gameRules.entities.spawnCountBase, Math.floor(gameRules.entities.spawnCountBase))
  const robotConfig = gameRules.appearance.robot
  const worldW = gameRules.world.width
  const worldH = gameRules.world.height

  const venueList = gameRules.venues.list
  const venue = venueList[Math.min(game.currentVenueIndex || 0, venueList.length - 1)]

  for (let i = 0; i < spawnCount; i++) {
    if (game.entities.filter(e => e.label === 'robot').length >= maxEntities) break

    const size = getSpawnSize(game.player, venue, game.currentLevel || 1)
    const CM = size * gameRules.devour.radiusToCmFactor
    const actualRadius = cmToRadius(CM)

    const angle = Math.random() * Math.PI * 2
    const minDist = getViewportMinDist()
    const distance = minDist + Math.random() * 500
    const x = Math.max(20, Math.min(worldW - 20, game.player.position.x + Math.cos(angle) * distance))
    const y = Math.max(20, Math.min(worldH - 20, game.player.position.y + Math.sin(angle) * distance))

    const entity = acquireFromPool(game.engine, game.entities, {
      x, y, radius: actualRadius, CM,
      label: 'robot',
      render: robotRender(robotConfig.useImage),
      collisionFilter: { category: 0x0002, mask: 0 }
    })
    setRandomVelocity(entity, game.aiMaxSpeed)
  }
}

export function spawnVenueBoss(game, engine, entities, player) {
  const bossCfg = gameRules.bosses
  const venueIdx = game.currentVenueIndex || 0
  const venueList = gameRules.venues.list
  const curVenue = venueList[Math.min(venueIdx, venueList.length - 1)]
  const venueMultiplier = [1.0, 2.0, 3.5, 5.0][venueIdx] || 1.0
  const bossHp = player.CM * bossCfg.hpFactor * venueMultiplier
  const bossR = player.circleRadius * bossCfg.sizeFactor * (1 + venueIdx * 0.25)

  const worldW = gameRules.world.width
  const worldH = gameRules.world.height
  const angle = Math.random() * Math.PI * 2
  const minDist = getViewportMinDist()
  const bx = Math.max(bossR, Math.min(worldW - bossR, player.position.x + Math.cos(angle) * minDist))
  const by = Math.max(bossR, Math.min(worldH - bossR, player.position.y + Math.sin(angle) * minDist))

  const boss = Matter.Bodies.circle(bx, by, bossR, {
    label: 'venueBoss',
    CM: bossHp,
    circleRadius: bossR,
    hp: bossHp,
    maxHp: bossHp,
    bossTier: venueIdx + 1,
    bossImage: (curVenue && curVenue.bossImage) || null,
    bossName: (curVenue && curVenue.bossName) || 'Boss',
    damageFlash: 0,
    isInvincible: false,
    render: {
      fillStyle: '#ff0',
      strokeStyle: '#ff4500',
      lineWidth: 4
    },
    collisionFilter: { category: 0x0008, mask: 0x0001 | 0x0008 }
  })

  entities.push(boss)
  Matter.World.add(engine.world, boss)
  return boss
}

export function updateVenueBossAI(entity, game) {
  if (!entity || entity.label !== 'venueBoss') return

  const px = game.player.position.x
  const py = game.player.position.y
  const dx = px - entity.position.x
  const dy = py - entity.position.y
  const dist = Math.sqrt(dx * dx + dy * dy)

  const speed = gameRules.bosses.speed * (1 + (game.currentVenueIndex || 0) * 0.2)
  if (dist > 30) {
    Body.setVelocity(entity, {
      x: (dx / dist) * speed,
      y: (dy / dist) * speed
    })
  }

  if (entity.isInvincible) {
    entity.damageFlash = Math.max(0, entity.damageFlash - 16)
    entity.render.fillStyle = entity.damageFlash > 0 ? '#fff' : '#ff4444'
    entity.render.lineWidth = entity.damageFlash > 0 ? 6 : 4
  }
}
