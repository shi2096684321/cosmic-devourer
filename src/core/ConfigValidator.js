import gameRules from '../../game_rules.js'

export function validateGameRules() {
  if (!['touch', 'cover'].includes(gameRules.collision.detectionMode)) {
    gameRules.collision.detectionMode = 'touch'
  }
  if (!gameRules.movement.moveMultiplier) {
    gameRules.movement.moveMultiplier = 2
  }
}
