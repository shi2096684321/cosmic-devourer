import { useSkill } from '../systems/SkillSystem.js'
import { toggleCollection } from '../ui/CollectionPanel.js'
import gameRules from '../../game_rules.js'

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
    if (game._wheelJustClosed) { game._wheelJustClosed = false; return }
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

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault()
  })

  const activateWheelAt = (screenX, screenY) => {
    game.wheel = {
      active: true,
      centerX: screenX,
      centerY: screenY,
      handleX: screenX,
      handleY: screenY,
      direction: { x: 0, y: 0 }
    }
  }

  const updateWheelHandle = (mx, my) => {
    if (!game.wheel || !game.wheel.active) return
    const dx = mx - game.wheel.centerX
    const dy = my - game.wheel.centerY
    const dist = Math.sqrt(dx * dx + dy * dy)
    const wc = gameRules.wheelControl
    const maxR = wc.radius - wc.handleRadius
    const clamped = Math.min(dist, maxR)
    game.wheel.handleX = game.wheel.centerX + (dist > 0 ? (dx / dist) * clamped : 0)
    game.wheel.handleY = game.wheel.centerY + (dist > 0 ? (dy / dist) * clamped : 0)

    const deadzoneR = wc.radius * wc.deadzoneRatio
    if (dist > deadzoneR) {
      game.wheel.direction = { x: dx / dist, y: dy / dist }
    } else {
      game.wheel.direction = { x: 0, y: 0 }
    }
  }

  const closeWheel = () => {
    if (!game.wheel || !game.wheel.active) return
    game.wheel.active = false
    game.wheel.direction = { x: 0, y: 0 }
    game.mouseScreenPos = null
    game._wheelJustClosed = true
    setTimeout(() => { game._wheelJustClosed = false }, 350)
  }

  canvas.addEventListener('mousedown', (e) => {
    if (!game.player || e.button !== 2) return
    const rect = canvas.getBoundingClientRect()
    activateWheelAt(e.clientX - rect.left, e.clientY - rect.top)
  })

  canvas.addEventListener('touchstart', (e) => {
    if (!game.player || e.touches.length !== 1) return
    e.preventDefault()
    const rect = canvas.getBoundingClientRect()
    const tx = e.touches[0].clientX - rect.left
    const ty = e.touches[0].clientY - rect.top
    game._touchId = e.touches[0].identifier
    activateWheelAt(tx, ty)
  }, { passive: false })

  window.addEventListener('mousemove', (e) => {
    if (!game.player) return
    const rect = canvas.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    game.mouseScreenPos = { x: mx, y: my }
    updateWheelHandle(mx, my)
  })

  window.addEventListener('touchmove', (e) => {
    if (!game.player || !game.wheel || !game.wheel.active) return
    e.preventDefault()
    const rect = canvas.getBoundingClientRect()
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === game._touchId) {
        const mx = e.touches[i].clientX - rect.left
        const my = e.touches[i].clientY - rect.top
        game.mouseScreenPos = { x: mx, y: my }
        updateWheelHandle(mx, my)
        break
      }
    }
  }, { passive: false })

  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) closeWheel()
  })

  window.addEventListener('touchend', (e) => {
    if (!game.wheel || !game.wheel.active) return
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === game._touchId) {
        closeWheel()
        game._touchId = null
        break
      }
    }
  })

  window.addEventListener('touchcancel', () => {
    closeWheel()
    game._touchId = null
  })

  window.addEventListener('keydown', (e) => {
    game.keys[e.key] = true
    if (e.key === 'w' || e.key === 'W') useSkill(game, 'shield')
    if (game.wheel && game.wheel.active) {
      game.wheel.active = false
      game.wheel.direction = { x: 0, y: 0 }
    }
  })

  window.addEventListener('keyup', (e) => {
    game.keys[e.key] = false
  })

  document.getElementById('startBtn').addEventListener('click', () => {
    document.getElementById('startScreen').style.display = 'none'
    game.startGame()
  })

  document.getElementById('continueBtn').addEventListener('click', () => {
    document.getElementById('startScreen').style.display = 'none'
    game.loadGame()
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

  document.getElementById('skinEntry').addEventListener('click', () => {
    if (!game.collectionOpen) toggleCollection(game)
  })
}
