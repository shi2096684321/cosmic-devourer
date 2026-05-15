import { Body } from 'matter-js'
import gameRules from '../../game_rules.js'

export function useSkill(game, skill) {
  if (!game.player) return

  switch (skill) {
    case 'dash':
      if (game.dashCooldown === 0 && game.moveDirection && game.mana >= gameRules.skills.dash.manaCost) {
        game.mana -= gameRules.skills.dash.manaCost
        game.dashCooldown = gameRules.skills.dash.cooldown
        const dashSpeed = 30
        Body.setVelocity(game.player, {
          x: game.moveDirection.x * dashSpeed,
          y: game.moveDirection.y * dashSpeed
        })
      }
      break
    case 'shield':
      if (game.player.shield) break
      if (game.mana >= gameRules.skills.shield.manaCost) {
        game.mana -= gameRules.skills.shield.manaCost
        game.player.shield = true
        setTimeout(() => {
          if (game.player) game.player.shield = false
        }, gameRules.skills.shield.duration)
      }
      break
  }
}

export function tickAttract(game) {
  if (!game.player) return
  const eDown = game.keys['e'] || game.keys['E']
  if (!eDown) return

  const manaPerFrame = gameRules.skills.attract.manaPerFrame
  if (game.mana < manaPerFrame) return

  const range = gameRules.skills.attract.range
  const pullSpeed = gameRules.skills.attract.pullSpeed
  const playerPos = game.player.position
  const playerR = game.player.circleRadius

  game.mana = Math.max(0, game.mana - manaPerFrame)

  game.entities.forEach(entity => {
    if (entity.label !== 'entity' && entity.label !== 'predator') return
    if (entity.circleRadius >= playerR) return

    const dx = playerPos.x - entity.position.x
    const dy = playerPos.y - entity.position.y
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist < range && dist > playerR + entity.circleRadius) {
      const nx = dx / dist
      const ny = dy / dist
      Body.setPosition(entity, {
        x: entity.position.x + nx * pullSpeed,
        y: entity.position.y + ny * pullSpeed
      })
    }
  })
}
