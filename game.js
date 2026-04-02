class CosmicDevourer {
  constructor() {
    this.canvas = document.getElementById('gameCanvas')
    this.engine = Matter.Engine.create()
    this.render = Matter.Render.create({
      canvas: this.canvas,
      engine: this.engine,
      options: {
        width: window.innerWidth,
        height: window.innerHeight,
        wireframes: false,
        background: '#000011'
      }
    })
    
    this.player = null
    this.entities = []
    this.gameRunning = false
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
        const targetX = e.clientX
        const targetY = e.clientY
        this.movePlayer(targetX, targetY)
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

    // 键盘事件
    document.addEventListener('keydown', (e) => {
      if (e.key === 'q' || e.key === 'Q') {
        this.useSkill('dash')
      } else if (e.key === 'w' || e.key === 'W') {
        this.useSkill('shield')
      } else if (e.key === 'e' || e.key === 'E') {
        this.useSkill('attract')
      }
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
    const player = Matter.Bodies.circle(
      window.innerWidth / 2,
      window.innerHeight / 2,
      20,
      {
        label: 'player',
        CM: 10,
        speed: 2,
        render: {
          fillStyle: '#4CAF50',
          strokeStyle: '#ffffff',
          lineWidth: 2
        },
        shield: false,
        dashCooldown: 0,
        attractCooldown: 0
      }
    )
    player.circleRadius = 20
    this.player = player
    this.entities.push(player)
    Matter.World.add(this.engine.world, player)
  }

  spawnEntities() {
    for (let i = 0; i < 50; i++) {
      const size = Math.random() * 15 + 5
      const CM = size * 0.5
      const color = `hsl(${Math.random() * 360}, 70%, 50%)`
      const entity = Matter.Bodies.circle(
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
      const predator = Matter.Bodies.circle(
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
    const dx = targetX - this.player.position.x
    const dy = targetY - this.player.position.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    
    if (distance > 0) {
      const forceX = (dx / distance) * this.player.speed
      const forceY = (dy / distance) * this.player.speed
      Matter.Body.applyForce(this.player, this.player.position, { x: forceX * 0.01, y: forceY * 0.01 })
    }
  }

  updateEntities() {
    this.entities.forEach(entity => {
      if (entity.label === 'entity') {
        // 小型生物随机移动
        const randomX = (Math.random() - 0.5) * entity.speed * 0.001
        const randomY = (Math.random() - 0.5) * entity.speed * 0.001
        Matter.Body.applyForce(entity, entity.position, { x: randomX, y: randomY })
      } else if (entity.label === 'predator') {
        // 掠食者追踪玩家
        if (this.player) {
          const dx = this.player.position.x - entity.position.x
          const dy = this.player.position.y - entity.position.y
          const distance = Math.sqrt(dx * dx + dy * dy)
          
          if (distance > 0 && distance < 500) {
            const forceX = (dx / distance) * entity.speed * 0.001
            const forceY = (dy / distance) * entity.speed * 0.001
            Matter.Body.applyForce(entity, entity.position, { x: forceX, y: forceY })
          }
        }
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
    // 手动检测碰撞
    for (let i = 0; i < this.entities.length; i++) {
      for (let j = i + 1; j < this.entities.length; j++) {
        const bodyA = this.entities[i]
        const bodyB = this.entities[j]
        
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

  checkDevour(eater, prey) {
    if (eater.CM > prey.CM * 1.15) {
      eater.CM += prey.CM * 0.5
      const newRadius = Math.sqrt(eater.CM) * 2
      const scaleFactor = newRadius / eater.circleRadius
      Matter.Body.scale(eater, scaleFactor, scaleFactor)
      eater.circleRadius = newRadius
      Matter.World.remove(this.engine.world, prey)
      const index = this.entities.indexOf(prey)
      if (index > -1) {
        this.entities.splice(index, 1)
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
    const entity = Matter.Bodies.circle(
      Math.random() * window.innerWidth,
      Math.random() * window.innerHeight,
      size,
      {
        label: 'entity',
        CM: CM,
        speed: Math.random() * 2 + 1,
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
  }

  gameOver() {
    this.gameRunning = false
    document.getElementById('finalScore').textContent = `最终CM: ${Math.round(this.player.CM)}`
    document.getElementById('gameOverScreen').style.display = 'flex'
  }

  gameLoop() {
    if (!this.gameRunning) return

    this.updateEntities()
    this.checkCollisions()
    Matter.Engine.update(this.engine)
    
    requestAnimationFrame(() => this.gameLoop())
  }
}

// 启动游戏
window.onload = () => {
  new CosmicDevourer()
}