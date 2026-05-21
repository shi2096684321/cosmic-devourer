import { Body } from 'matter-js'
import gameRules from '../../game_rules.js'
import { checkDevour, checkEntityDevour } from './DevourSystem.js'
import { SoundSystem } from './SoundSystem.js'

export function checkCollisions(game) {
  if (!game.player) return

  for (let i = 0; i < game.entities.length; i++) {
    const other = game.entities[i]
    if (!other || !other.position) continue
    if (other.label !== 'entity' && other.label !== 'predator') continue

    const dx = game.player.position.x - other.position.x
    const dy = game.player.position.y - other.position.y
    const distance = Math.sqrt(dx * dx + dy * dy)

    if (!shouldCheckCollision(game.player, other, distance)) continue

    if (other.label === 'entity') {
      if (other.circleRadius >= game.player.circleRadius) {
        if (game.player.shield) {
          knockbackEnemy(game, other, dx, dy, distance)
          game.player.shield = false
          SoundSystem.playKnockback()
        } else if (!game.player.isInvincible && !game.player.evolving) {
          game.gameOver()
        }
      } else {
        checkDevour(game, game.player, other)
        game.updatePlayerInfo()
      }
    } else if (other.label === 'predator') {
      checkPredatorCollision(game, other)
      game.updatePlayerInfo()
    }
  }

  for (let i = 0; i < game.entities.length; i++) {
    for (let j = i + 1; j < game.entities.length; j++) {
      const a = game.entities[i]
      const b = game.entities[j]
      if (!a || !b || !a.position || !b.position) continue
      if (a.label === 'player' || b.label === 'player') continue

      const dx = a.position.x - b.position.x
      const dy = a.position.y - b.position.y
      const distance = Math.sqrt(dx * dx + dy * dy)

      if (!shouldCheckCollision(a, b, distance)) continue

      handleEntityCollision(game, a, b)
    }
  }
}

function shouldCheckCollision(bodyA, bodyB, distance) {
  if (gameRules.collision.detectionMode === 'cover') {
    const maxRadius = Math.max(bodyA.circleRadius || 20, bodyB.circleRadius || 20)
    return distance < maxRadius
  }
  return distance < (bodyA.circleRadius || 20) + (bodyB.circleRadius || 20)
}

function checkPredatorCollision(game, predator) {
  try {
    if (predator.CM >= game.player.CM) {
      if (game.player.shield) {
        const dx = game.player.position.x - predator.position.x
        const dy = game.player.position.y - predator.position.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 1
        knockbackEnemy(game, predator, dx, dy, dist)
        game.player.shield = false
        SoundSystem.playKnockback()
      } else if (!game.player.isInvincible && !game.player.evolving) {
        game.gameOver()
      }
    } else {
      checkDevour(game, game.player, predator)
    }
  } catch (error) {
    console.error('掠食者碰撞错误:', error)
    game.gameOver()
  }
}

function handleEntityCollision(game, a, b) {
  if (a.label === 'entity' && b.label === 'entity') {
    if (a.circleRadius >= b.circleRadius * gameRules.devour.sizeRatio) {
      checkEntityDevour(game.engine, game.entities, a, b)
    } else if (b.circleRadius >= a.circleRadius * gameRules.devour.sizeRatio) {
      checkEntityDevour(game.engine, game.entities, b, a)
    }
  } else if (a.label === 'predator' && b.label === 'entity') {
    if (a.circleRadius >= b.circleRadius * gameRules.devour.sizeRatio) {
      checkEntityDevour(game.engine, game.entities, a, b)
    }
  } else if (a.label === 'entity' && b.label === 'predator') {
    if (b.circleRadius >= a.circleRadius * gameRules.devour.sizeRatio) {
      checkEntityDevour(game.engine, game.entities, b, a)
    }
  } else if (a.label === 'predator' && b.label === 'predator') {
    if (a.circleRadius >= b.circleRadius * gameRules.devour.sizeRatio) {
      checkEntityDevour(game.engine, game.entities, a, b)
    } else if (b.circleRadius >= a.circleRadius * gameRules.devour.sizeRatio) {
      checkEntityDevour(game.engine, game.entities, b, a)
    }
  }
}

function knockbackEnemy(game, enemy, dx, dy, distance) {
  const nx = dx / (distance || 1)
  const ny = dy / (distance || 1)
  const force = gameRules.skills.shield.knockbackForce
  const knockDist = game.player.circleRadius + enemy.circleRadius + 40
  Body.setPosition(enemy, {
    x: game.player.position.x + nx * knockDist,
    y: game.player.position.y + ny * knockDist
  })
  Body.setVelocity(enemy, {
    x: nx * force,
    y: ny * force
  })
}
