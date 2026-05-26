import gameRules from '../../game_rules.js'
import { saveCollection, loadCollection } from '../systems/SaveSystem.js'

export function initCollection(game) {
  const saved = loadCollection()
  if (saved && saved.size > 0) {
    game.unlockedTiers = saved
  } else {
    game.unlockedTiers = new Set()
    game.unlockedTiers.add('星尘')
  }
  game.collectionOpen = false
  renderCollection(game)
}

export function toggleCollection(game) {
  game.collectionOpen = !game.collectionOpen
  const panel = document.getElementById('collectionPanel')
  if (game.collectionOpen) {
    renderCollection(game)
    panel.classList.add('open')
  } else {
    panel.classList.remove('open')
  }
}

export function tickCollection(game) {
  if (!game.player) return

  const before = game.unlockedTiers.size

  const tiers = gameRules.evolution
  for (const tier of tiers) {
    if (game.player.CM >= tier.cmRequired && !game.unlockedTiers.has(tier.name)) {
      game.unlockedTiers.add(tier.name)
    }
  }

  const hiddenTiers = gameRules.hiddenTiers || []
  for (const ht of hiddenTiers) {
    if (game.unlockedTiers.has(ht.name)) continue
    const cond = ht.condition
    if (!cond) continue

    let met = false
    switch (cond.type) {
      case 'eat':
        met = (game.eatCount || 0) >= cond.value
        break
      case 'dashUses':
        met = (game.dashUseCount || 0) >= cond.value
        break
      case 'doubleEat':
        met = (game.doubleEatCount || 0) >= cond.value
        break
      case 'noDeathReachVenue':
        met = game.hasNeverDied !== false && (game.currentVenueIndex || 0) >= cond.value - 1
        break
      case 'venueReach':
        met = (game.currentVenueIndex || 0) >= cond.value - 1
        break
    }

    if (met) {
      game.unlockedTiers.add(ht.name)
    }
  }

  if (game.unlockedTiers.size > before) {
    saveCollection(game.unlockedTiers)
    game.collectionDirty = true
  }
}

export function renderCollectionIfDirty(game) {
  if (game.collectionDirty && game.collectionOpen) {
    game.collectionDirty = false
    renderCollection(game)
  }
}

function venueNameForCm(cm) {
  const list = gameRules.venues.list
  for (let i = list.length - 1; i >= 0; i--) {
    if (cm >= list[i].minCm) return list[i].name
  }
  return ''
}

function conditionDesc(condition) {
  if (!condition) return ''
  switch (condition.type) {
    case 'eat': return `吞噬${condition.value}个天体`
    case 'dashUses': return `使用冲刺${condition.value}次`
    case 'doubleEat': return `同时吞噬${condition.value}对天体`
    case 'noDeathReachVenue': return `从未死亡到达第${condition.value}个星域`
    case 'venueReach': return `到达第${condition.value}个星域`
    default: return ''
  }
}

