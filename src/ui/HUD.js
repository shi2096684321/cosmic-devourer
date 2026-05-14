import { calculateLevel, getTierName } from '../systems/LevelSystem.js'
import gameRules from '../../game_rules.js'

export function updatePlayerInfo(game) {
  document.getElementById('cmValue').textContent = `CM: ${Math.round(game.player.CM)}`
  const level = calculateLevel(game.player.CM)
  const tierName = getTierName(game.player.CM)
  document.getElementById('level').textContent = `等级: ${level} (${tierName})`

  const entityCount = game.entities.filter(e => e.label === 'entity' || e.label === 'predator').length

  document.getElementById('eatSpeed').textContent = `吃球速度: ${game.eatSpeed.toFixed(1)}/秒`
  document.getElementById('spawnInterval').textContent = `生成间隔: ${Math.round(game.spawnInterval)}ms`
  document.getElementById('entityCount').textContent = `星球数量: ${entityCount}`
  document.getElementById('moveSpeed').textContent = `移动速度: ${game.player.speed || gameRules.player.initialSpeed}`
}

export function showGameOver(game) {
  game.gameRunning = false
  document.getElementById('finalScore').textContent = `最终CM: ${Math.round(game.player.CM)}`
  document.getElementById('gameOverScreen').style.display = 'flex'
}
