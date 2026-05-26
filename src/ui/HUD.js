import { calculateLevel, getTierName } from '../systems/LevelSystem.js'
import gameRules from '../../game_rules.js'

function getSpeedDisplay(player, game) {
  if (!player) return '0'
  const maxRadius = gameRules.player.maxRadius
  const maxSpeed = gameRules.movement.playerSpeed
  const minSpeed = gameRules.movement.minPlayerSpeed
  const t = Math.min(1, (player.circleRadius || gameRules.player.initialRadius) / maxRadius)
  let speed = maxSpeed - (maxSpeed - minSpeed) * Math.pow(t, gameRules.movement.speedCurveExponent || 1.5)
  if (game && game.speedBoostActive) {
    speed *= gameRules.skills.speedBoost.multiplier
  }
  return speed.toFixed(1)
}

export function updatePlayerInfo(game) {
  document.getElementById('cmValue').textContent = `CM: ${Math.round(game.player.CM)}`
  const level = calculateLevel(game.player.CM)
  const tierName = getTierName(game.player.CM)
  document.getElementById('level').textContent = `等级: ${level} (${tierName})`

  const entityCount = game.entities.filter(e => e.label === 'entity' || e.label === 'predator').length

  document.getElementById('eatSpeed').textContent = `吃球速度: ${game.eatSpeed.toFixed(1)}/秒`
  document.getElementById('spawnInterval').textContent = `生成间隔: ${Math.round(game.spawnInterval)}ms / 难度 Lv.${level}`
  document.getElementById('entityCount').textContent = `星球数量: ${entityCount}`
  document.getElementById('moveSpeed').textContent = `移动速度: ${getSpeedDisplay(game.player, game)}`
}

export function updateManaBar(game) {
  const manaPct = (game.mana / gameRules.skills.manaMax) * 100
  document.getElementById('manaBar').style.width = manaPct + '%'
  document.getElementById('manaLabel').textContent = `能源 ${Math.round(game.mana)}/${gameRules.skills.manaMax}`
}

export function updateSkillUI(game) {
  updateManaBar(game)

  const skillCooldowns = {
    skill1: { cooldown: game.speedBoostCooldown || 0, max: gameRules.skills.speedBoost.overheatCooldown, manaCost: gameRules.skills.speedBoost.manaPerFrame },
    skill2: { cooldown: 0, max: 1, manaCost: gameRules.skills.shield.manaCost },
    skill3: { cooldown: game.attractOverheat || 0, max: gameRules.skills.attract.overheatCooldown, manaCost: gameRules.skills.attract.manaPerFrame }
  }

  Object.entries(skillCooldowns).forEach(([id, info]) => {
    const btn = document.getElementById(id)
    if (!btn) return

    const overlay = btn.querySelector('.cooldown-overlay')
    if (!overlay) return

    const pct = Math.max(0, info.cooldown) / Math.max(1, info.max)
    overlay.style.height = (pct * 100) + '%'

    const hasMana = game.mana >= info.manaCost

    if (info.cooldown > 0) {
      btn.classList.add('on-cooldown')
      btn.classList.remove('ready', 'no-mana', 'active')
    } else if (!hasMana) {
      btn.classList.add('no-mana')
      btn.classList.remove('ready', 'on-cooldown', 'active')
    } else if (id === 'skill3' && (game.keys['e'] || game.keys['E'])) {
      btn.classList.add('active')
      btn.classList.remove('ready', 'on-cooldown', 'no-mana')
    } else {
      btn.classList.add('ready')
      btn.classList.remove('on-cooldown', 'no-mana', 'active')
    }
  })
}

export function showGameOver(game) {
  game.gameRunning = false
  document.getElementById('finalScore').textContent = `最终CM: ${Math.round(game.player.CM)}`
  document.getElementById('gameOverScreen').style.display = 'flex'
}

export function showVenueTransition(game) {
  const venue = gameRules.venues.list[game.currentVenueIndex]
  if (!venue) return
  const el = document.getElementById('venueDisplay')
  document.getElementById('venueName').textContent = venue.name
  document.getElementById('venueSubtitle').textContent = venue.subtitle
  const img = document.getElementById('venueImage')
  if (venue.sceneImage) {
    img.src = venue.sceneImage
  } else {
    img.removeAttribute('src')
  }
  el.classList.remove('show')
  void el.offsetWidth
  el.classList.add('show')
  setTimeout(() => {
    el.classList.remove('show')
  }, 4000)
}

export function updateSkinEntry(game) {
  const btn = document.getElementById('skinEntry')
  const thumb = document.getElementById('skinThumb')
  if (!btn || !thumb) return

  const skin = game.activeSkin
  if (skin && skin.imagePath) {
    btn.classList.add('has-skin')
    thumb.src = skin.imagePath
  } else {
    btn.classList.remove('has-skin')
    thumb.removeAttribute('src')
  }
  btn.style.display = 'block'
}
