import './style.css'
import Matter from 'matter-js'
import gameRules from '../game_rules.js'

import { validateGameRules } from './core/ConfigValidator.js'
import { preloadImages } from './core/ResourceLoader.js'
import { createPlayer, handleKeyboardMovement } from './entities/Player.js'
import { spawnEntities, checkAndSpawnEntities, respawnForVenue, spawnVenueBoss, updateVenueBossAI } from './entities/EntitySpawner.js'
import { updateEntities } from './systems/AISystem.js'
import { checkCollisions } from './systems/CollisionSystem.js'
import { renderImages } from './rendering/ImageRenderer.js'
import { setupEventListeners } from './input/InputManager.js'
import { updatePlayerInfo, updateSkillUI, showGameOver, showVenueTransition, updateSkinEntry } from './ui/HUD.js'
import { initCollection, tickCollection, renderCollectionIfDirty, toggleCollection } from './ui/CollectionPanel.js'
import { setupCanvas } from './core/SetupCanvas.js'
import { tickBoost, tickAttract } from './systems/SkillSystem.js'
import { calculateLevel, getTierForCm } from './systems/LevelSystem.js'
import { SoundSystem } from './systems/SoundSystem.js'
import { hasSave, saveGame, loadSaveData, deleteSave, autoSave, saveSkin, loadSkin } from './systems/SaveSystem.js'
import { releaseToPool, clearPool } from './systems/ObjectPool.js'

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
    this._boss = null
    this._bossDefeated = false
    this._bossCleared = false
    this._frameCount = 0
    this._lastFrameTime = 0
    this._bullets = []
    this._bossBullets = []
    this._bossItems = []
    this._bulletAmmo = 0
    this._bossLastShoot = 0
    this._bossLastItem = 0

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
      let label = ed.label
      if (label === 'entity') label = 'robot'
      if (label === 'predator') label = 'robot'
      const category = 0x0002
      const body = Matter.Bodies.circle(ed.x, ed.y, ed.circleRadius, {
        label,
        CM: ed.CM,
        collisionFilter: { category, mask: 0 }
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

  _tryVenueTransition() {
    const venueList = gameRules.venues.list
    const nextIdx = this.currentVenueIndex + 1
    if (nextIdx < venueList.length && this.player && this.player.CM >= venueList[nextIdx].minCm) {
      if (!this._bossCleared && !this._boss) {
        this._boss = spawnVenueBoss(this, this.engine, this.entities, this.player)
        showBossIntro(this)
        return
      }
      this._doVenueTransition(nextIdx, venueList)
    }
  }

  _doVenueTransition(nextIdx, venueList) {
    this.venueTransition = {
      from: this.currentVenueIndex,
      to: nextIdx,
      startTime: Date.now(),
      duration: gameRules.venues.transitionDuration
    }
    this.currentVenueIndex = nextIdx
    this._boss = null
    this._bossCleared = false
    this._bossDefeated = false
    respawnForVenue(this.engine, this.entities, this.player, venueList[nextIdx])
    showVenueTransition(this)
    SoundSystem.playVenueTransition()
  }

  resetGame() {
    Matter.World.clear(this.engine.world)
    clearPool()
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
    this._lastFrameTime = 0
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

  gameWin() {
    this.gameRunning = false
    deleteSave()
    const screen = document.getElementById('winScreen')
    document.getElementById('winScore').textContent =
      `最终 CM: ${Math.round(this.player.CM)} | 等级: ${calculateLevel(this.player.CM)}`

    const cm = this.player ? this.player.CM : 0
    let story = null
    for (const s of gameRules.destinyStories) {
      if (cm < s.maxCm) { story = s; break }
    }
    if (!story) story = gameRules.destinyStories[gameRules.destinyStories.length - 1]

    const easterEggs = [
      '「你所吞噬的每一颗星球，都化作了宇宙的记忆。」',
      '「星辰大海的尽头，是你内心深处的那束光。」',
      '「宇宙曾说：要有光。你回答说：我先吃了。」',
      '「黑洞穷尽一生寻找答案，而你就是那个答案。」',
      '「42——宇宙的终极答案，现在由你来书写。」',
      '「吞噬并非终结，而是另一种形式的创生。」',
      '「群星归位之时，寰宇吞噬体降临。」',
      '「你已遍历星辰，愿宇宙温柔待你。」',
      '「热寂远未到来，你的传奇刚刚开始。」',
      '「一花一世界，一球一乾坤。」',
    ]
    document.getElementById('winTitle').textContent = '🌌 ' + (story ? story.title : '宇宙吞噬者')

    const storyEl = document.getElementById('winStory')
    if (storyEl) {
      const endingText = gameRules.story ? gameRules.story.ending : ''
      storyEl.textContent = story ? (story.story + '\n\n' + endingText) : endingText
      storyEl.style.display = 'block'
    }

    document.getElementById('winEasterEgg').textContent =
      easterEggs[Math.floor(Math.random() * easterEggs.length)]
    screen.style.display = 'block'
    this._winAnim = { start: Date.now() }
    this._winLoop = () => {
      if (!document.getElementById('winScreen').style.display ||
          document.getElementById('winScreen').style.display === 'none') return
      this._drawWinEffects()
      requestAnimationFrame(this._winLoop)
    }
    requestAnimationFrame(this._winLoop)
    document.getElementById('winRestartBtn').addEventListener('click', () => {
      screen.style.display = 'none'
      if (this._winLoop) this._winLoop = null
      this.startGame()
    }, { once: true })
    SoundSystem.playGameOver()
  }

  _drawWinEffects() {
    const canvas = document.getElementById('winCanvas')
    if (!canvas) return
    const W = window.innerWidth
    const H = window.innerHeight
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    const t = (Date.now() - (this._winAnim ? this._winAnim.start : Date.now())) * 0.001

    ctx.fillStyle = 'rgba(0, 0, 10, 0.25)'
    ctx.fillRect(0, 0, W, H)

    if (!this._winParticles) {
      this._winParticles = []
      for (let i = 0; i < 120; i++) {
        this._winParticles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: Math.random() * 2.5 + 0.5,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8,
          life: Math.random() * 3 + 1,
          hue: Math.random() * 60 + 30
        })
      }
    }

    this._winParticles.forEach(p => {
      p.x += p.vx
      p.y += p.vy
      if (p.x < 0) p.x = W
      if (p.x > W) p.x = 0
      if (p.y < 0) p.y = H
      if (p.y > H) p.y = 0
      p.life -= 0.005
      if (p.life <= 0) {
        p.x = Math.random() * W
        p.y = Math.random() * H
        p.life = Math.random() * 3 + 1
      }
      const alpha = Math.min(1, p.life) * 0.7
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${alpha})`
      ctx.fill()
    })

    const cx = W / 2
    const cy = H / 2
    const bigR = Math.min(W, H) * 0.2
    for (let i = 0; i < 6; i++) {
      const ringR = bigR * (1.2 + i * 0.3) + Math.sin(t * 0.5 + i) * 40
      const ringAlpha = 0.08 - i * 0.012
      if (ringAlpha <= 0) continue
      ctx.beginPath()
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(255, 215, 0, ${ringAlpha})`
      ctx.lineWidth = 2
      ctx.stroke()
    }

    for (let i = 0; i < 40; i++) {
      const angle = t * (0.3 + i * 0.08) + i * 0.5
      const orbitR = bigR * (1.3 + Math.sin(i) * 0.4)
      const ox = cx + Math.cos(angle) * orbitR
      const oy = cy + Math.sin(angle) * orbitR
      ctx.beginPath()
      ctx.arc(ox, oy, 1.5 + Math.sin(t + i) * 0.8, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255, 255, 200, ${0.4 + Math.sin(t * 2 + i) * 0.3})`
      ctx.fill()
    }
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
    this.currentLevel = level

    const d = gameRules.difficulty

    const decay = Math.min(0.95, (level - 1) * d.spawnIntervalDecay)
    this.spawnInterval = Math.max(d.spawnIntervalMin, d.spawnIntervalBase * (1 - decay))

    this.aiDetectionRange = d.detectionBase + (level - 1) * d.detectionPerLevel
    this.aiChaseProbability = Math.min(0.35, d.chaseBase + (level - 1) * d.chasePerLevel)

    this.aiMaxSpeed = Math.min(gameRules.movement.maxEntitySpeed,
      d.entitySpeedBase + (level - 1) * d.entitySpeedPerLevel)
  }

  updatePlayerInfo() {
    updatePlayerInfo(this)
    updateSkillUI(this)
  }

  gameLoop(timestamp) {
    if (!this.gameRunning) return

    const now = timestamp || performance.now()
    const dt = this._lastFrameTime ? Math.min((now - this._lastFrameTime) / 1000, 0.1) : 1 / 60
    this._lastFrameTime = now
    this.dt = dt

    if (this.collectionOpen) {
      tickCollection(this)
      renderCollectionIfDirty(this)
      requestAnimationFrame((ts) => this.gameLoop(ts))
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

      if (this.player && this.player.CM >= gameRules.winCm) {
        this.gameWin()
        return
      }

      if (this.player && this.player.evolving) {
        const elapsed = Date.now() - this.player.evolutionStartTime
        if (elapsed >= gameRules.player.evolutionDuration) {
          this.player.evolving = false
          this.player.controlsDisabled = false

          const tier = getTierForCm(this.player.CM)
          if (tier && this.unlockedTiers.has(tier.name)) {
            this.activeSkin = { name: tier.name, imagePath: tier.imagePath }
            saveSkin(this.activeSkin)
            updateSkinEntry(this)
          }

          this._tryVenueTransition()
        }
      }

      if (this.player && this._boss) {
        updateVenueBossAI(this._boss, this)

        const now = Date.now()
        if (now - this._bossLastItem > gameRules.bosses.itemSpawnInterval) {
          this._bossLastItem = now
          spawnBossItem(this)
        }
        if (now - this._bossLastShoot > gameRules.bosses.bossShootInterval) {
          this._bossLastShoot = now
          shootBossBullet(this)
        }

        if (this.keys[' '] && this._bulletAmmo > 0) {
          this._bulletAmmo--
          shootPlayerBullet(this)
          this.keys[' '] = false
        }

        updateBullets(this)
        updateBossBullets(this)
        checkBulletBossHits(this)

        if (this._boss.hp <= 0) {
          Matter.World.remove(this.engine.world, this._boss)
          const idx = this.entities.indexOf(this._boss)
          if (idx >= 0) this.entities.splice(idx, 1)
          const reward = Math.round(this._boss.maxHp * gameRules.bosses.cmRewardFactor)
          this.player.CM += reward
          this._boss = null
          this._bossDefeated = true
          this._bossCleared = true
          this._bullets = []
          this._bossBullets = []
          this._bossItems = []
          this._bulletAmmo = 0
          SoundSystem.playKnockback()
        }
      }
      if (this._bossCleared && (!this.player || !this.player.evolving)) {
        this._tryVenueTransition()
      }

      if (this._boss) {
        const pr = this.player.circleRadius
        const br = this._boss.circleRadius
        const rsum = pr + br
        const dx = this.player.position.x - this._boss.position.x
        const dy = this.player.position.y - this._boss.position.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < rsum && this._boss.hp > 0) {
          const nx = dx / (dist || 1)
          const ny = dy / (dist || 1)
          Matter.Body.setPosition(this._boss, {
            x: this._boss.position.x + nx * (rsum - dist + 30),
            y: this._boss.position.y + ny * (rsum - dist + 30)
          })
          if (br >= pr && !this.player.shield && !this.player.isInvincible && !this.player.evolving) {
            this.gameOver()
            this._boss = null
            this._bossCleared = false
            this._bullets = []
            this._bossBullets = []
            this._bossItems = []
            this._bulletAmmo = 0
          }
        }

        for (let i = this._bossBullets.length - 1; i >= 0; i--) {
          const bb = this._bossBullets[i]
          const bdx = this.player.position.x - bb.x
          const bdy = this.player.position.y - bb.y
          const bdist = Math.sqrt(bdx * bdx + bdy * bdy)
          if (bdist < pr + bb.r) {
            this._bossBullets.splice(i, 1)
            if (!this.player.shield && !this.player.isInvincible && !this.player.evolving) {
              this.gameOver()
            }
          }
        }
      }

      if (this.player) {
        boundBounce(this.player)
      }

      this.entities.forEach(e => {
        if (e.label === 'robot') {
          boundBounce(e)
        }
      })

      checkCollisions(this)

      renderImages(this)
    } catch (error) {
      console.error('游戏循环错误:', error)
    }

    if (this._frameCount == null) this._frameCount = 0
    this._frameCount++
    if (this._frameCount % 30 === 0) {
      autoSave(this)
    }
    if (this._frameCount % 60 === 0 && this.player && this.entities.length > 50) {
      const px = this.player.position.x
      const py = this.player.position.y
      const cullDist = 2000
      for (let i = this.entities.length - 1; i >= 0; i--) {
        const e = this.entities[i]
        if (!e.position || e.label === 'player' || e.label === 'venueBoss') continue
        const dx = e.position.x - px
        const dy = e.position.y - py
        if (dx * dx + dy * dy > cullDist * cullDist) {
          releaseToPool(this.engine, this.entities, e)
        }
      }
    }

    requestAnimationFrame((ts) => this.gameLoop(ts))
  }

  spawnBossItem() {
    const cfg = gameRules.bosses
    const px = this.player.position.x
    const py = this.player.position.y
    const angle = Math.random() * Math.PI * 2
    const dist = 300 + Math.random() * 400
    const margin = 50
    this._bossItems.push({
      x: Math.max(margin, Math.min(gameRules.world.width - margin, px + Math.cos(angle) * dist)),
      y: Math.max(margin, Math.min(gameRules.world.height - margin, py + Math.sin(angle) * dist)),
      r: 10,
      ammo: 1 + Math.floor(Math.random() * 2),
      pulse: Math.random() * Math.PI * 2
    })
  }

  shootPlayerBullet() {
    if (!this._boss) return
    const cfg = gameRules.bosses
    const dx = this._boss.position.x - this.player.position.x
    const dy = this._boss.position.y - this.player.position.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < 1) return
    this._bullets.push({
      x: this.player.position.x,
      y: this.player.position.y,
      vx: (dx / dist) * cfg.bulletSpeed,
      vy: (dy / dist) * cfg.bulletSpeed,
      r: cfg.bulletSize,
      life: dist / cfg.bulletSpeed
    })
  }

  shootBossBullet() {
    const cfg = gameRules.bosses
    const dx = this.player.position.x - this._boss.position.x
    const dy = this.player.position.y - this._boss.position.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < 1) return
    const baseAngle = Math.atan2(dy, dx)
    for (let i = 0; i < 3; i++) {
      const spread = (i - 1) * 0.25
      const angle = baseAngle + spread
      this._bossBullets.push({
        x: this._boss.position.x,
        y: this._boss.position.y,
        vx: Math.cos(angle) * cfg.bossBulletSpeed,
        vy: Math.sin(angle) * cfg.bossBulletSpeed,
        r: cfg.bossBulletSize,
        life: 300
      })
    }
  }
}

function spawnBossItem(game) { game.spawnBossItem() }
function shootPlayerBullet(game) { game.shootPlayerBullet() }
function shootBossBullet(game) { game.shootBossBullet() }

function showBossIntro(game) {
  const venueList = gameRules.venues.list
  const curVenue = venueList[Math.min(game.currentVenueIndex || 0, venueList.length - 1)]
  if (!curVenue || !curVenue.bossName) return

  const el = document.getElementById('bossIntro')
  document.getElementById('bossIntroName').textContent = curVenue.bossName
  const img = document.getElementById('bossIntroImg')
  if (curVenue.bossImage) {
    img.src = curVenue.bossImage
    img.style.display = ''
  } else {
    img.style.display = 'none'
  }
  el.style.display = 'flex'
  el.style.animation = 'none'
  void el.offsetWidth
  el.style.animation = 'bossIntroAnim 3s ease-out forwards'
  setTimeout(() => { el.style.display = 'none' }, 3000)
}

function updateBullets(game) {
  for (let i = game._bullets.length - 1; i >= 0; i--) {
    const b = game._bullets[i]
    b.x += b.vx
    b.y += b.vy
    b.life--
    if (b.life <= 0) game._bullets.splice(i, 1)
  }
}

function updateBossBullets(game) {
  for (let i = game._bossBullets.length - 1; i >= 0; i--) {
    const b = game._bossBullets[i]
    b.x += b.vx
    b.y += b.vy
    b.life--
    if (b.life <= 0) game._bossBullets.splice(i, 1)
  }
}

function checkBulletBossHits(game) {
  if (!game._boss) return
  const cfg = gameRules.bosses
  const br = game._boss.circleRadius
  for (let i = game._bullets.length - 1; i >= 0; i--) {
    const b = game._bullets[i]
    const dx = b.x - game._boss.position.x
    const dy = b.y - game._boss.position.y
    if (dx * dx + dy * dy < (br + b.r) * (br + b.r)) {
      game._boss.hp = Math.max(0, game._boss.hp - cfg.bulletDamage)
      game._boss.damageFlash = cfg.damageFlash
      game._bullets.splice(i, 1)
    }
  }
}

function boundBounce(body) {
  const r = body.circleRadius || 10
  const w = gameRules.world.width
  const h = gameRules.world.height
  const v = body.velocity || { x: 0, y: 0 }
  const p = body.position

  if (p.x - r < 0) {
    Matter.Body.setPosition(body, { x: r, y: p.y })
    if (v.x < 0) Matter.Body.setVelocity(body, { x: -v.x, y: v.y })
  }
  if (p.x + r > w) {
    Matter.Body.setPosition(body, { x: w - r, y: p.y })
    if (v.x > 0) Matter.Body.setVelocity(body, { x: -v.x, y: v.y })
  }
  if (p.y - r < 0) {
    Matter.Body.setPosition(body, { x: p.x, y: r })
    if (v.y < 0) Matter.Body.setVelocity(body, { y: -v.y, x: v.x })
  }
  if (p.y + r > h) {
    Matter.Body.setPosition(body, { x: p.x, y: h - r })
    if (v.y > 0) Matter.Body.setVelocity(body, { y: -v.y, x: v.x })
  }
}

window.onload = () => {
  if (gameRules.story) {
    const storyEl = document.getElementById('storyIntro')
    if (storyEl) storyEl.textContent = gameRules.story.intro + '\n\n' + gameRules.story.chapter
  }
  new CosmicDevourer()
}
