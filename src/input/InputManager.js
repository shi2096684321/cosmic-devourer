import { useSkill } from '../systems/SkillSystem.js'
import { toggleCollection } from '../ui/CollectionPanel.js'

export function setupEventListeners(game) {
  const canvas = game.canvas

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
    game.render.options.width = window.innerWidth
    game.render.options.height = window.innerHeight
  })

  canvas.addEventListener('click', (e) => {
    if (!game.player) return
    const rect = canvas.getBoundingClientRect()
    const screenX = e.clientX - rect.left
    const screenY = e.clientY - rect.top
    const worldX = screenX + (game.player.position.x - window.innerWidth / 2)
    const worldY = screenY + (game.player.position.y - window.innerHeight / 2)
    const dx = worldX - game.player.position.x
    const dy = worldY - game.player.position.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist > 5) {
      game.mouseDirection = { x: dx / dist, y: dy / dist }
    }
  })

  window.addEventListener('keydown', (e) => {
    game.keys[e.key] = true
    if (e.key === 'w' || e.key === 'W') useSkill(game, 'shield')
  })

  window.addEventListener('keyup', (e) => {
    game.keys[e.key] = false
  })

  document.getElementById('startBtn').addEventListener('click', () => {
    document.getElementById('startScreen').style.display = 'none'
    game.startGame()
  })

  document.getElementById('restartBtn').addEventListener('click', () => {
    document.getElementById('gameOverScreen').style.display = 'none'
    game.startGame()
  })

  document.getElementById('skill1').addEventListener('mousedown', () => { game.keys['q'] = true })
  document.getElementById('skill1').addEventListener('mouseup', () => { game.keys['q'] = false })
  document.getElementById('skill1').addEventListener('mouseleave', () => { game.keys['q'] = false })
  document.getElementById('skill1').addEventListener('touchstart', (e) => { e.preventDefault(); game.keys['q'] = true })
  document.getElementById('skill1').addEventListener('touchend', () => { game.keys['q'] = false })
  document.getElementById('skill2').addEventListener('click', () => useSkill(game, 'shield'))
  document.getElementById('skill3').addEventListener('mousedown', () => { game.keys['e'] = true })
  document.getElementById('skill3').addEventListener('mouseup', () => { game.keys['e'] = false })
  document.getElementById('skill3').addEventListener('mouseleave', () => { game.keys['e'] = false })
  document.getElementById('skill3').addEventListener('touchstart', (e) => { e.preventDefault(); game.keys['e'] = true })
  document.getElementById('skill3').addEventListener('touchend', () => { game.keys['e'] = false })

  document.getElementById('collectionBtn').addEventListener('click', () => {
    toggleCollection(game)
  })
  document.getElementById('closeCollection').addEventListener('click', () => {
    toggleCollection(game)
  })
}
