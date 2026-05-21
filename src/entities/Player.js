import { Bodies, Body } from 'matter-js'
import gameRules from '../../game_rules.js'
import { calculateLevel } from '../systems/LevelSystem.js'

export function createPlayer() {
  const playerConfig = gameRules.appearance.player
  const worldW = gameRules.world.width
  const worldH = gameRules.world.height
  const initialCM = gameRules.player.initialRadius * gameRules.devour.radiusToCmFactor
  const player = Bodies.circle(
    worldW / 2,
    worldH / 2,
    gameRules.player.initialRadius,
    {
      label: 'player',
      CM: initialCM,
      render: playerConfig.useImage ? { visible: false } : {
        fillStyle: playerConfig.fillStyle,
        strokeStyle: playerConfig.strokeStyle,
        lineWidth: playerConfig.lineWidth
      },
      shield: false,
      collisionFilter: { category: 0x0001, mask: 0 },
      isInvincible: true
    }
  )
  player.circleRadius = gameRules.player.initialRadius
  player.evolving = false
  player.evolutionStartTime = 0
  player.lastLevel = calculateLevel(initialCM)
  player.controlsDisabled = false

  setTimeout(() => {
    if (player) player.isInvincible = false
  }, gameRules.player.invincibilityDuration)

  return player
}

export function handleKeyboardMovement(game) {
  if (!game.player) return
  if (game.collectionOpen || game.player.controlsDisabled || game.player.evolving) {
    Body.setVelocity(game.player, { x: 0, y: 0 })
    game.moveDirection = null
    return
  }

  let vx = 0
  let vy = 0

  if (game.keys.ArrowUp || game.keys.w || game.keys.W) vy -= 1
  if (game.keys.ArrowDown || game.keys.s || game.keys.S) vy += 1
  if (game.keys.ArrowLeft || game.keys.a || game.keys.A) vx -= 1
  if (game.keys.ArrowRight || game.keys.d || game.keys.D) vx += 1

  if (vx !== 0 || vy !== 0) {
    const len = Math.sqrt(vx * vx + vy * vy)
    const speed = getPlayerMoveSpeed(game.player, game)
    game.moveDirection = { x: vx / len, y: vy / len }
    Body.setVelocity(game.player, {
      x: game.moveDirection.x * speed,
      y: game.moveDirection.y * speed
    })
  } else if (game.wheel && game.wheel.active && (game.wheel.direction.x !== 0 || game.wheel.direction.y !== 0)) {
    const speed = getPlayerMoveSpeed(game.player, game)
    const dir = game.wheel.direction
    game.moveDirection = { x: dir.x, y: dir.y }
    Body.setVelocity(game.player, {
      x: dir.x * speed,
      y: dir.y * speed
    })
  } else if (game.mouseScreenPos) {
    const cx = window.innerWidth / 2
    const cy = window.innerHeight / 2
    const dx = game.mouseScreenPos.x - cx
    const dy = game.mouseScreenPos.y - cy
    const dist = Math.sqrt(dx * dx + dy * dy)
    const deadzone = gameRules.movement.mouseFollowDeadzone || 15
    if (dist > deadzone) {
      const speed = getPlayerMoveSpeed(game.player, game)
      game.moveDirection = { x: dx / dist, y: dy / dist }
      Body.setVelocity(game.player, {
        x: game.moveDirection.x * speed,
        y: game.moveDirection.y * speed
      })
    } else {
      Body.setVelocity(game.player, { x: 0, y: 0 })
      game.moveDirection = null
    }
  } else {
    Body.setVelocity(game.player, { x: 0, y: 0 })
    game.moveDirection = null
  }
}

function getPlayerMoveSpeed(player, game) {
  const maxRadius = gameRules.player.maxRadius
  const maxSpeed = gameRules.movement.playerSpeed
  const minSpeed = gameRules.movement.minPlayerSpeed
  const t = Math.min(1, (player.circleRadius || gameRules.player.initialRadius) / maxRadius)
  let speed = maxSpeed - (maxSpeed - minSpeed) * Math.pow(t, gameRules.movement.speedCurveExponent || 1.5)
  if (game.speedBoostActive) {
    speed *= gameRules.skills.speedBoost.multiplier
  }
  return speed
}
