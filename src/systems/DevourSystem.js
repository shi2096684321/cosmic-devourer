import { World, Body } from 'matter-js'
import gameRules from '../../game_rules.js'
import { cmToRadius, calculateLevel } from './LevelSystem.js'
import { spawnSmallEntity } from '../entities/EntitySpawner.js'
import { SoundSystem } from './SoundSystem.js'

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
  if (game._boss && eater.label === 'player') {
    const factor = gameRules.bosses.eatToBulletFactor || 0.15
    const bullets = Math.max(1, Math.round((prey.CM || 1) * factor))
    game._bulletAmmo = (game._bulletAmmo || 0) + bullets
    game.eatCount++
    SoundSystem.playEat()
    removeEntity(game.engine.world, game.entities, prey)
    return
  }

  eater.CM += prey.CM * gameRules.devour.cmGainFactor

  const maxRadius = gameRules.player.maxRadius
  const newRadius = Math.min(maxRadius, cmToRadius(eater.CM))
  const originalRadius = eater.circleRadius || gameRules.player.initialRadius
  if (newRadius > originalRadius && newRadius <= maxRadius) {
    const scaleFactor = newRadius / originalRadius
    Body.scale(eater, scaleFactor, scaleFactor)
  }
  eater.circleRadius = newRadius

  if (eater.label === 'player') {
    game.lastSwallowTime = Date.now()
    SoundSystem.playEat()

    const newLevel = calculateLevel(eater.CM)
    if (newLevel > eater.lastLevel) {
      eater.lastLevel = newLevel
      eater.evolutionStartTime = Date.now()
      eater.evolving = true
      eater.controlsDisabled = true
      SoundSystem.playLevelUp()
    }
  }

  game.eatCount++
  const currentTime = Date.now()
  const timeElapsed = (currentTime - game.lastEatTime) / 1000

  if (eater.label === 'player') {
    if (game.lastEatMoment > 0 && currentTime - game.lastEatMoment < 300) {
      game.doubleEatCount++
    }
    game.lastEatMoment = currentTime
  }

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
    const ven = game.currentVenueIndex
    const venue = ven != null ? gameRules.venues.list[Math.min(ven, gameRules.venues.list.length - 1)] : void 0
    spawnSmallEntity(game.engine, game.entities, eater, venue)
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
