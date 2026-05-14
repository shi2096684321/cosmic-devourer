import { Bodies, World, Body } from 'matter-js'
import gameRules from '../../game_rules.js'

export function getSpawnPosition() {
  const centerX = window.innerWidth / 2
  const centerY = window.innerHeight / 2
  const angle = Math.random() * Math.PI * 2
  const distance = gameRules.entities.minSpawnDistance + Math.random() * 500
  return {
    x: centerX + Math.cos(angle) * distance,
    y: centerY + Math.sin(angle) * distance
  }
}

export function getSpawnSize(player) {
  const playerRadius = player ? player.circleRadius : gameRules.player.initialRadius
  const minSize = gameRules.entities.minSize
  const maxSize = gameRules.entities.maxSize
  const edibleRatio = gameRules.entities.edibleRatio || 0.65

  if (Math.random() < edibleRatio) {
    return Math.max(minSize, playerRadius * (0.2 + Math.random() * 0.7))
  } else {
    return Math.max(minSize, Math.min(maxSize, playerRadius * (0.6 + Math.random() * 1.5)))
  }
}

function setRandomVelocity(entity) {
  const angle = Math.random() * Math.PI * 2
  const speed = Math.random() * (gameRules.entities.maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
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
    collisionFilter: { category: 0x0002, mask: 0x0000 }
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
    collisionFilter: { category: 0x0004, mask: 0x0000 }
  })
}

export function spawnEntities(engine, entities, player) {
  const entityConfig = gameRules.appearance.entity
  const predatorConfig = gameRules.appearance.predator

  for (let i = 0; i < gameRules.entities.initialCount; i++) {
    const size = getSpawnSize(player)
    const CM = size * gameRules.devour.radiusToCmFactor
    const pos = getSpawnPosition()
    const entity = createEntityBody(pos.x, pos.y, size, CM, entityConfig.useImage)
    entity.circleRadius = size
    setRandomVelocity(entity)
    entities.push(entity)
    World.add(engine.world, entity)
  }

  for (let i = 0; i < gameRules.entities.initialPredatorCount; i++) {
    const size = Math.random() * (gameRules.entities.maxPredatorSize - gameRules.entities.minPredatorSize) + gameRules.entities.minPredatorSize
    const CM = size * gameRules.devour.radiusToCmFactor
    const pos = getSpawnPosition()
    const predator = createPredatorBody(pos.x, pos.y, size, CM, predatorConfig.useImage)
    predator.circleRadius = size
    setRandomVelocity(predator)
    entities.push(predator)
    World.add(engine.world, predator)
  }
}

export function spawnSmallEntity(engine, entities, player) {
  const entityConfig = gameRules.appearance.entity
  const size = getSpawnSize(player)
  const CM = size * gameRules.devour.radiusToCmFactor
  const pos = getSpawnPosition()
  const entity = createEntityBody(pos.x, pos.y, size, CM, entityConfig.useImage)
  entity.circleRadius = size
  setRandomVelocity(entity)
  entities.push(entity)
  World.add(engine.world, entity)
}

export function checkAndSpawnEntities(game) {
  if (!game.player) return

  const currentTime = Date.now()
  if (currentTime - game.lastSpawnTime < game.spawnInterval) return
  game.lastSpawnTime = currentTime

  const spawnCount = Math.max(gameRules.entities.spawnCountBase, Math.floor(gameRules.entities.spawnCountBase * game.viewWidth))

  const entityConfig = gameRules.appearance.entity

  for (let i = 0; i < spawnCount; i++) {
    const size = getSpawnSize(game.player)
    const CM = size * gameRules.devour.radiusToCmFactor
    const playerX = game.player.position.x
    const playerY = game.player.position.y

    const angle = Math.random() * Math.PI * 2
    const distance = 500 * game.viewWidth + Math.random() * 500 * game.viewWidth
    const x = playerX + Math.cos(angle) * distance
    const y = playerY + Math.sin(angle) * distance

    const entity = createEntityBody(x, y, size, CM, entityConfig.useImage)
    entity.circleRadius = size
    setRandomVelocity(entity)
    game.entities.push(entity)
    World.add(game.engine.world, entity)
  }
}
