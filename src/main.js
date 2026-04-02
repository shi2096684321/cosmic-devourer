import './style.css'
import { Engine, Render, Bodies, World, Vector } from 'matter-js'

class CosmicDevourer {
  constructor() {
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
    this.baseSpawnInterval = 1000 // 基础生成间隔
    this.spawnInterval = this.baseSpawnInterval
    this.viewWidth = 1 // 视角宽度，初始为1
    this.eatCount = 0 // 吃球计数
    this.lastEatTime = Date.now() // 上次吃球时间
    this.eatSpeed = 0 // 吃球速度（每秒吃球数）
    this.maxEntitySpeed = 1 // 星球最大速度限制
    this.init()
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

  startGame() {
    this.resetGame()
    this.createPlayer()
    this.spawnEntities()
    this.gameRunning = true
    this.gameLoop()
  }

  resetGame() {
    Matter.World.clear(this.engine.world)
    this.entities = []
    this.player = null
  }

  createPlayer() {
    const player = Bodies.circle(
      window.innerWidth / 2,
      window.innerHeight / 2,
      25,
      {
        label: 'player',
        CM: 10,
        speed: 2,
        render: {
          fillStyle: '#ffcc00',
          strokeStyle: '#ffffff',
          lineWidth: 4
        },
        shield: false,
        dashCooldown: 0,
        attractCooldown: 0
      }
    )
    player.circleRadius = 25
    this.player = player
    this.entities.push(player)
    Matter.World.add(this.engine.world, player)
  }

  spawnEntities() {
    for (let i = 0; i < 50; i++) {
      const size = Math.random() * 15 + 5
      const CM = size * 0.5
      const color = `hsl(${Math.random() * 360}, 70%, 50%)`
      const entity = Bodies.circle(
        Math.random() * window.innerWidth,
        Math.random() * window.innerHeight,
        size,
        {
          label: 'entity',
          CM: CM,
          speed: Math.random() * 0.5 + 0.2,
          render: {
            fillStyle: color,
            strokeStyle: '#ffffff',
            lineWidth: 1
          }
        }
      )
      entity.circleRadius = size
      this.entities.push(entity)
      Matter.World.add(this.engine.world, entity)
    }

    // 生成一些更大的掠食者
    for (let i = 0; i < 5; i++) {
      const size = Math.random() * 20 + 25
      const CM = size * 0.5
      const color = `hsl(${Math.random() * 60 + 180}, 70%, 50%)`
      const predator = Bodies.circle(
        Math.random() * window.innerWidth,
        Math.random() * window.innerHeight,
        size,
        {
          label: 'predator',
          CM: CM,
          speed: Math.random() * 0.8 + 0.5,
          render: {
            fillStyle: color,
            strokeStyle: '#ff0000',
            lineWidth: 2
          }
        }
      )
      predator.circleRadius = size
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
    
    // 随着镜头拉宽，玩家速度看起来变慢，但实际速度保持不变
    // 视角越宽，moveMultiplier 越小，其他物体移动的距离越小，看起来玩家移动速度变慢
    const baseMoveMultiplier = 0.1
    const moveMultiplier = baseMoveMultiplier * (2 / this.viewWidth) // 与视角宽度成反比
    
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
    // 移除其他星球的移动逻辑，只允许玩家移动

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
    // 手动检测碰撞
    for (let i = 0; i < this.entities.length; i++) {
      for (let j = i + 1; j < this.entities.length; j++) {
        const bodyA = this.entities[i]
        const bodyB = this.entities[j]
        
        // 确保物体存在且有位置属性
        if (!bodyA || !bodyB || !bodyA.position || !bodyB.position) {
          continue
        }
        
        // 计算两个物体之间的距离
        const dx = bodyA.position.x - bodyB.position.x
        const dy = bodyA.position.y - bodyB.position.y
        const distance = Math.sqrt(dx * dx + dy * dy)
        
        // 检查是否碰撞（距离小于两个半径之和）
        if (distance < (bodyA.circleRadius || 20) + (bodyB.circleRadius || 20)) {
          if (bodyA.label === 'player' && bodyB.label === 'entity') {
            this.checkDevour(bodyA, bodyB)
          } else if (bodyA.label === 'entity' && bodyB.label === 'player') {
            this.checkDevour(bodyB, bodyA)
          } else if (bodyA.label === 'player' && bodyB.label === 'predator') {
            this.checkPredatorCollision(bodyA, bodyB)
          } else if (bodyA.label === 'predator' && bodyB.label === 'player') {
            this.checkPredatorCollision(bodyB, bodyA)
          }
        }
      }
    }
  }

  shrinkOtherEntities() {
    // 缩小其他球的大小（增加缩小比例）
    this.entities.forEach(entity => {
      if (entity.label === 'entity' || entity.label === 'predator') {
        const newRadius = Math.max(2, entity.circleRadius * 0.7)
        const scaleFactor = newRadius / entity.circleRadius
        Matter.Body.scale(entity, scaleFactor, scaleFactor)
        entity.circleRadius = newRadius
        entity.CM *= 0.49 // 体积与半径平方成正比
      }
    })
  }

  increaseView() {
    // 增加视角，通过调整其他物体的大小和位置，实现等比例缩小
    const oldViewWidth = this.viewWidth
    
    // 大幅降低镜头拉宽的速度，实现更渐进的视角变化
    this.viewWidth = Math.min(this.viewWidth * 1.05, 10) // 视角变宽，但限制最大值为10，大幅降低增长速率
    
    const scaleFactor = oldViewWidth / this.viewWidth // 计算缩放因子
    
    this.entities.forEach(entity => {
      if (entity.label === 'entity' || entity.label === 'predator') {
        // 缩小物体大小
        const newRadius = entity.circleRadius * scaleFactor
        const sizeScaleFactor = newRadius / entity.circleRadius
        Matter.Body.scale(entity, sizeScaleFactor, sizeScaleFactor)
        entity.circleRadius = newRadius
        entity.CM *= sizeScaleFactor * sizeScaleFactor // 体积与半径平方成正比
        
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
    if (eater.CM > prey.CM * 1.15) {
      // 降低体积增长速率，使增长更缓慢
      const originalCM = eater.CM
      eater.CM += prey.CM * 0.3 // 只添加所吃球CM值的30%
      
      // 计算新的半径，但限制最大大小
      const maxRadius = 50 // 降低最大大小限制
      const newRadius = Math.max(20, Math.min(maxRadius, Math.sqrt(eater.CM) * 3))
      const originalRadius = eater.circleRadius || 20
      const scaleFactor = newRadius / originalRadius
      
      // 确保缩放因子大于等于1，防止变小，同时限制最大大小
      if (scaleFactor >= 1 && newRadius <= maxRadius) {
        Matter.Body.scale(eater, scaleFactor, scaleFactor)
        eater.circleRadius = newRadius
      } else {
        // 只有当视角还没有达到最大值时，才缩小其他球并增加视角
        if (this.viewWidth < 10) {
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
        
        this.spawnInterval = Math.max(300, this.baseSpawnInterval / (speedFactor * countFactor))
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
  }

  checkPredatorCollision(player, predator) {
    if (predator.CM > player.CM * 1.15) {
      if (!player.shield) {
        this.gameOver()
      }
    } else {
      this.checkDevour(player, predator)
    }
  }

  spawnSmallEntity() {
    const size = Math.random() * 15 + 5
    const CM = size * 0.5
    const color = `hsl(${Math.random() * 360}, 70%, 50%)`
    const entity = Bodies.circle(
      Math.random() * window.innerWidth,
      Math.random() * window.innerHeight,
      size,
      {
        label: 'entity',
        CM: CM,
        speed: Math.random() * 0.5 + 0.2,
        render: {
          fillStyle: color,
          strokeStyle: '#ffffff',
          lineWidth: 1
        }
      }
    )
    entity.circleRadius = size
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
              x: direction.x * 0.05,
              y: direction.y * 0.05
            })
            this.player.dashCooldown = 60
          }
        }
        break
      case 'shield':
        this.player.shield = true
        setTimeout(() => {
          if (this.player) {
            this.player.shield = false
          }
        }, 3000)
        break
      case 'attract':
        if (this.player.attractCooldown === 0) {
          this.entities.forEach(entity => {
            if (entity.label === 'entity' && entity.CM < this.player.CM * 1.15) {
              const dx = this.player.position.x - entity.position.x
              const dy = this.player.position.y - entity.position.y
              const distance = Math.sqrt(dx * dx + dy * dy)
              if (distance < 200) {
                const forceX = (dx / distance) * 0.002
                const forceY = (dy / distance) * 0.002
                Matter.Body.applyForce(entity, entity.position, { x: forceX, y: forceY })
              }
            }
          })
          this.player.attractCooldown = 120
        }
        break
    }
  }

  updatePlayerInfo() {
    document.getElementById('cmValue').textContent = `CM: ${Math.round(this.player.CM)}`
    const level = Math.floor(this.player.CM / 50) + 1
    document.getElementById('level').textContent = `等级: ${level}`
    
    // 计算当前星球数量（排除玩家）
    const entityCount = this.entities.filter(entity => entity.label === 'entity' || entity.label === 'predator').length
    
    // 显示吃球速度、生成间隔、当前星球数量和移动速度
    document.getElementById('eatSpeed').textContent = `吃球速度: ${this.eatSpeed.toFixed(1)}/秒`
    document.getElementById('spawnInterval').textContent = `生成间隔: ${Math.round(this.spawnInterval)}ms`
    document.getElementById('entityCount').textContent = `星球数量: ${entityCount}`
    document.getElementById('moveSpeed').textContent = `移动速度: ${this.player.speed}`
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
    const baseMoveDistance = 50
    
    // 计算移动方向
    if (this.keys.ArrowUp) targetY -= baseMoveDistance
    if (this.keys.ArrowDown) targetY += baseMoveDistance
    if (this.keys.ArrowLeft) targetX -= baseMoveDistance
    if (this.keys.ArrowRight) targetX += baseMoveDistance
    
    // 如果有移动
    if (targetX !== centerX || targetY !== centerY) {
      this.movePlayer(targetX, targetY)
    }
  }

  checkAndSpawnEntities() {
    if (!this.player) return
    
    const currentTime = Date.now()
    
    // 每1秒生成一次新星球
    if (currentTime - this.lastSpawnTime >= this.spawnInterval) {
      this.lastSpawnTime = currentTime
      
      // 生成数量与视角宽度成正比，视角越宽生成越多
      const spawnCount = Math.max(3, Math.floor(3 * this.viewWidth))
      
      for (let i = 0; i < spawnCount; i++) {
        const size = Math.random() * 15 + 5
        const CM = size * 0.5
        const color = `hsl(${Math.random() * 360}, 70%, 50%)`
        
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
            speed: Math.min(this.maxEntitySpeed, (Math.random() * 0.5 + 0.2) * this.viewWidth), // 视角越宽，速度越快，但不超过最大限制
            render: {
              fillStyle: color,
              strokeStyle: '#ffffff',
              lineWidth: 1
            }
          }
        )
        entity.circleRadius = size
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
    } catch (error) {
      console.error('游戏循环错误:', error)
    }
    
    requestAnimationFrame(() => this.gameLoop())
  }
}

// 启动游戏
window.onload = () => {
  new CosmicDevourer()
}