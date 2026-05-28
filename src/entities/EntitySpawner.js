import { Body } from 'matter-js'
import Matter from 'matter-js'
import gameRules, { getVenueEntityCmMax } from '../../game_rules.js'
import { cmToRadius } from '../systems/LevelSystem.js'
import { initRobotSpeed } from '../systems/AISystem.js'
import { acquireFromPool, releaseAllToPool } from '../systems/ObjectPool.js'

function getViewportMinDist() {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const viewHalfDiag = Math.sqrt(vw * vw + vh * vh) / 2
  return viewHalfDiag + gameRules.entities.viewportMargin
}

export function getSpawnPosition(player) {
  const worldW = gameRules.world.width;
  const worldH = gameRules.world.height;
  const margin = 20; // 边界留白

  // 玩家坐标，若无玩家则以世界中心为准
  const cx = player ? player.position.x : worldW / 2;
  const cy = player ? player.position.y : worldH / 2;

  // 计算玩家到四个边界的距离
  const distToLeft = cx - margin;
  const distToRight = worldW - margin - cx;
  const distToTop = cy - margin;
  const distToBottom = worldH - margin - cy;
  const maxPossibleRadius = Math.min(distToLeft, distToRight, distToTop, distToBottom);

  // 动态最小距离（基于视口大小）
  let minDist = getViewportMinDist(); // 假设返回视口对角线一半等
  // 确保最小距离不超过最大可能半径
  minDist = Math.min(minDist, maxPossibleRadius - 10);

  // 最大距离：取玩家到边界距离的 0.8 倍（避免靠边太极限）
  const maxDist = Math.min(maxPossibleRadius * 0.8, worldW * 0.5);
  // 确保有效范围
  const range = Math.max(50, maxDist - minDist);
  const distance = minDist + Math.random() * range;

  const angle = Math.random() * Math.PI * 2;
  let x = cx + Math.cos(angle) * distance;
  let y = cy + Math.sin(angle) * distance;

  // 边界裁剪（此时应该很少触发，但保留安全）
  x = Math.max(margin, Math.min(worldW - margin, x));
  y = Math.max(margin, Math.min(worldH - margin, y));

  return { x, y };
}

export function getSpawnCM(player, venue, level) {
  level = level || 1
  const playerCm = player ? (player.CM || player.circleRadius * gameRules.devour.radiusToCmFactor) : 0
  const minCm = gameRules.entities.minSizeCm
  let maxCm = gameRules.entities.maxSizeCm

  if (venue) {
    const idx = gameRules.venues.list.indexOf(venue)
    const venueMaxCm = getVenueEntityCmMax(idx >= 0 ? idx : 0)
    maxCm = Math.min(maxCm, venueMaxCm)
  }

  const baseEdibleRatio = gameRules.entities.edibleRatio || 0.45
  const levelBias = Math.min(gameRules.entities.maxBigBias || 0.6, (level - 1) * (gameRules.entities.levelBigBias || 0.04))
  const edibleRatio = baseEdibleRatio - levelBias

  let cm
  if (Math.random() < edibleRatio) {
    cm = Math.max(minCm, playerCm * (0.1 + Math.random() * 0.3))
  } else {
    cm = Math.max(minCm, Math.min(maxCm, playerCm * (0.7 + Math.random() * 1.3)))
  }

  return Math.floor(cm)
}

function setRandomVelocity(entity, maxSpeed) {
  initRobotSpeed(entity)
  const angle = Math.random() * Math.PI * 2
  const speed = entity._targetSpeed
  Body.setVelocity(entity, { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed })
}

function robotRender(isImage) {
  if (isImage) return { visible: false }
  const ec = gameRules.appearance.robot
  return {
    fillStyle: `hsl(${Math.random() * (ec.hueMax - ec.hueMin) + ec.hueMin}, ${ec.saturation}%, ${ec.lightness}%)`,
    strokeStyle: '#ffffff',
    lineWidth: 1
  }
}

export function spawnEntities(engine, entities, player, venue) {
  const robotConfig = gameRules.appearance.robot
  const count = venue ? venue.robotCount : gameRules.entities.initialRobotCount

  for (let i = 0; i < count; i++) {
    const CM = getSpawnCM(player, venue, 1)
    const actualRadius = cmToRadius(CM)
    const pos = getSpawnPosition(player)
    const entity = acquireFromPool(engine, entities, {
      x: pos.x, y: pos.y, radius: actualRadius, CM,
      label: 'robot',
      render: robotRender(robotConfig.useImage),
      collisionFilter: { category: 0x0002, mask: 0 }
    })
    setRandomVelocity(entity)
  }
}

export function clearAllEntities(engine, entities) {
  releaseAllToPool(engine, entities)
}

export function respawnForVenue(engine, entities, player, venue) {
  if (!venue) return
  clearAllEntities(engine, entities)

  const robotConfig = gameRules.appearance.robot

  for (let i = 0; i < venue.robotCount; i++) {
    const CM = getSpawnCM(player, venue)
    const actualRadius = cmToRadius(CM)
    const pos = getSpawnPosition(player)
    const entity = acquireFromPool(engine, entities, {
      x: pos.x, y: pos.y, radius: actualRadius, CM,
      label: 'robot',
      render: robotRender(robotConfig.useImage),
      collisionFilter: { category: 0x0002, mask: 0 }
    })
    setRandomVelocity(entity)
  }
}

