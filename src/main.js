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
import { updatePlayerInfo, updateSkillUI, showGameOver, showVenueTransition, updateSkinEntry } from './ui/HUD.js'
import { initCollection, tickCollection, renderCollectionIfDirty, toggleCollection } from './ui/CollectionPanel.js'
import { setupCanvas } from './core/SetupCanvas.js'
import { tickBoost, tickAttract } from './systems/SkillSystem.js'
import { calculateLevel } from './systems/LevelSystem.js'
import { SoundSystem } from './systems/SoundSystem.js'
import { hasSave, saveGame, loadSaveData, deleteSave, autoSave, saveSkin, loadSkin } from './systems/SaveSystem.js'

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
    this.mouseScreenPos = null
    this.moveDirection = null
    this.lastSpawnTime = 0
    this.baseSpawnInterval = gameRules.entities.spawnInterval
    this.spawnInterval = this.baseSpawnInterval
    this.aiDetectionRange = gameRules.ai.detectionRange
    this.aiChaseProbability = gameRules.ai.chaseProbability
    this.aiMaxSpeed = gameRules.entities.maxSpeed
    this.viewWidth = gameRules.view.initialViewWidth
    this.eatCount = 0
    this.lastEatTime = Date.now()
    this.eatSpeed = 0
    this.mana = gameRules.skills.manaMax
    this.speedBoostCooldown = 0
    this.speedBoostActive = false
    this.attractOverheat = 0
    this.currentVenueIndex = 0
    this.venueTransition = null
    this.dashUseCount = 0
    this.doubleEatCount = 0
    this.lastEatMoment = 0
    this.hasNeverDied = true
    this.lastSwallowTime = 0
    this.mouseScreenPos = null
    this.wheel = null
    this._touchId = null

    initCollection(this)
    this.collectionDirty = false

    this.activeSkin = loadSkin()

    this.init()

    if (hasSave()) {
      document.getElementById('continueBtn').style.display = 'inline-block'
    }

    window.addEventListener('beforeunload', () => {
      if (this.gameRunning) saveGame(this)
    })
  }

  init() {
    setupCanvas(this)
    setupEventListeners(this)
  }

  startGame() {
    this.resetGame()
    document.getElementById('continueBtn').style.display = 'none'
    SoundSystem.reset()
    this.player = createPlayer()
    this.entities.push(this.player)
    Matter.World.add(this.engine.world, this.player)
    spawnEntities(this.engine, this.entities, this.player, gameRules.venues.list[0])
    this.gameRunning = true
    document.getElementById('collectionBtn').style.display = 'block'
    deleteSave()
    updatePlayerInfo(this)
    updateSkillUI(this)
    updateSkinEntry(this)
    this.gameLoop()
  }

  loadGame() {
    const data = loadSaveData()
    if (!data || !data.player) return

    this.resetGame()
    SoundSystem.reset()
    this.gameRunning = true

    const r = data.player.circleRadius
    const playerConfig = gameRules.appearance.player
    this.player = Matter.Bodies.circle(
      data.player.x,
      data.player.y,
      r,
      {
        label: 'player',
        CM: data.player.CM,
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
    this.player.circleRadius = r
    this.player.evolving = false
    this.player.evolutionStartTime = 0
    this.player.lastLevel = data.player.lastLevel || 1
    this.player.controlsDisabled = false

    this.lastSwallowTime = 0
    this.entities.push(this.player)
    Matter.World.add(this.engine.world, this.player)

    for (const ed of data.entities || []) {
      const body = Matter.Bodies.circle(ed.x, ed.y, ed.circleRadius, {
        label: ed.label,
        CM: ed.CM,
        collisionFilter: { category: ed.label === 'predator' ? 0x0004 : 0x0002, mask: 0 }
      })
      body.circleRadius = ed.circleRadius
      Matter.World.add(this.engine.world, body)
      this.entities.push(body)
    }

    this.eatCount = data.game.eatCount || 0
    this.currentVenueIndex = data.game.currentVenueIndex || 0
    this.hasNeverDied = data.game.hasNeverDied !== false
    this.dashUseCount = data.game.dashUseCount || 0
    this.doubleEatCount = data.game.doubleEatCount || 0
    this.lastEatMoment = data.game.lastEatMoment || 0
    this.mana = data.game.mana != null ? data.game.mana : gameRules.skills.manaMax
    this.venueTransition = data.game.venueTransition || null

    this.lastSpawnTime = Date.now()
    document.getElementById('collectionBtn').style.display = 'block'
    updatePlayerInfo(this)
    updateSkillUI(this)
    updateSkinEntry(this)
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
    this.aiDetectionRange = gameRules.ai.detectionRange
    this.aiChaseProbability = gameRules.ai.chaseProbability
    this.aiMaxSpeed = gameRules.entities.maxSpeed
    this.viewWidth = gameRules.view.initialViewWidth
    this.moveDirection = null
    this.mouseDirection = null
    this.mana = gameRules.skills.manaMax
    this.speedBoostCooldown = 0
    this.speedBoostActive = false
    this.attractOverheat = 0
    this.currentVenueIndex = 0
    this.venueTransition = null
    this.dashUseCount = 0
    this.doubleEatCount = 0
    this.lastEatMoment = 0
    this.hasNeverDied = true
    this.lastSwallowTime = 0
    this.mouseScreenPos = null
    this.wheel = null
    this._touchId = null
  }

  gameOver() {
    this.hasNeverDied = false
    this.gameRunning = false
    deleteSave()
    SoundSystem.playGameOver()
    showGameOver(this)
  }

  setSkin(tier) {
    if (!tier) {
      this.activeSkin = null
      saveSkin(null)
      updateSkinEntry(this)
      return
    }
    if (!this.unlockedTiers || !this.unlockedTiers.has(tier.name)) return
    this.activeSkin = { name: tier.name, imagePath: tier.imagePath }
    saveSkin(this.activeSkin)
    updateSkinEntry(this)
  }

  clearSkin() {
    this.activeSkin = null
    saveSkin(null)
    updateSkinEntry(this)
  }

  tickDifficulty() {
    if (!this.player) return
    const level = calculateLevel(this.player.CM)
    const d = gameRules.difficulty

    const decay = Math.min(0.95, (level - 1) * d.spawnIntervalDecay)
    this.spawnInterval = Math.max(d.spawnIntervalMin, d.spawnIntervalBase * (1 - decay))

    this.aiDetectionRange = d.detectionBase + (level - 1) * d.detectionPerLevel
    this.aiChaseProbability = Math.min(0.35, d.chaseBase + (level - 1) * d.chasePerLevel)

    this.aiMaxSpeed = Math.min(gameRules.movement.maxEntitySpeed,
      d.entitySpeedBase + (level - 1) * d.entitySpeedPerLevel)

    this.predatorSpeedMult = 1 + (level - 1) * (d.predatorSpeedPerLevel / d.predatorSpeedBase)
  }

  updatePlayerInfo() {
    updatePlayerInfo(this)
    updateSkillUI(this)
  }

  gameLoop() {
    if (!this.gameRunning) return

    if (this.collectionOpen) {
      tickCollection(this)
      renderCollectionIfDirty(this)
      requestAnimationFrame(() => this.gameLoop())
      return
    }

    try {
      this.tickDifficulty()
      handleKeyboardMovement(this)
      updateEntities(this)
      checkAndSpawnEntities(this)

      if (this.speedBoostCooldown > 0) this.speedBoostCooldown--
      if (this.attractOverheat > 0) this.attractOverheat--

      tickBoost(this)
      if (this.speedBoostActive) SoundSystem.tickBoost()
      tickAttract(this)
      if (this.keys['e'] || this.keys['E']) SoundSystem.tickAttract()

      this.mana = Math.min(gameRules.skills.manaMax, this.mana + gameRules.skills.manaRegen)

      if (this._dangerFactor > 0.1) SoundSystem.tickDanger()

      Matter.Engine.update(this.engine, 1000 / 60)

      tickCollection(this)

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
            SoundSystem.playVenueTransition()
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

    autoSave(this)

    requestAnimationFrame(() => this.gameLoop())
  }
}

window.onload = () => {
  new CosmicDevourer()
}
