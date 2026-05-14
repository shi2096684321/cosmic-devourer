import './style.css'
import Matter from 'matter-js'
import gameRules from '../game_rules.js'

import { validateGameRules } from './core/ConfigValidator.js'
import { preloadImages } from './core/ResourceLoader.js'
import { createPlayer, handleKeyboardMovement } from './entities/Player.js'
import { spawnEntities, checkAndSpawnEntities } from './entities/EntitySpawner.js'
import { updateEntities } from './systems/AISystem.js'
import { checkCollisions } from './systems/CollisionSystem.js'
import { renderImages } from './rendering/ImageRenderer.js'
import { setupEventListeners } from './input/InputManager.js'
import { updatePlayerInfo, showGameOver } from './ui/HUD.js'
import { setupCanvas } from './core/SetupCanvas.js'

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
    this.keys = { ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false }
    this.lastSpawnTime = 0
    this.baseSpawnInterval = gameRules.entities.spawnInterval
    this.spawnInterval = this.baseSpawnInterval
    this.viewWidth = gameRules.view.initialViewWidth
    this.eatCount = 0
    this.lastEatTime = Date.now()
    this.eatSpeed = 0
    this.starOffsetX = 0
    this.starOffsetY = 0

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
    spawnEntities(this.engine, this.entities, this.player)
    this.gameRunning = true
    updatePlayerInfo(this)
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
    this.starOffsetX = 0
    this.starOffsetY = 0
  }

  gameOver() {
    showGameOver(this)
  }

  updatePlayerInfo() {
    updatePlayerInfo(this)
  }

  gameLoop() {
    if (!this.gameRunning) return

    try {
      handleKeyboardMovement(this)

      if (this.player) {
        const cx = window.innerWidth / 2
        const cy = window.innerHeight / 2
        Matter.Body.setPosition(this.player, { x: cx, y: cy })
      }

      checkAndSpawnEntities(this)
      updateEntities(this)
      checkCollisions(this)
      Matter.Engine.update(this.engine)
      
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