export function spawnSmallEntity(engine, entities, player, venue) {
  const robotConfig = gameRules.appearance.robot
  const CM = getSpawnCM(player, venue)
  const actualRadius = cmToRadius(CM)
  const pos = getSpawnPosition(player)
  const entity = acquireFromPool(engine, entities, {
    x: pos.x, y: pos.y, radius: actualRadius, CM,
    label: 'robot',
    render: robotRender(robotConfig.useImage),
    collisionFilter: { category: 0x0002, mask: 0 }
  })
  setRandomVelocity(entity)
}

export function checkAndSpawnEntities(game) {
  if (!game.player) return

  const venueList = gameRules.venues.list
  const venue = venueList[Math.min(game.currentVenueIndex || 0, venueList.length - 1)]
  const maxEntities = venue ? (venue.maxRobotCount || venue.robotCount) : gameRules.entities.initialRobotCount
  const currentEntityCount = game.entities.filter(e => e.label === 'robot').length
  if (currentEntityCount >= maxEntities) {
    game.lastSpawnTime = Date.now()
    return
  }

  const currentTime = Date.now()
  if (currentTime - game.lastSpawnTime < game.spawnInterval) return
  game.lastSpawnTime = currentTime

  const spawnCount = Math.max(gameRules.entities.spawnCountBase, Math.floor(gameRules.entities.spawnCountBase))
  const robotConfig = gameRules.appearance.robot
  const worldW = gameRules.world.width
  const worldH = gameRules.world.height

  for (let i = 0; i < spawnCount; i++) {
    if (game.entities.filter(e => e.label === 'robot').length >= maxEntities) break

    const CM = getSpawnCM(game.player, venue, game.currentLevel || 1)
    const actualRadius = cmToRadius(CM)

    const angle = Math.random() * Math.PI * 2
    const minDist = getViewportMinDist()
    const distance = minDist + Math.random() * 500
    const x = Math.max(20, Math.min(worldW - 20, game.player.position.x + Math.cos(angle) * distance))
    const y = Math.max(20, Math.min(worldH - 20, game.player.position.y + Math.sin(angle) * distance))

    const entity = acquireFromPool(game.engine, game.entities, {
      x, y, radius: actualRadius, CM,
      label: 'robot',
      render: robotRender(robotConfig.useImage),
      collisionFilter: { category: 0x0002, mask: 0 }
    })
    setRandomVelocity(entity, game.aiMaxSpeed)
  }
}

export function spawnVenueBoss(game, engine, entities, player) {
  const bossCfg = gameRules.bosses
  const venueIdx = game.currentVenueIndex || 0
  const venueList = gameRules.venues.list
  const curVenue = venueList[Math.min(venueIdx, venueList.length - 1)]
  const venueMultiplier = [1.0, 2.0, 3.5, 5.0][venueIdx] || 1.0
  const bossHp = player.CM * bossCfg.hpFactor * venueMultiplier
  const bossR = player.circleRadius * bossCfg.sizeFactor * (1 + venueIdx * 0.25)

  const worldW = gameRules.world.width
  const worldH = gameRules.world.height
  const angle = Math.random() * Math.PI * 2
  const minDist = getViewportMinDist()
  const bx = Math.max(bossR, Math.min(worldW - bossR, player.position.x + Math.cos(angle) * minDist))
  const by = Math.max(bossR, Math.min(worldH - bossR, player.position.y + Math.sin(angle) * minDist))

  const boss = Matter.Bodies.circle(bx, by, bossR, {
    label: 'venueBoss',
    CM: bossHp,
    circleRadius: bossR,
    hp: bossHp,
    maxHp: bossHp,
    bossTier: venueIdx + 1,
    bossImage: (curVenue && curVenue.bossImage) || null,
    bossName: (curVenue && curVenue.bossName) || 'Boss',
    damageFlash: 0,
    isInvincible: false,
    render: {
      fillStyle: '#ff0',
      strokeStyle: '#ff4500',
      lineWidth: 4
    },
    collisionFilter: { category: 0x0008, mask: 0x0001 | 0x0008 }
  })

  entities.push(boss)
  Matter.World.add(engine.world, boss)
  return boss
}

export function updateVenueBossAI(entity, game) {
  if (!entity || entity.label !== 'venueBoss') return

  const px = game.player.position.x
  const py = game.player.position.y
  const dx = px - entity.position.x
  const dy = py - entity.position.y
  const dist = Math.sqrt(dx * dx + dy * dy)

  const speed = gameRules.bosses.speed * (1 + (game.currentVenueIndex || 0) * 0.2)
  if (dist > 30) {
    Body.setVelocity(entity, {
      x: (dx / dist) * speed,
      y: (dy / dist) * speed
    })
  }

  if (entity.isInvincible) {
    entity.damageFlash = Math.max(0, entity.damageFlash - 16)
    entity.render.fillStyle = entity.damageFlash > 0 ? '#fff' : '#ff4444'
    entity.render.lineWidth = entity.damageFlash > 0 ? 6 : 4
  }
}
