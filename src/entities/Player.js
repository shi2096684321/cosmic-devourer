import { Bodies, Body } from 'matter-js'
import gameRules from '../../game_rules.js'

export function createPlayer() {
  const playerConfig = gameRules.appearance.player
  const player = Bodies.circle(
    window.innerWidth / 2,
    window.innerHeight / 2,
    gameRules.player.initialRadius,
    {
      label: 'player',
      CM: gameRules.player.initialRadius * gameRules.devour.radiusToCmFactor,
      speed: gameRules.player.initialSpeed,
      render: playerConfig.useImage ? { visible: false } : {
        fillStyle: playerConfig.fillStyle,
        strokeStyle: playerConfig.strokeStyle,
        lineWidth: playerConfig.lineWidth
      },
      shield: false,
      dashCooldown: 0,
      attractCooldown: 0,
      collisionFilter: { category: 0x0001, mask: 0x0000 },
      isInvincible: true
    }
  )
  player.circleRadius = gameRules.player.initialRadius
  player.speed = gameRules.player.initialSpeed

  setTimeout(() => {
    if (player) player.isInvincible = false
  }, gameRules.player.invincibilityDuration)

  return player
}

export function movePlayer(game, offsetX, offsetY) {
  const player = game.player
  const entities = game.entities
  const centerX = window.innerWidth / 2
  const centerY = window.innerHeight / 2

  Body.setPosition(player, { x: centerX, y: centerY })

  const baseMoveMultiplier = gameRules.movement.baseMoveMultiplier
  const baseSpeed = player.speed || gameRules.player.initialSpeed
  const moveMultiplier = baseMoveMultiplier * baseSpeed * gameRules.movement.moveMultiplier

  const dx = -offsetX * moveMultiplier
  const dy = -offsetY * moveMultiplier

  entities.forEach(entity => {
    if (entity.label === 'entity' || entity.label === 'predator') {
      const newX = entity.position.x + dx
      const newY = entity.position.y + dy
      Body.setPosition(entity, { x: newX, y: newY })
    }
  })

  game.starOffsetX = (game.starOffsetX || 0) + dx
  game.starOffsetY = (game.starOffsetY || 0) + dy
}

export function handleKeyboardMovement(game) {
  if (!game.player) return

  const centerX = window.innerWidth / 2
  const centerY = window.innerHeight / 2
  let targetX = centerX
  let targetY = centerY

  const baseMoveDistance = gameRules.movement.baseMoveDistance

  if (game.keys.ArrowUp) targetY -= baseMoveDistance
  if (game.keys.ArrowDown) targetY += baseMoveDistance
  if (game.keys.ArrowLeft) targetX -= baseMoveDistance
  if (game.keys.ArrowRight) targetX += baseMoveDistance

  if (targetX !== centerX || targetY !== centerY) {
    movePlayer(game, targetX - centerX, targetY - centerY)
    game.moveDirection = { x: targetX - centerX, y: targetY - centerY }
  } else {
    game.moveDirection = null
  }
}
