import { handleKeyboardMovement, movePlayer } from '../entities/Player.js'
import { useSkill } from '../systems/SkillSystem.js'

export function setupEventListeners(game) {
  const canvas = game.canvas

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
    game.render.options.width = window.innerWidth
    game.render.options.height = window.innerHeight
  })

  canvas.addEventListener('click', (e) => {
    if (game.player) {
      const rect = canvas.getBoundingClientRect()
      const targetX = e.clientX - rect.left
      const targetY = e.clientY - rect.top
      movePlayer(game, targetX - window.innerWidth / 2, targetY - window.innerHeight / 2)
      game.moveDirection = { x: targetX - window.innerWidth / 2, y: targetY - window.innerHeight / 2 }
    }
  })

  window.addEventListener('keydown', (e) => {
    if (game.keys.hasOwnProperty(e.key)) {
      game.keys[e.key] = true
    }
    if (e.key === 'q' || e.key === 'Q') useSkill(game, 'dash')
    else if (e.key === 'w' || e.key === 'W') useSkill(game, 'shield')
    else if (e.key === 'e' || e.key === 'E') useSkill(game, 'attract')
  })

  window.addEventListener('keyup', (e) => {
    if (game.keys.hasOwnProperty(e.key)) {
      game.keys[e.key] = false
    }
  })

  document.getElementById('startBtn').addEventListener('click', () => {
    document.getElementById('startScreen').style.display = 'none'
    game.startGame()
  })

  document.getElementById('restartBtn').addEventListener('click', () => {
    document.getElementById('gameOverScreen').style.display = 'none'
    game.startGame()
  })

  document.getElementById('skill1').addEventListener('click', () => useSkill(game, 'dash'))
  document.getElementById('skill2').addEventListener('click', () => useSkill(game, 'shield'))
  document.getElementById('skill3').addEventListener('click', () => useSkill(game, 'attract'))
}
