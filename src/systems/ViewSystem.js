import { World, Body } from 'matter-js'
import gameRules from '../../game_rules.js'

export function shrinkOtherEntities(entities) {
  entities.forEach(entity => {
    if (entity.label === 'entity' || entity.label === 'predator') {
      const newRadius = Math.max(2, entity.circleRadius * gameRules.other.entityShrinkFactor)
      const scaleFactor = newRadius / entity.circleRadius
      Body.scale(entity, scaleFactor, scaleFactor)
      entity.circleRadius = newRadius
      entity.CM *= scaleFactor
    }
  })
}

export function increaseView(game) {
  const oldViewWidth = game.viewWidth
  game.viewWidth = Math.min(game.viewWidth * gameRules.view.viewGrowthRate, gameRules.view.maxViewWidth)
  const scaleFactor = oldViewWidth / game.viewWidth

  game.entities.forEach(entity => {
    if (entity.label === 'entity' || entity.label === 'predator') {
      const newRadius = entity.circleRadius * scaleFactor
      const sizeScaleFactor = newRadius / entity.circleRadius
      Body.scale(entity, sizeScaleFactor, sizeScaleFactor)
      entity.circleRadius = newRadius
      entity.CM *= sizeScaleFactor

      const dx = entity.position.x - window.innerWidth / 2
      const dy = entity.position.y - window.innerHeight / 2
      Body.setPosition(entity, {
        x: window.innerWidth / 2 + dx * scaleFactor,
        y: window.innerHeight / 2 + dy * scaleFactor
      })

      entity.speed = Math.min(gameRules.movement.maxEntitySpeed, entity.speed * 1.1)
    }
  })
}
