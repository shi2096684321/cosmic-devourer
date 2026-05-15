import { World, Body } from 'matter-js'
import gameRules from '../../game_rules.js'
import { cmToRadius } from './LevelSystem.js'
import { spawnSmallEntity } from '../entities/EntitySpawner.js'

function removeEntity(world, entities, prey) {
  try {
    World.remove(world, prey)
    const index = entities.indexOf(prey)
    if (index > -1) entities.splice(index, 1)
  } catch (error) {
    console.error('移除实体错误:', error)
  }
}

export function checkDevour(game, eater, prey) {
  eater.CM += prey.CM * gameRules.devour.cmGainFactor

  const maxRadius = gameRules.player.maxRadius
  const newRadius = cmToRadius(eater.CM)
  const originalRadius = eater.circleRadius || gameRules.player.initialRadius
  const scaleFactor = newRadius / originalRadius

  if (scaleFactor >= 1 && newRadius <= maxRadius) {
    Body.scale(eater, scaleFactor, scaleFactor)
    eater.circleRadius = newRadius
  }

  game.eatCount++
  const currentTime = Date.now()
  const timeElapsed = (currentTime - game.lastEatTime) / 1000

  if (timeElapsed > 0) {
    game.eatSpeed = game.eatCount / timeElapsed
    const entityCount = game.entities.filter(e => e.label === 'entity' || e.label === 'predator').length
    const speedFactor = 1 + game.eatSpeed * 0.1
    const countFactor = Math.max(0.5, 1 / (1 + (30 - entityCount) * 0.05))
    game.spawnInterval = Math.max(gameRules.entities.minSpawnInterval, game.baseSpawnInterval / (speedFactor * countFactor))
  }

  game.lastEatTime = currentTime
  removeEntity(game.engine.world, game.entities, prey)

  if (Math.random() < 0.7) {
    spawnSmallEntity(game.engine, game.entities, eater)
  }
}

export function checkEntityDevour(engine, entities, eater, prey) {
  eater.CM += prey.CM * gameRules.devour.cmGainFactor

  const newRadius = cmToRadius(eater.CM)

  if (newRadius > eater.circleRadius) {
    const scaleFactor = newRadius / eater.circleRadius
    Body.scale(eater, scaleFactor, scaleFactor)
    eater.circleRadius = newRadius
  }

  removeEntity(engine.world, entities, prey)
}
