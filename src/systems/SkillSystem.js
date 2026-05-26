import { Body } from 'matter-js'
import gameRules from '../../game_rules.js'
import { updateManaBar } from '../ui/HUD.js'
import { SoundSystem } from './SoundSystem.js'

export function useSkill(game, skill) {
  if (!game.player) return

  switch (skill) {
    case 'shield':
      if (game.player.shield) break
      if (game.mana >= gameRules.skills.shield.manaCost) {
        game.mana -= gameRules.skills.shield.manaCost
        game.player.shield = true
        game.player.shieldStartTime = Date.now()
        updateManaBar(game)
        SoundSystem.playShield()
        setTimeout(() => {
          if (game.player) game.player.shield = false
        }, gameRules.skills.shield.duration)
      }
      break
  }
}

export function tickBoost(game) {
  if (!game.player) return
  const qDown = game.keys['q'] || game.keys['Q']

  if (game.speedBoostCooldown > 0) {
    game.speedBoostActive = false
    return
  }

  if (qDown && game.mana >= gameRules.skills.speedBoost.manaPerFrame) {
    game.speedBoostActive = true
    game.mana -= gameRules.skills.speedBoost.manaPerFrame
    updateManaBar(game)
  } else {
    game.speedBoostActive = false
    if (qDown && game.speedBoostCooldown === 0) {
      game.speedBoostCooldown = gameRules.skills.speedBoost.overheatCooldown
      game.dashUseCount++
    }
  }
}

export function tickAttract(game) {
  if (!game.player) return
  if (game.attractOverheat > 0) return

  const eDown = game.keys['e'] || game.keys['E']
  if (!eDown) return

  const manaPerFrame = gameRules.skills.attract.manaPerFrame
  if (game.mana < manaPerFrame) {
    if (!game.attractOverheat) {
      game.attractOverheat = gameRules.skills.attract.overheatCooldown
    }
    return
  }

  const range = gameRules.skills.attract.range
  const pullSpeed = gameRules.skills.attract.pullSpeed
  const playerPos = game.player.position
  const playerR = game.player.circleRadius

  game.mana = Math.max(0, game.mana - manaPerFrame)
  updateManaBar(game)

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
