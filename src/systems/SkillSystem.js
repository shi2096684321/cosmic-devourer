import { Body, Vector } from 'matter-js'
import gameRules from '../../game_rules.js'

export function useSkill(game, skill) {
  if (!game.player) return

  switch (skill) {
    case 'dash':
      if (game.player.dashCooldown === 0) {
        const velocity = Vector.magnitude(game.player.velocity)
        if (velocity > 0) {
          const direction = Vector.normalise(game.player.velocity)
          Body.applyForce(game.player, game.player.position, {
            x: direction.x * gameRules.skills.dash.force,
            y: direction.y * gameRules.skills.dash.force
          })
          game.player.dashCooldown = gameRules.skills.dash.cooldown
        }
      }
      break
    case 'shield':
      game.player.shield = true
      setTimeout(() => {
        if (game.player) game.player.shield = false
      }, gameRules.skills.shield.duration)
      break
    case 'attract':
      if (game.player.attractCooldown === 0) {
        game.entities.forEach(entity => {
          if (entity.label === 'entity' && entity.CM < game.player.CM * gameRules.devour.sizeRatio) {
            const dx = game.player.position.x - entity.position.x
            const dy = game.player.position.y - entity.position.y
            const distance = Math.sqrt(dx * dx + dy * dy)
            if (distance < gameRules.skills.attract.range) {
              const forceX = (dx / distance) * gameRules.skills.attract.force
              const forceY = (dy / distance) * gameRules.skills.attract.force
              Body.applyForce(entity, entity.position, { x: forceX, y: forceY })
            }
          }
        })
        game.player.attractCooldown = gameRules.skills.attract.cooldown
      }
      break
  }
}
