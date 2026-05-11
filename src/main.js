import './style.css'
import { Engine, Render, Bodies, World, Vector } from 'matter-js'
import gameRules from '../game_rules.js'

class CosmicDevourer {
  constructor() {
    this.validateGameRules()
    
    this.canvas = document.getElementById('gameCanvas')
    this.engine = Engine.create({
      // 移除重力，确保不会自动下坠
      gravity: {
        x: 0,
        y: 0,
        scale: 0
      }
    })
    this.render = Render.create({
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
    
    // 预加载图片
    this.loadedImages = {}
    this.preloadImages()
    
    // 添加自定义渲染回调
    this.setupCustomRender()
    
    this.player = null
    this.entities = []
    this.gameRunning = false
    this.keys = {
      ArrowUp: false,
      ArrowDown: false,
      ArrowLeft: false,
      ArrowRight: false
    }
    this.lastSpawnTime = 0
    this.baseSpawnInterval = gameRules.entities.spawnInterval // 基础生成间隔
    this.spawnInterval = this.baseSpawnInterval
    this.viewWidth = gameRules.view.initialViewWidth // 视角宽度，初始为1
    this.eatCount = 0 // 吃球计数
    this.lastEatTime = Date.now() // 上次吃球时间
    this.eatSpeed = 0 // 吃球速度（每秒吃球数）
    this.maxEntitySpeed = gameRules.movement.maxEntitySpeed // 星球最大速度限制
    this.init()
  }
  
  validateGameRules() {
    // 验证碰撞检测模式配置
    if (!['touch', 'cover'].includes(gameRules.collision.detectionMode)) {
      gameRules.collision.detectionMode = 'touch'
    }
    
    // 确保移动乘数存在
    if (!gameRules.movement.moveMultiplier) {
      gameRules.movement.moveMultiplier = 2
    }
  }

  // 生成远离玩家的随机位置
  getSpawnPosition() {
    const centerX = window.innerWidth / 2
    const centerY = window.innerHeight / 2
    
    // 生成在离玩家最小距离之外的位置
    const angle = Math.random() * Math.PI * 2
    const distance = gameRules.entities.minSpawnDistance + Math.random() * 500
    
    return {
      x: centerX + Math.cos(angle) * distance,
      y: centerY + Math.sin(angle) * distance
    }
  }

  // 根据玩家当前大小生成合适尺寸的球
  getSpawnSize() {
    const playerRadius = this.player ? this.player.circleRadius : gameRules.player.initialRadius
    const minSize = gameRules.entities.minSize
    const maxSize = gameRules.entities.maxSize
    const edibleRatio = gameRules.entities.edibleRatio || 0.65

    if (Math.random() < edibleRatio) {
      // 可吃球：大小为玩家半径的 20% ~ 90%
      return Math.max(minSize, playerRadius * (0.2 + Math.random() * 0.7))
    } else {
      // 中等/大球：大小为玩家半径的 60% ~ maxSize
      return Math.max(minSize, Math.min(maxSize, playerRadius * (0.6 + Math.random() * 1.5)))
    }
  }

  // 计算当前等级所需的 CM 值（随着等级提升而增加）
  getCmPerLevel(currentLevel) {
    // 每级比上一级多需要 cmPerLevelGrowth 的 CM 值
    // 例如：1 级需要 50，2 级需要 75，3 级需要 100...
    return gameRules.levels.initialCmPerLevel + (currentLevel - 1) * gameRules.levels.cmPerLevelGrowth
  }
  
  // 根据当前 CM 值计算等级
  calculateLevel(cm) {
    let level = 1
    let totalCmNeeded = 0
    let cmForThisLevel = this.getCmPerLevel(level)
    
    while (totalCmNeeded + cmForThisLevel <= cm) {
      totalCmNeeded += cmForThisLevel
      level++
      cmForThisLevel = this.getCmPerLevel(level)
    }
    
    return level
  }

  // 根据 CM 值获取进化等级名称
  getTierName(cm) {
    let tierName = gameRules.evolution[0].name
    for (let i = gameRules.evolution.length - 1; i >= 0; i--) {
      if (cm >= gameRules.evolution[i].cmRequired) {
        tierName = gameRules.evolution[i].name
        break
      }
    }
    return tierName
  }

  // 根据 CM 值获取对应进化等级的图片配置
  getTierConfig(cm) {
    let tier = gameRules.evolution[0]
    for (let i = gameRules.evolution.length - 1; i >= 0; i--) {
      if (cm >= gameRules.evolution[i].cmRequired) {
        tier = gameRules.evolution[i]
        break
      }
    }
    return {
      useImage: true,
      imagePath: tier.imagePath || gameRules.appearance.player.imagePath,
      imageWidth: tier.imageWidth || gameRules.appearance.player.imageWidth,
      imageHeight: tier.imageHeight || gameRules.appearance.player.imageHeight
    }
  }

  init() {
    this.setupCanvas()
    this.setupEventListeners()
    Matter.Render.run(this.render)
  }

  setupCanvas() {
    this.canvas.width = window.innerWidth
    this.canvas.height = window.innerHeight
  }

  setupEventListeners() {
    window.addEventListener('resize', () => {
      this.canvas.width = window.innerWidth
      this.canvas.height = window.innerHeight
      this.render.options.width = window.innerWidth
      this.render.options.height = window.innerHeight
    })

    this.canvas.addEventListener('click', (e) => {
      if (this.player) {
        const rect = this.canvas.getBoundingClientRect()
        const targetX = e.clientX - rect.left
        const targetY = e.clientY - rect.top
        this.movePlayer(targetX, targetY)
      }
    })

    // 添加键盘事件监听
    window.addEventListener('keydown', (e) => {
      if (this.keys.hasOwnProperty(e.key)) {
        this.keys[e.key] = true
      }
      if (e.key === 'q' || e.key === 'Q') {
        this.useSkill('dash')
      } else if (e.key === 'w' || e.key === 'W') {
        this.useSkill('shield')
      } else if (e.key === 'e' || e.key === 'E') {
        this.useSkill('attract')
      }
    })
    
    window.addEventListener('keyup', (e) => {
      if (this.keys.hasOwnProperty(e.key)) {
        this.keys[e.key] = false
      }
    })

    document.getElementById('startBtn').addEventListener('click', () => {
      document.getElementById('startScreen').style.display = 'none'
      this.startGame()
    })

    document.getElementById('restartBtn').addEventListener('click', () => {
      document.getElementById('gameOverScreen').style.display = 'none'
      this.startGame()
    })

    // 技能按钮事件
    document.getElementById('skill1').addEventListener('click', () => {
      this.useSkill('dash')
    })
    document.getElementById('skill2').addEventListener('click', () => {
      this.useSkill('shield')
    })
    document.getElementById('skill3').addEventListener('click', () => {
      this.useSkill('attract')
    })
  }

  preloadImages() {
    const entityConfig = gameRules.appearance.entity
    const predatorConfig = gameRules.appearance.predator
    const playerConfig = gameRules.appearance.player
    
    const loadImage = (path) => {
      if (!this.loadedImages[path]) {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => {
          console.log(`图片加载成功: ${path}`)
        }
        img.onerror = (err) => {
          console.error(`图片加载失败: ${path}`, err)
        }
        img.src = path
        this.loadedImages[path] = img
      }
    }
    
    if (entityConfig.useImage) {
      loadImage(entityConfig.imagePath)
    }
    
    if (predatorConfig.useImage) {
      loadImage(predatorConfig.imagePath)
    }
    
    if (playerConfig.useImage) {
      loadImage(playerConfig.imagePath)
    }
    
    // 预加载所有进化等级图片
    gameRules.evolution.forEach(tier => {
      if (tier.imagePath) {
        loadImage(tier.imagePath)
      }
    })
  }

  setupCustomRender() {
    const self = this
    let debugLogged = false
    
    // 保存原始渲染函数
    const originalAfterRender = this.render.afterRender
    
    this.render.afterRender = function() {
      // 调用原始渲染
      if (originalAfterRender) {
        originalAfterRender.call(this)
      }
      
      // 自定义渲染带圆形裁剪的图片
      const ctx = self.render.context
      
      // 调试信息（只输出一次）
      if (!debugLogged && self.entities.length > 0) {
        debugLogged = true
        console.log('实体数量:', self.entities.length)
        console.log('图片缓存:', self.loadedImages)
        console.log('实体示例:', self.entities[0])
      }
      
      self.entities.forEach(entity => {
        if (!entity.position || !entity.circleRadius) return
        
        const config = self.getTierConfig(entity.CM || 0)
        
        if (config && config.useImage) {
          const img = self.loadedImages[config.imagePath]
          if (img && img.complete) {
            const radius = entity.circleRadius
            const x = entity.position.x
            const y = entity.position.y
            
            ctx.save()
            
            ctx.beginPath()
            ctx.arc(x, y, radius, 0, Math.PI * 2)
            ctx.clip()
            
            const scale = radius * 2 / Math.min(config.imageWidth, config.imageHeight)
            const imageWidth = config.imageWidth * scale
            const imageHeight = config.imageHeight * scale
            
            const offsetX = (imageWidth - radius * 2) / 2
            const offsetY = (imageHeight - radius * 2) / 2
            
            ctx.drawImage(img, x - radius - offsetX, y - radius - offsetY, imageWidth, imageHeight)
            
            ctx.restore()
          }
        }
        
        // 为非玩家实体绘制尺寸对比指示边框
        if (entity.label !== 'player' && self.player) {
          const playerRadius = self.player.circleRadius
          const entityRadius = entity.circleRadius
          
          ctx.save()
          
          ctx.beginPath()
          ctx.arc(entity.position.x, entity.position.y, entityRadius + 4, 0, Math.PI * 2)
          
          if (entityRadius < playerRadius) {
            ctx.strokeStyle = 'rgba(0, 255, 100, 0.75)'
            ctx.lineWidth = 0.5
          } else {
            ctx.strokeStyle = 'rgba(255, 50, 50, 0.85)'
            ctx.lineWidth = 0.5
          }
          ctx.stroke()
          
          ctx.restore()
        }
      })
    }
  }

  startGame() {
    this.resetGame()
    this.createPlayer()
    this.spawnEntities()
    this.gameRunning = true
    this.updatePlayerInfo() // 初始化显示数据
    this.gameLoop()
  }

  resetGame() {
    Matter.World.clear(this.engine.world)
    this.entities = []
    this.player = null
  }

  createPlayer() {
    const playerConfig = gameRules.appearance.player
    const player = Bodies.circle(
      window.innerWidth / 2,
      window.innerHeight / 2,
      gameRules.player.initialRadius,
      {
        label: 'player',
        CM: gameRules.player.initialRadius * gameRules.devour.radiusToCmFactor,
        speed: gameRules.player.initialSpeed,
        render: playerConfig.useImage ? { visible: false } : {
          fillStyle: playerConfig.fillStyle,
          strokeStyle: playerConfig.strokeStyle,
          lineWidth: playerConfig.lineWidth
        },
        shield: false,
        dashCooldown: 0,
        attractCooldown: 0,
        collisionFilter: {
          category: 0x0001,
          mask: 0x0000
        },
        isInvincible: true
      }
    )
    player.circleRadius = gameRules.player.initialRadius
    player.speed = gameRules.player.initialSpeed
    this.player = player
    this.entities.push(player)
    Matter.World.add(this.engine.world, player)
    
    // 设置无敌时间结束计时器
    setTimeout(() => {
      if (this.player) {
        this.player.isInvincible = false
      }
    }, gameRules.player.invincibilityDuration)
  }

  spawnEntities() {
    const entityConfig = gameRules.appearance.entity
    
    for (let i = 0; i < gameRules.entities.initialCount; i++) {
      const size = this.getSpawnSize()
      const CM = size * gameRules.devour.radiusToCmFactor
      const hue = Math.random() * (entityConfig.hueMax - entityConfig.hueMin) + entityConfig.hueMin
      const color = `hsl(${hue}, ${entityConfig.saturation}%, ${entityConfig.lightness}%)`
      const spawnPos = this.getSpawnPosition()
      const entity = Bodies.circle(
        spawnPos.x,
        spawnPos.y,
        size,
        {
          label: 'entity',
          CM: CM,
          render: entityConfig.useImage ? { visible: false } : {
            fillStyle: color,
            strokeStyle: '#ffffff',
            lineWidth: 1
          },
          collisionFilter: {
            category: 0x0002,
            mask: 0x0000
          }
        }
      )
      entity.circleRadius = size
      
      // 设置随机的初始速度
      const angle = Math.random() * Math.PI * 2
      const speed = Math.random() * (gameRules.entities.maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
      Matter.Body.setVelocity(entity, {
        x: Math.cos(angle) * speed,
        y: Math.sin(angle) * speed
      })
      
      this.entities.push(entity)
      Matter.World.add(this.engine.world, entity)
    }

    // 生成一些更大的掠食者
    const predatorConfig = gameRules.appearance.predator
    
    for (let i = 0; i < gameRules.entities.initialPredatorCount; i++) {
      const size = Math.random() * (gameRules.entities.maxPredatorSize - gameRules.entities.minPredatorSize) + gameRules.entities.minPredatorSize
      const CM = size * gameRules.devour.radiusToCmFactor
      const hue = Math.random() * (predatorConfig.hueMax - predatorConfig.hueMin) + predatorConfig.hueMin
      const color = `hsl(${hue}, ${predatorConfig.saturation}%, ${predatorConfig.lightness}%)`
      const spawnPos = this.getSpawnPosition()
      const predator = Bodies.circle(
        spawnPos.x,
        spawnPos.y,
        size,
        {
          label: 'predator',
          CM: CM,
          render: predatorConfig.useImage ? { visible: false } : {
            fillStyle: color,
            strokeStyle: '#ff0000',
            lineWidth: 2
          },
          collisionFilter: {
            category: 0x0004,
            mask: 0x0000
          }
        }
      )
      predator.circleRadius = size
      
      // 设置随机的初始速度
      const angle = Math.random() * Math.PI * 2
      const speed = Math.random() * (gameRules.entities.maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
      Matter.Body.setVelocity(predator, {
        x: Math.cos(angle) * speed,
        y: Math.sin(angle) * speed
      })
      
      this.entities.push(predator)
      Matter.World.add(this.engine.world, predator)
    }
  }

  movePlayer(targetX, targetY) {
    if (!this.player) return
    
    const centerX = window.innerWidth / 2
    const centerY = window.innerHeight / 2
    
    // 计算点击位置与中心的偏移
    const offsetX = targetX - centerX
    const offsetY = targetY - centerY
    
    // 玩家保持在中心
    Matter.Body.setPosition(this.player, { x: centerX, y: centerY })
    
    // 保持移动速度一致，不受视角宽度影响
    // 玩家的实际移动速度应该保持不变，只是因为视角变宽而看起来变慢
    const baseMoveMultiplier = gameRules.movement.baseMoveMultiplier
    const baseSpeed = this.player.speed || gameRules.player.initialSpeed
    // 使用配置的移动乘数，确保无论等级多高，移动速度都保持一致
    const moveMultiplier = baseMoveMultiplier * baseSpeed * gameRules.movement.moveMultiplier
    
    this.entities.forEach(entity => {
      if (entity.label === 'entity' || entity.label === 'predator') {
        // 向相反方向移动
        const newX = entity.position.x - offsetX * moveMultiplier
        const newY = entity.position.y - offsetY * moveMultiplier
        Matter.Body.setPosition(entity, { x: newX, y: newY })
      }
    })
  }

  updateEntities() {
    const aiConfig = gameRules.ai
    const detectionRange = aiConfig.detectionRange
    const smallThreshold = aiConfig.smallSizeThreshold
    const chaseProb = aiConfig.chaseProbability
    
    this.entities.forEach(entity => {
      if (entity.label !== 'entity' && entity.label !== 'predator') return
      
      const radius = entity.circleRadius || 20
      const ex = entity.position.x
      const ey = entity.position.y
      
      // ========== 掠食者 AI：主动追踪最近的猎物 ==========
      if (entity.label === 'predator') {
        // 遍历所有实体（包括玩家），找最近的猎物
        let closestTarget = null
        let closestDist = detectionRange * 2
        let goRandom = false
        
        for (let i = 0; i < this.entities.length; i++) {
          const target = this.entities[i]
          if (!target || !target.position) continue
          if (target === entity) continue
          if (target.label !== 'entity' && target.label !== 'player') continue
          
          const tdx = ex - target.position.x
          const tdy = ey - target.position.y
          const tdist = Math.sqrt(tdx * tdx + tdy * tdy)
          
          if (tdist < closestDist && target.circleRadius < radius * gameRules.devour.sizeRatio) {
            closestDist = tdist
            closestTarget = target
          }
        }
        
        if (closestTarget && closestDist < detectionRange * 2 && Math.random() < chaseProb * 2) {
          // 追踪最近的猎物
          const tdx = ex - closestTarget.position.x
          const tdy = ey - closestTarget.position.y
          const tdist = Math.sqrt(tdx * tdx + tdy * tdy)
          if (tdist > 0) {
            const speed = Math.random() * (gameRules.entities.maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
            Matter.Body.setVelocity(entity, {
              x: (-tdx / tdist) * speed,
              y: (-tdy / tdist) * speed
            })
          }
        } else if (Math.random() < 0.02) {
          goRandom = true
        }
        
        if (goRandom) {
          const angle = Math.random() * Math.PI * 2
          const speed = Math.random() * (gameRules.entities.maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
          Matter.Body.setVelocity(entity, {
            x: Math.cos(angle) * speed,
            y: Math.sin(angle) * speed
          })
        }
        return
      }
      
      // ========== 普通球 AI ==========
      if (entity.label !== 'entity') return
      
      // 检测与玩家的距离
      const pdx = ex - this.player.position.x
      const pdy = ey - this.player.position.y
      const playerDist = Math.sqrt(pdx * pdx + pdy * pdy)
      
      // 小球：检测到玩家时逃跑
      if (radius <= smallThreshold && playerDist < detectionRange) {
        if (Math.random() < chaseProb * 1.5) {
          const speed = Math.random() * (gameRules.entities.maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
          if (playerDist > 0) {
            // 远离玩家
            Matter.Body.setVelocity(entity, {
              x: (pdx / playerDist) * speed,
              y: (pdy / playerDist) * speed
            })
          }
        }
        return
      }
      
      // 中大型球：追逐更小的、逃离更大的
      if (radius > smallThreshold) {
        let closestPrey = null
        let closestThreat = null
        let preyDist = detectionRange
        let threatDist = detectionRange
        
        for (let i = 0; i < this.entities.length; i++) {
          const target = this.entities[i]
          if (!target || !target.position) continue
          if (target === entity) continue
          if (target.label !== 'entity' && target.label !== 'player') continue
          
          const tdx = ex - target.position.x
          const tdy = ey - target.position.y
          const tdist = Math.sqrt(tdx * tdx + tdy * tdy)
          
          if (tdist >= detectionRange) continue
          
          // 比自己小足够多 -> 猎物
          if (target.circleRadius < radius * gameRules.devour.sizeRatio * 0.9) {
            if (tdist < preyDist) {
              preyDist = tdist
              closestPrey = { target, dx: tdx, dy: tdy, dist: tdist }
            }
          }
          // 比自己大足够多 -> 威胁
          if (target.circleRadius > radius * gameRules.devour.sizeRatio * 1.1) {
            if (tdist < threatDist) {
              threatDist = tdist
              closestThreat = { target, dx: tdx, dy: tdy, dist: tdist }
            }
          }
        }
        
        if (Math.random() < chaseProb) {
          const speed = Math.random() * (gameRules.entities.maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
          
          // 优先逃离威胁
          if (closestThreat) {
            const t = closestThreat
            if (t.dist > 0) {
              Matter.Body.setVelocity(entity, {
                x: (t.dx / t.dist) * speed * 1.3,
                y: (t.dy / t.dist) * speed * 1.3
              })
            }
          }
          // 没有威胁则追逐猎物
          else if (closestPrey) {
            const t = closestPrey
            if (t.dist > 0) {
              Matter.Body.setVelocity(entity, {
                x: (-t.dx / t.dist) * speed,
                y: (-t.dy / t.dist) * speed
              })
            }
          }
        }
        return
      }
      
      // 随机游走（保底）
      if (Math.random() < 0.02) {
        const angle = Math.random() * Math.PI * 2
        const speed = Math.random() * (gameRules.entities.maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
        Matter.Body.setVelocity(entity, {
          x: Math.cos(angle) * speed,
          y: Math.sin(angle) * speed
        })
      }
    })

    // 更新技能冷却
    if (this.player) {
      if (this.player.dashCooldown > 0) {
        this.player.dashCooldown--
      }
      if (this.player.attractCooldown > 0) {
        this.player.attractCooldown--
      }
    }
  }

  checkCollisions() {
    // 1. 检测玩家与其他实体的碰撞
    for (let i = 0; i < this.entities.length; i++) {
      const bodyOther = this.entities[i]
      
      if (!bodyOther || !bodyOther.position) {
        continue
      }
      
      if (bodyOther.label !== 'entity' && bodyOther.label !== 'predator') {
        continue
      }
      
      const dx = this.player.position.x - bodyOther.position.x
      const dy = this.player.position.y - bodyOther.position.y
      const distance = Math.sqrt(dx * dx + dy * dy)
      
      let shouldCheck = false
      if (gameRules.collision.detectionMode === 'cover') {
        const maxRadius = Math.max(this.player.circleRadius || 20, bodyOther.circleRadius || 20)
        shouldCheck = distance < maxRadius
      } else {
        shouldCheck = distance < (this.player.circleRadius || 20) + (bodyOther.circleRadius || 20)
      }
      
      if (shouldCheck) {
        if (bodyOther.label === 'entity') {
          if (bodyOther.circleRadius >= this.player.circleRadius) {
            // 对方比自己大或相等 → 危险
            if (!this.player.shield && !this.player.isInvincible) {
              this.gameOver()
            }
          } else {
            this.checkDevour(this.player, bodyOther)
          }
        } else if (bodyOther.label === 'predator') {
          this.checkPredatorCollision(this.player, bodyOther)
        }
      }
    }
    
    // 2. 检测球与球之间的碰撞（互相吞噬）
    for (let i = 0; i < this.entities.length; i++) {
      for (let j = i + 1; j < this.entities.length; j++) {
        const bodyA = this.entities[i]
        const bodyB = this.entities[j]
        
        if (!bodyA || !bodyB || !bodyA.position || !bodyB.position) {
          continue
        }
        
        // 跳过玩家
        if (bodyA.label === 'player' || bodyB.label === 'player') {
          continue
        }
        
        const dx = bodyA.position.x - bodyB.position.x
        const dy = bodyA.position.y - bodyB.position.y
        const distance = Math.sqrt(dx * dx + dy * dy)
        
        let shouldCheck = false
        if (gameRules.collision.detectionMode === 'cover') {
          const maxRadius = Math.max(bodyA.circleRadius || 20, bodyB.circleRadius || 20)
          shouldCheck = distance < maxRadius
        } else {
          shouldCheck = distance < (bodyA.circleRadius || 20) + (bodyB.circleRadius || 20)
        }
        
        if (shouldCheck) {
          // 普通球之间
          if (bodyA.label === 'entity' && bodyB.label === 'entity') {
            if (bodyA.circleRadius >= bodyB.circleRadius * gameRules.devour.sizeRatio) {
              this.checkEntityDevour(bodyA, bodyB)
            } else if (bodyB.circleRadius >= bodyA.circleRadius * gameRules.devour.sizeRatio) {
              this.checkEntityDevour(bodyB, bodyA)
            }
          }
          // 掠食者吃普通球
          else if (bodyA.label === 'predator' && bodyB.label === 'entity') {
            if (bodyA.circleRadius >= bodyB.circleRadius * gameRules.devour.sizeRatio) {
              this.checkEntityDevour(bodyA, bodyB)
            }
          }
          else if (bodyA.label === 'entity' && bodyB.label === 'predator') {
            if (bodyB.circleRadius >= bodyA.circleRadius * gameRules.devour.sizeRatio) {
              this.checkEntityDevour(bodyB, bodyA)
            }
          }
          // 掠食者之间
          else if (bodyA.label === 'predator' && bodyB.label === 'predator') {
            if (bodyA.circleRadius >= bodyB.circleRadius * gameRules.devour.sizeRatio) {
              this.checkEntityDevour(bodyA, bodyB)
            } else if (bodyB.circleRadius >= bodyA.circleRadius * gameRules.devour.sizeRatio) {
              this.checkEntityDevour(bodyB, bodyA)
            }
          }
        }
      }
    }
  }

  shrinkOtherEntities() {
    // 缩小其他球的大小（增加缩小比例）
    this.entities.forEach(entity => {
      if (entity.label === 'entity' || entity.label === 'predator') {
        const newRadius = Math.max(2, entity.circleRadius * gameRules.other.entityShrinkFactor)
        const scaleFactor = newRadius / entity.circleRadius
        Matter.Body.scale(entity, scaleFactor, scaleFactor)
        entity.circleRadius = newRadius
        entity.CM *= scaleFactor // 保持 CM 与半径成正比
      }
    })
  }

  increaseView() {
    // 增加视角，通过调整其他物体的大小和位置，实现等比例缩小
    const oldViewWidth = this.viewWidth
    
    // 大幅降低镜头拉宽的速度，实现更渐进的视角变化
    this.viewWidth = Math.min(this.viewWidth * gameRules.view.viewGrowthRate, gameRules.view.maxViewWidth) // 视角变宽，但限制最大值，大幅降低增长速率
    
    const scaleFactor = oldViewWidth / this.viewWidth // 计算缩放因子
    
    this.entities.forEach(entity => {
      if (entity.label === 'entity' || entity.label === 'predator') {
        // 缩小物体大小
        const newRadius = entity.circleRadius * scaleFactor
        const sizeScaleFactor = newRadius / entity.circleRadius
        Matter.Body.scale(entity, sizeScaleFactor, sizeScaleFactor)
        entity.circleRadius = newRadius
        entity.CM *= sizeScaleFactor // 保持 CM 与半径成正比
        
        // 调整物体位置，保持相对距离不变
        const dx = entity.position.x - window.innerWidth / 2
        const dy = entity.position.y - window.innerHeight / 2
        const newX = window.innerWidth / 2 + dx * scaleFactor
        const newY = window.innerHeight / 2 + dy * scaleFactor
        Matter.Body.setPosition(entity, { x: newX, y: newY })
        
        // 增加移动速度，营造视角变宽的感觉，但不超过最大限制
        entity.speed = Math.min(this.maxEntitySpeed, entity.speed * 1.1)
      }
    })
  }

  checkDevour(eater, prey) {
    // 降低体积增长速率，使增长更缓慢
    const originalCM = eater.CM
    eater.CM += prey.CM * gameRules.devour.cmGainFactor // 只添加所吃球 CM 值的一定比例
    
    // 根据等级计算新的半径（随着等级提升，升级所需的 CM 值越来越多）
    const maxRadius = gameRules.player.maxRadius // 最大大小限制
    const level = this.calculateLevel(eater.CM)
    const levelBasedRadius = gameRules.player.initialRadius + (level - 1) * gameRules.levels.radiusPerLevel
    const newRadius = Math.min(maxRadius, levelBasedRadius)
    const originalRadius = eater.circleRadius || gameRules.player.initialRadius
    const scaleFactor = newRadius / originalRadius
    
    // 确保缩放因子大于等于 1，防止变小，同时限制最大大小
    if (scaleFactor >= 1 && newRadius <= maxRadius) {
      Matter.Body.scale(eater, scaleFactor, scaleFactor)
      eater.circleRadius = newRadius
    } else {
      // 只有当视角还没有达到最大值时，才缩小其他球并增加视角
      if (this.viewWidth < gameRules.view.maxViewWidth) {
        this.shrinkOtherEntities()
        this.increaseView()
      }
    }
    
    // 更新吃球速度
    this.eatCount++
    const currentTime = Date.now()
    const timeElapsed = (currentTime - this.lastEatTime) / 1000 // 转换为秒
    
    if (timeElapsed > 0) {
      this.eatSpeed = this.eatCount / timeElapsed
      
      // 计算当前星球数量（排除玩家）
      const entityCount = this.entities.filter(entity => entity.label === 'entity' || entity.label === 'predator').length
      
      // 根据吃球速度和当前星球数量调整生成间隔
      // 吃的越快生成的越快，星球数量越少生成的越快
      const speedFactor = 1 + this.eatSpeed * 0.1
      const countFactor = Math.max(0.5, 1 / (1 + (30 - entityCount) * 0.05)) // 星球数量越少，因子越大
      
      this.spawnInterval = Math.max(gameRules.entities.minSpawnInterval, this.baseSpawnInterval / (speedFactor * countFactor))
    }
    
    this.lastEatTime = currentTime
    
    try {
      Matter.World.remove(this.engine.world, prey)
      const index = this.entities.indexOf(prey)
      if (index > -1) {
        this.entities.splice(index, 1)
      }
    } catch (error) {
      console.error('移除实体错误:', error)
    }
    
    this.updatePlayerInfo()

    // 随机生成新的小型生物
    if (Math.random() < 0.7) {
      this.spawnSmallEntity()
    }
  }

  checkEntityDevour(eater, prey) {
    // 普通球之间的吞噬，只增加 CM 和半径，不触发视角变化
    eater.CM += prey.CM * gameRules.devour.cmGainFactor
    
    // 增加球的半径（简化逻辑，直接按 CM 比例计算）
    const newRadius = Math.min(100, eater.circleRadius * 1.05)
    const scaleFactor = newRadius / eater.circleRadius
    Matter.Body.scale(eater, scaleFactor, scaleFactor)
    eater.circleRadius = newRadius
    
    // 移除被吃的球
    try {
      Matter.World.remove(this.engine.world, prey)
      const index = this.entities.indexOf(prey)
      if (index > -1) {
        this.entities.splice(index, 1)
      }
    } catch (error) {
      console.error('移除实体错误:', error)
    }
  }

  checkPredatorCollision(player, predator) {
    try {
      if (predator.CM >= player.CM) {
        // 掠食者比自己大或相等 → 危险
        if (!player.shield && !player.isInvincible) {
          this.gameOver()
        }
      } else {
        this.checkDevour(player, predator)
      }
    } catch (error) {
      console.error('掠食者碰撞错误:', error)
      this.gameOver()
    }
  }

  spawnSmallEntity() {
    const entityConfig = gameRules.appearance.entity
    
    const size = this.getSpawnSize()
    const CM = size * gameRules.devour.radiusToCmFactor
    const hue = Math.random() * (entityConfig.hueMax - entityConfig.hueMin) + entityConfig.hueMin
    const color = `hsl(${hue}, ${entityConfig.saturation}%, ${entityConfig.lightness}%)`
    const spawnPos = this.getSpawnPosition()
    const entity = Bodies.circle(
      spawnPos.x,
      spawnPos.y,
      size,
      {
        label: 'entity',
        CM: CM,
        render: entityConfig.useImage ? { visible: false } : {
          fillStyle: color,
          strokeStyle: '#ffffff',
          lineWidth: 1
        },
        collisionFilter: {
          category: 0x0002,
          mask: 0x0000
        }
      }
    )
    entity.circleRadius = size
    
    // 设置随机的初始速度
    const angle = Math.random() * Math.PI * 2
    const speed = Math.random() * (gameRules.entities.maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
    Matter.Body.setVelocity(entity, {
      x: Math.cos(angle) * speed,
      y: Math.sin(angle) * speed
    })
    
    this.entities.push(entity)
    Matter.World.add(this.engine.world, entity)
  }

  useSkill(skill) {
    if (!this.player) return

    switch (skill) {
      case 'dash':
        if (this.player.dashCooldown === 0) {
          const velocity = Matter.Vector.magnitude(this.player.velocity)
          if (velocity > 0) {
            const direction = Matter.Vector.normalise(this.player.velocity)
            Matter.Body.applyForce(this.player, this.player.position, {
              x: direction.x * gameRules.skills.dash.force,
              y: direction.y * gameRules.skills.dash.force
            })
            this.player.dashCooldown = gameRules.skills.dash.cooldown
          }
        }
        break
      case 'shield':
        this.player.shield = true
        setTimeout(() => {
          if (this.player) {
            this.player.shield = false
          }
        }, gameRules.skills.shield.duration)
        break
      case 'attract':
        if (this.player.attractCooldown === 0) {
          this.entities.forEach(entity => {
            if (entity.label === 'entity' && entity.CM < this.player.CM * gameRules.devour.sizeRatio) {
              const dx = this.player.position.x - entity.position.x
              const dy = this.player.position.y - entity.position.y
              const distance = Math.sqrt(dx * dx + dy * dy)
              if (distance < gameRules.skills.attract.range) {
                const forceX = (dx / distance) * gameRules.skills.attract.force
                const forceY = (dy / distance) * gameRules.skills.attract.force
                Matter.Body.applyForce(entity, entity.position, { x: forceX, y: forceY })
              }
            }
          })
          this.player.attractCooldown = gameRules.skills.attract.cooldown
        }
        break
    }
  }

  updatePlayerInfo() {
    document.getElementById('cmValue').textContent = `CM: ${Math.round(this.player.CM)}`
    const level = this.calculateLevel(this.player.CM)
    const tierName = this.getTierName(this.player.CM)
    document.getElementById('level').textContent = `等级: ${level} (${tierName})`
    
    // 计算当前星球数量（排除玩家）
    const entityCount = this.entities.filter(entity => entity.label === 'entity' || entity.label === 'predator').length
    
    // 显示吃球速度、生成间隔、当前星球数量和移动速度
    document.getElementById('eatSpeed').textContent = `吃球速度: ${this.eatSpeed.toFixed(1)}/秒`
    document.getElementById('spawnInterval').textContent = `生成间隔: ${Math.round(this.spawnInterval)}ms`
    document.getElementById('entityCount').textContent = `星球数量: ${entityCount}`
    // 确保移动速度正确显示
    const moveSpeed = this.player.speed || gameRules.player.initialSpeed
    document.getElementById('moveSpeed').textContent = `移动速度: ${moveSpeed}`
  }

  gameOver() {
    this.gameRunning = false
    document.getElementById('finalScore').textContent = `最终CM: ${Math.round(this.player.CM)}`
    document.getElementById('gameOverScreen').style.display = 'flex'
  }

  handleKeyboardMovement() {
    if (!this.player) return
    
    const centerX = window.innerWidth / 2
    const centerY = window.innerHeight / 2
    let targetX = centerX
    let targetY = centerY
    
    // 键盘移动距离保持不变，视角变宽的效果通过movePlayer中的逻辑实现
    const baseMoveDistance = gameRules.movement.baseMoveDistance
    
    // 计算移动方向
    if (this.keys.ArrowUp) targetY -= baseMoveDistance
    if (this.keys.ArrowDown) targetY += baseMoveDistance
    if (this.keys.ArrowLeft) targetX -= baseMoveDistance
    if (this.keys.ArrowRight) targetX += baseMoveDistance
    
    // 如果有移动
    if (targetX !== centerX || targetY !== centerY) {
      this.movePlayer(targetX, targetY)
      this.moveDirection = {
        x: targetX - centerX,
        y: targetY - centerY
      }
    } else {
      this.moveDirection = null
    }
  }

  checkAndSpawnEntities() {
    if (!this.player) return
    
    const currentTime = Date.now()
    
    // 每1秒生成一次新星球
    if (currentTime - this.lastSpawnTime >= this.spawnInterval) {
      this.lastSpawnTime = currentTime
      
      // 生成数量与视角宽度成正比，视角越宽生成越多
      const spawnCount = Math.max(gameRules.entities.spawnCountBase, Math.floor(gameRules.entities.spawnCountBase * this.viewWidth))
      
      const entityConfig = gameRules.appearance.entity
      
      for (let i = 0; i < spawnCount; i++) {
        const size = this.getSpawnSize()
        const CM = size * gameRules.devour.radiusToCmFactor
        const hue = Math.random() * (entityConfig.hueMax - entityConfig.hueMin) + entityConfig.hueMin
        const color = `hsl(${hue}, ${entityConfig.saturation}%, ${entityConfig.lightness}%)`
        
        // 在玩家周围的屏幕外生成，视角越宽，生成范围越大
        const playerX = this.player.position.x
        const playerY = this.player.position.y
        
        // 随机生成在玩家周围的屏幕外位置，视角越宽，距离越远
        let x, y
        const angle = Math.random() * Math.PI * 2
        const distance = 500 * this.viewWidth + Math.random() * 500 * this.viewWidth
        
        x = playerX + Math.cos(angle) * distance
        y = playerY + Math.sin(angle) * distance
        
        const entity = Bodies.circle(
          x,
          y,
          size,
          {
            label: 'entity',
            CM: CM,
            render: entityConfig.useImage ? { visible: false } : {
              fillStyle: color,
              strokeStyle: '#ffffff',
              lineWidth: 1
            },
            collisionFilter: {
              category: 0x0002,
              mask: 0x0000
            }
          }
        )
        entity.circleRadius = size
        
        // 设置随机的初始速度
        const velocityAngle = Math.random() * Math.PI * 2
        const speed = Math.random() * (gameRules.entities.maxSpeed - gameRules.entities.minSpeed) + gameRules.entities.minSpeed
        Matter.Body.setVelocity(entity, {
          x: Math.cos(velocityAngle) * speed,
          y: Math.sin(velocityAngle) * speed
        })
        
        this.entities.push(entity)
        Matter.World.add(this.engine.world, entity)
      }
    }
  }

  gameLoop() {
    if (!this.gameRunning) return

    try {
      // 处理键盘移动
      this.handleKeyboardMovement()
      
      // 确保玩家始终在屏幕中心
      if (this.player) {
        const centerX = window.innerWidth / 2
        const centerY = window.innerHeight / 2
        Matter.Body.setPosition(this.player, { x: centerX, y: centerY })
      }
      
      // 检查并刷新新星球
      this.checkAndSpawnEntities()
      
      this.updateEntities()
      this.checkCollisions()
      Matter.Engine.update(this.engine)
      
      // 在 Matter.js 渲染后绘制圆形图片
      this.renderImages()
    } catch (error) {
      console.error('游戏循环错误:', error)
    }
    
    requestAnimationFrame(() => this.gameLoop())
  }

  renderImages() {
    const ctx = this.render.context
    
    this.entities.forEach(entity => {
      if (!entity.position || !entity.circleRadius) return
      
      const config = this.getTierConfig(entity.CM || 0)
      
      if (config && config.useImage) {
        const img = this.loadedImages[config.imagePath]
        if (img && img.complete) {
          const radius = entity.circleRadius
          const x = entity.position.x
          const y = entity.position.y
          
          ctx.save()
          
          ctx.beginPath()
          ctx.arc(x, y, radius, 0, Math.PI * 2)
          ctx.clip()
          
          const scale = radius * 2 / Math.min(config.imageWidth, config.imageHeight)
          const imageWidth = config.imageWidth * scale
          const imageHeight = config.imageHeight * scale
          
          const offsetX = (imageWidth - radius * 2) / 2
          const offsetY = (imageHeight - radius * 2) / 2
          
          ctx.drawImage(img, x - radius - offsetX, y - radius - offsetY, imageWidth, imageHeight)
          
          ctx.restore()
        }
      }
      
      // 为非玩家实体绘制尺寸对比指示边框
      if (entity.label !== 'player' && this.player) {
        const playerRadius = this.player.circleRadius
        const entityRadius = entity.circleRadius
        
        ctx.save()
        
        ctx.beginPath()
        ctx.arc(entity.position.x, entity.position.y, entityRadius + 4, 0, Math.PI * 2)
        
        if (entityRadius < playerRadius) {
            ctx.strokeStyle = 'rgba(0, 255, 100, 0.75)'
            ctx.lineWidth = 0.5
          } else {
            ctx.strokeStyle = 'rgba(255, 50, 50, 0.85)'
            ctx.lineWidth = 0.5
          }
          ctx.stroke()
          
          ctx.restore()
        }
      })
    
    // 绘制移动方向箭头
    this.drawMoveArrow(ctx)
  }

  drawMoveArrow(ctx) {
    if (!this.moveDirection || !this.player) return
    
    const centerX = window.innerWidth / 2
    const centerY = window.innerHeight / 2
    const radius = this.player.circleRadius
    
    // 计算箭头方向
    const dx = this.moveDirection.x
    const dy = this.moveDirection.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    
    if (distance === 0) return
    
    // 箭头从玩家边缘开始
    const arrowStartX = centerX + (dx / distance) * radius
    const arrowStartY = centerY + (dy / distance) * radius
    
    // 箭头长度
    const arrowLength = radius * 1.5
    const arrowEndX = arrowStartX + (dx / distance) * arrowLength
    const arrowEndY = arrowStartY + (dy / distance) * arrowLength
    
    // 箭头宽度
    const arrowWidth = 8
    
    // 计算垂直于箭头方向的向量
    const perpX = -dy / distance
    const perpY = dx / distance
    
    // 箭头两边的点
    const leftX = arrowEndX - (dx / distance) * arrowWidth + perpX * arrowWidth
    const leftY = arrowEndY - (dy / distance) * arrowWidth + perpY * arrowWidth
    const rightX = arrowEndX - (dx / distance) * arrowWidth - perpX * arrowWidth
    const rightY = arrowEndY - (dy / distance) * arrowWidth - perpY * arrowWidth
    
    ctx.save()
    
    // 设置白色半透明样式（更加透明）
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'
    ctx.lineWidth = 2
    
    // 绘制箭头线
    ctx.beginPath()
    ctx.moveTo(arrowStartX, arrowStartY)
    ctx.lineTo(arrowEndX, arrowEndY)
    ctx.stroke()
    
    // 绘制箭头头部
    ctx.beginPath()
    ctx.moveTo(arrowEndX, arrowEndY)
    ctx.lineTo(leftX, leftY)
    ctx.lineTo(rightX, rightY)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    
    ctx.restore()
  }
}

// 启动游戏
window.onload = () => {
  new CosmicDevourer()
}