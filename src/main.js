import './style.css'
import Matter from 'matter-js'
import gameRules from '../game_rules.js'

import { validateGameRules } from './core/ConfigValidator.js'
import { preloadImages } from './core/ResourceLoader.js'
import { createPlayer, handleKeyboardMovement } from './entities/Player.js'
import { spawnEntities, checkAndSpawnEntities, respawnForVenue } from './entities/EntitySpawner.js'
import { updateEntities } from './systems/AISystem.js'
import { checkCollisions } from './systems/CollisionSystem.js'
import { renderImages } from './rendering/ImageRenderer.js'
import { setupEventListeners } from './input/InputManager.js'
import { updatePlayerInfo, updateSkillUI, showGameOver, showVenueTransition } from './ui/HUD.js'
import { setupCanvas } from './core/SetupCanvas.js'
import { tickAttract } from './systems/SkillSystem.js'

class CosmicDevourer {
  constructor() {
    validateGameRules()

    this.canvas = document.getElementById('gameCanvas')
    this.engine = Matter.Engine.create({ gravity: { x: 0, y: 0, scale: 0 } })
    this.render = Matter.Render.create({
      canvas: this.canvas,
      engine: this.engine,
      options: {
        width: window.innerWidth,
        height: window.innerHeight,
        wireframes: false,
        background: '#000011',
        showAngleIndicator: false,
        showCollisions: false,
        showVelocity: false
      }
    })

    this.loadedImages = {}
    preloadImages(this.loadedImages)

    this.player = null
    this.entities = []
    this.gameRunning = false
    this.keys = {}
    this.mouseDirection = null
    this.moveDirection = null
    this.lastSpawnTime = 0
    this.baseSpawnInterval = gameRules.entities.spawnInterval
    this.spawnInterval = this.baseSpawnInterval
    this.viewWidth = gameRules.view.initialViewWidth
    this.eatCount = 0
    this.lastEatTime = Date.now()
    this.eatSpeed = 0
    this.mana = gameRules.skills.manaMax
    this.dashCooldown = 0
    this.currentVenueIndex = 0
    this.venueTransition = null

    this.init()
  }

  init() {
    setupCanvas(this)
    setupEventListeners(this)
  }

  startGame() {
    this.resetGame()
    this.player = createPlayer()
    this.entities.push(this.player)
    Matter.World.add(this.engine.world, this.player)
    spawnEntities(this.engine, this.entities, this.player, gameRules.venues.list[0])
    this.gameRunning = true
    updatePlayerInfo(this)
    updateSkillUI(this)
    this.gameLoop()
  }

  resetGame() {
    Matter.World.clear(this.engine.world)
    this.entities = []
    this.player = null
    this.eatCount = 0
    this.lastEatTime = Date.now()
    this.eatSpeed = 0
    this.spawnInterval = this.baseSpawnInterval
    this.viewWidth = gameRules.view.initialViewWidth
    this.moveDirection = null
    this.mouseDirection = null
    this.mana = gameRules.skills.manaMax
    this.dashCooldown = 0
    this.currentVenueIndex = 0
    this.venueTransition = null
  }

  gameOver() {
    showGameOver(this)
  }

  updatePlayerInfo() {
    updatePlayerInfo(this)
    updateSkillUI(this)
  }

  gameLoop() {
    if (!this.gameRunning) return

    try {
      handleKeyboardMovement(this)
      updateEntities(this)
      checkAndSpawnEntities(this)

      if (this.dashCooldown > 0) this.dashCooldown--
      if (this.player) {
        this.player.dashCooldown = this.dashCooldown
      }

      tickAttract(this)

      this.mana = Math.min(gameRules.skills.manaMax, this.mana + gameRules.skills.manaRegen)

      Matter.Engine.update(this.engine, 1000 / 60)

      if (this.player && this.player.evolving) {
        const elapsed = Date.now() - this.player.evolutionStartTime
        if (elapsed >= gameRules.player.evolutionDuration) {
          this.player.evolving = false
          this.player.controlsDisabled = false

          const venueList = gameRules.venues.list
          const nextIdx = this.currentVenueIndex + 1
          if (nextIdx < venueList.length && this.player.CM >= venueList[nextIdx].minCm) {
            this.venueTransition = {
              from: this.currentVenueIndex,
              to: nextIdx,
              startTime: Date.now(),
              duration: gameRules.venues.transitionDuration
            }
            this.currentVenueIndex = nextIdx
            respawnForVenue(this.engine, this.entities, this.player, venueList[nextIdx])
            showVenueTransition(this)
          }
        }
      }

      if (this.player) {
        const worldW = gameRules.world.width
        const worldH = gameRules.world.height
        const r = this.player.circleRadius
        const px = Math.max(r, Math.min(worldW - r, this.player.position.x))
        const py = Math.max(r, Math.min(worldH - r, this.player.position.y))
        Matter.Body.setPosition(this.player, { x: px, y: py })
      }

      this.entities.forEach(e => {
        if (e.label === 'entity' || e.label === 'predator') {
          const worldW = gameRules.world.width
          const worldH = gameRules.world.height
          const r = e.circleRadius || 10
          const nx = Math.max(r, Math.min(worldW - r, e.position.x))
          const ny = Math.max(r, Math.min(worldH - r, e.position.y))
          if (nx !== e.position.x || ny !== e.position.y) {
            Matter.Body.setPosition(e, { x: nx, y: ny })
            Matter.Body.setVelocity(e, { x: 0, y: 0 })
          }
        }
      })

      checkCollisions(this)

      renderImages(this)
    } catch (error) {
      console.error('游戏循环错误:', error)
    }

    requestAnimationFrame(() => this.gameLoop())
  }
}

window.onload = () => {
  new CosmicDevourer()
}
