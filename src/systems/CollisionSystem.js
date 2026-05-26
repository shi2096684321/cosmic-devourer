import { Body } from 'matter-js'
import gameRules from '../../game_rules.js'
import { checkDevour, checkEntityDevour } from './DevourSystem.js'
import { SoundSystem } from './SoundSystem.js'

const CELL_SIZE = 250

function spatialHash(entities) {
  const grid = {}
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i]
    if (!e || !e.position) continue
    if (e.label !== 'entity' && e.label !== 'predator') continue

    const cx = Math.floor(e.position.x / CELL_SIZE)
    const cy = Math.floor(e.position.y / CELL_SIZE)
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const key = `${cx + dx},${cy + dy}`
        if (!grid[key]) grid[key] = []
        grid[key].push(e)
      }
    }
  }
  return grid
}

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
      if (game._boss) {
        checkDevour(game, game.player, other)
        game.updatePlayerInfo()
      } else if (other.circleRadius >= game.player.circleRadius) {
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

  const grid = spatialHash(game.entities)
  for (const key in grid) {
    const cell = grid[key]
    if (cell.length < 2) continue
    for (let i = 0; i < cell.length; i++) {
      for (let j = i + 1; j < cell.length; j++) {
        const a = cell[i]
        const b = cell[j]
        if (a.label === 'player' || b.label === 'player') continue

        const dx = a.position.x - b.position.x
        const dy = a.position.y - b.position.y
        const distance = Math.sqrt(dx * dx + dy * dy)

        if (!shouldCheckCollision(a, b, distance)) continue

        handleEntityCollision(game, a, b)
      }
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
