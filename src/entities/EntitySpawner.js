import { Bodies, World, Body } from 'matter-js'
import gameRules from '../../game_rules.js'
import { calculateLevel, cmToRadius } from '../systems/LevelSystem.js'

export function getSpawnPosition(player) {
  const worldW = gameRules.world.width
  const worldH = gameRules.world.height
  const angle = Math.random() * Math.PI * 2
  const distance = gameRules.entities.minSpawnDistance + Math.random() * (worldW * 0.7)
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
  const playerRadius = player ? player.circleRadius : gameRules.player.initialRadius
  const minSize = gameRules.entities.minSize
  const maxSize = gameRules.entities.maxSize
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
  } else {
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

function createEntityBody(x, y, size, CM, isImage) {
  const entityConfig = gameRules.appearance.entity
  return Bodies.circle(x, y, size, {
    label: 'entity',
    CM,
    render: isImage ? { visible: false } : {
      fillStyle: `hsl(${Math.random() * (entityConfig.hueMax - entityConfig.hueMin) + entityConfig.hueMin}, ${entityConfig.saturation}%, ${entityConfig.lightness}%)`,
      strokeStyle: '#ffffff',
      lineWidth: 1
    },
    collisionFilter: { category: 0x0002, mask: 0 }
  })
}

function createPredatorBody(x, y, size, CM, isImage) {
  const predatorConfig = gameRules.appearance.predator
  return Bodies.circle(x, y, size, {
    label: 'predator',
    CM,
    render: isImage ? { visible: false } : {
      fillStyle: `hsl(${Math.random() * (predatorConfig.hueMax - predatorConfig.hueMin) + predatorConfig.hueMin}, ${predatorConfig.saturation}%, ${predatorConfig.lightness}%)`,
      strokeStyle: '#ff0000',
      lineWidth: 2
    },
    collisionFilter: { category: 0x0004, mask: 0 }
  })
}

export function spawnEntities(engine, entities, player, venue) {
  const entityConfig = gameRules.appearance.entity
  const predatorConfig = gameRules.appearance.predator

  const count = venue ? venue.entityCount : gameRules.entities.initialCount
  const predatorCnt = venue ? venue.predatorCount : gameRules.entities.initialPredatorCount

  for (let i = 0; i < count; i++) {
    const size = getSpawnSize(player, venue, 1)
    const CM = size * gameRules.devour.radiusToCmFactor
    const actualRadius = cmToRadius(CM)
    const pos = getSpawnPosition(player)
    const entity = createEntityBody(pos.x, pos.y, actualRadius, CM, entityConfig.useImage)
    entity.circleRadius = actualRadius
    setRandomVelocity(entity)
    entities.push(entity)
    World.add(engine.world, entity)
  }

  for (let i = 0; i < predatorCnt; i++) {
    const CM = getPredatorCM(player)
    const actualRadius = cmToRadius(CM)
    const pos = getSpawnPosition(player)
    const predator = createPredatorBody(pos.x, pos.y, actualRadius, CM, predatorConfig.useImage)
    predator.circleRadius = actualRadius
    setRandomVelocity(predator)
    entities.push(predator)
    World.add(engine.world, predator)
  }
}

export function clearAllEntities(engine, entities) {
  for (let i = entities.length - 1; i >= 0; i--) {
    if (entities[i].label === 'player') continue
    try {
      World.remove(engine.world, entities[i])
    } catch (e) { }
    entities.splice(i, 1)
  }
}

export function respawnForVenue(engine, entities, player, venue) {
  if (!venue) return
  clearAllEntities(engine, entities)

  const entityConfig = gameRules.appearance.entity
  const predatorConfig = gameRules.appearance.predator

  for (let i = 0; i < venue.entityCount; i++) {
    const size = getSpawnSize(player, venue)
    const CM = Math.max(gameRules.entities.minSize * gameRules.devour.radiusToCmFactor,
      size * gameRules.devour.radiusToCmFactor)
    const actualRadius = cmToRadius(CM)
    const pos = getSpawnPosition(player)
    const entity = createEntityBody(pos.x, pos.y, actualRadius, CM, entityConfig.useImage)
    entity.circleRadius = actualRadius
    setRandomVelocity(entity)
    entities.push(entity)
    World.add(engine.world, entity)
  }

  for (let i = 0; i < venue.predatorCount; i++) {
    const CM = getPredatorCM(player)
    const actualRadius = cmToRadius(CM)
    const pos = getSpawnPosition(player)
    const predator = createPredatorBody(pos.x, pos.y, actualRadius, CM, predatorConfig.useImage)
    predator.circleRadius = actualRadius
    setRandomVelocity(predator)
    entities.push(predator)
    World.add(engine.world, predator)
  }
}

export function spawnSmallEntity(engine, entities, player, venue) {
  const entityConfig = gameRules.appearance.entity
  const size = getSpawnSize(player, venue)
  const CM = size * gameRules.devour.radiusToCmFactor
  const actualRadius = cmToRadius(CM)
  const pos = getSpawnPosition(player)
  const entity = createEntityBody(pos.x, pos.y, actualRadius, CM, entityConfig.useImage)
  entity.circleRadius = actualRadius
  setRandomVelocity(entity)
  entities.push(entity)
  World.add(engine.world, entity)
}

export function checkAndSpawnEntities(game) {
  if (!game.player) return

  const maxEntities = gameRules.entities.maxEntityCount || 200
  const currentEntityCount = game.entities.filter(e => e.label === 'entity' || e.label === 'predator').length
  if (currentEntityCount >= maxEntities) {
    game.lastSpawnTime = Date.now()
    return
  }

  const currentTime = Date.now()
  if (currentTime - game.lastSpawnTime < game.spawnInterval) return
  game.lastSpawnTime = currentTime

  const spawnCount = Math.max(gameRules.entities.spawnCountBase, Math.floor(gameRules.entities.spawnCountBase))
  const entityConfig = gameRules.appearance.entity
  const worldW = gameRules.world.width
  const worldH = gameRules.world.height

  const venueList = gameRules.venues.list
  const venue = venueList[Math.min(game.currentVenueIndex || 0, venueList.length - 1)]

  for (let i = 0; i < spawnCount; i++) {
    if (game.entities.filter(e => e.label === 'entity' || e.label === 'predator').length >= maxEntities) break

    const size = getSpawnSize(game.player, venue, game.currentLevel || 1)
    const CM = size * gameRules.devour.radiusToCmFactor
    const actualRadius = cmToRadius(CM)

    const angle = Math.random() * Math.PI * 2
    const distance = 400 + Math.random() * 600
    const x = Math.max(20, Math.min(worldW - 20, game.player.position.x + Math.cos(angle) * distance))
    const y = Math.max(20, Math.min(worldH - 20, game.player.position.y + Math.sin(angle) * distance))

    const entity = createEntityBody(x, y, actualRadius, CM, entityConfig.useImage)
    entity.circleRadius = actualRadius
    setRandomVelocity(entity, game.aiMaxSpeed)
    game.entities.push(entity)
    World.add(game.engine.world, entity)
  }
}

export function spawnBoss(game, engine, entities, player) {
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
  const dist = 600 + Math.random() * 400
  const bx = Math.max(bossR, Math.min(worldW - bossR, player.position.x + Math.cos(angle) * dist))
  const by = Math.max(bossR, Math.min(worldH - bossR, player.position.y + Math.sin(angle) * dist))

  const boss = Matter.Bodies.circle(bx, by, bossR, {
    label: 'boss',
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
    collisionFilter: { category: 0x0004, mask: 0x0001 | 0x0004 }
  })

  entities.push(boss)
  World.add(engine.world, boss)
  return boss
}

export function updateBossAI(entity, game) {
  if (!entity || entity.label !== 'boss') return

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
