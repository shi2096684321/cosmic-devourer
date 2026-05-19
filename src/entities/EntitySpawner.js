import { Bodies, World, Body } from 'matter-js'
import gameRules from '../../game_rules.js'
import { calculateLevel, cmToRadius } from '../systems/LevelSystem.js'

export function getSpawnPosition(player) {
  const worldW = gameRules.world.width
  const worldH = gameRules.world.height
  const angle = Math.random() * Math.PI * 2
  const distance = gameRules.entities.minSpawnDistance + Math.random() * 500
  const cx = player ? player.position.x : worldW / 2
  const cy = player ? player.position.y : worldH / 2
  const x = cx + Math.cos(angle) * distance
  const y = cy + Math.sin(angle) * distance
  return {
    x: Math.max(20, Math.min(worldW - 20, x)),
    y: Math.max(20, Math.min(worldH - 20, y))
  }
}

export function getSpawnSize(player, venue) {
  const playerRadius = player ? player.circleRadius : gameRules.player.initialRadius
  const minSize = gameRules.entities.minSize
  const maxSize = gameRules.entities.maxSize
  const edibleRatio = gameRules.entities.edibleRatio || 0.85

  let capMaxSize = maxSize
  if (venue) {
    const maxEntityCm = venue.entityCmMax
    const maxFromCm = maxEntityCm * gameRules.devour.cmToRadiusFactor
    capMaxSize = Math.min(maxSize, maxFromCm)
  }

  if (Math.random() < edibleRatio) {
    return Math.max(minSize, playerRadius * (0.15 + Math.random() * 0.35))
  } else {
    return Math.max(minSize, Math.min(capMaxSize, playerRadius * (0.5 + Math.random() * 0.4)))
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
  return cmMin + Math.floor(Math.random() * Math.max(1, cmMax - cmMin + 1))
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
    const size = getSpawnSize(game.player, venue)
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