function buildCard(game, tier, unlocked, venueName, isHidden, lockedRiddle) {
  const isActive = game.activeSkin && game.activeSkin.name === tier.name
  const cardClass = unlocked
    ? 'col-card unlocked' + (isHidden ? ' hidden-unlocked' : '') + (isActive ? ' active-skin' : '')
    : 'col-card locked' + (isHidden ? ' hidden-locked' : '')
  const card = document.createElement('div')
  card.className = cardClass

  if (unlocked) {
    card.style.cursor = 'pointer'
    card.title = isActive ? '点击取消皮肤，恢复默认外观' : '点击使用此皮肤'
    card.addEventListener('click', (e) => {
      e.stopPropagation()
      if (isActive) {
        game.clearSkin()
      } else {
        game.setSkin(tier)
      }
      renderCollection(game)
    })
  }

  const imgWrap = document.createElement('div')
  imgWrap.className = 'col-img-wrap'

  const placeholder = document.createElement('div')
  placeholder.className = 'col-placeholder'
  placeholder.textContent = isHidden ? '✦' : '?'
  placeholder.style.display = unlocked ? 'none' : 'flex'
  imgWrap.appendChild(placeholder)

  if (unlocked) {
    const img = document.createElement('img')
    img.alt = tier.name
    img.src = tier.imagePath
    img.onerror = () => { img.style.display = 'none'; placeholder.style.display = 'flex' }
    img.onload = () => { img.style.display = ''; placeholder.style.display = 'none' }
    imgWrap.insertBefore(img, placeholder)
  }

  if (isActive) {
    const badge = document.createElement('div')
    badge.className = 'col-skin-badge'
    badge.textContent = '使用中'
    imgWrap.appendChild(badge)
  }

  card.appendChild(imgWrap)

  const nameEl = document.createElement('div')
  nameEl.className = 'col-name ' + (unlocked ? '' : 'locked-text')
  nameEl.textContent = unlocked ? tier.name : (isHidden ? '✦' : '???')
  card.appendChild(nameEl)

  if (unlocked && tier.desc) {
    const desc = document.createElement('div')
    desc.className = 'col-desc'
    desc.textContent = tier.desc
    card.appendChild(desc)
  }

  if (unlocked && isHidden && tier.condition) {
    const condEl = document.createElement('div')
    condEl.className = 'col-condition'
    condEl.textContent = conditionDesc(tier.condition)
    card.appendChild(condEl)
  }

  if (!unlocked && isHidden && lockedRiddle) {
    const riddle = document.createElement('div')
    riddle.className = 'col-riddle'
    riddle.textContent = '"' + lockedRiddle + '"'
    card.appendChild(riddle)
  }

  const venue = document.createElement('div')
  venue.className = 'col-venue ' + (unlocked ? '' : 'locked-detail')
  venue.textContent = unlocked ? venueName : (isHidden ? '隐藏星域' : '未解锁')
  card.appendChild(venue)

  if (unlocked) {
    const cmEl = document.createElement('div')
    cmEl.className = 'col-cm'
    cmEl.textContent = 'CM ' + (tier.cmRequired || '')
    card.appendChild(cmEl)
  }

  return card
}

export function renderCollection(game) {
  const container = document.getElementById('collectionGrid')
  if (!container) return

  const tiers = gameRules.evolution
  const hiddenTiers = gameRules.hiddenTiers || []
  const venueList = gameRules.venues.list
  const visibleUnlocked = tiers.filter(t => game.unlockedTiers.has(t.name)).length
  const totalVisible = tiers.length
  const hiddenUnlocked = hiddenTiers.filter(t => game.unlockedTiers.has(t.name)).length
  const totalHidden = hiddenTiers.length

  document.getElementById('collectionCount').textContent = `${visibleUnlocked + hiddenUnlocked}/${totalVisible + totalHidden}`

  container.innerHTML = ''

  let venueIndex = 0
  for (let i = 0; i < tiers.length; i++) {
    const tier = tiers[i]
    const unlocked = game.unlockedTiers.has(tier.name)
    while (venueIndex < venueList.length && venueList[venueIndex].minCm <= tier.cmRequired) {
      venueIndex++
    }
    const vn = venueIndex > 0 ? venueList[venueIndex - 1].name : ''
    container.appendChild(buildCard(game, tier, unlocked, vn, false, ''))
  }

  if (hiddenTiers.length > 0) {
    const divider = document.createElement('div')
    divider.className = 'col-divider'
    divider.innerHTML = '<span>✦ 隐藏星域 ✦</span>'
    container.appendChild(divider)

    for (const ht of hiddenTiers) {
      const unlocked = game.unlockedTiers.has(ht.name)
      const vn = ht.cmRequired != null ? venueNameForCm(ht.cmRequired) : '未知星域'
      container.appendChild(buildCard(game, ht, unlocked, vn, true, ht.lockedRiddle || ''))
    }
  }
}
