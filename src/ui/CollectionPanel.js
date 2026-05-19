import gameRules from '../../game_rules.js'

export function initCollection(game) {
  game.unlockedTiers = new Set()
  game.unlockedTiers.add('星尘')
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

  game.collectionDirty = true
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

function renderCard(tier, unlocked, venueName, isHidden, lockedRiddle) {
  const cardClass = unlocked
    ? 'col-card unlocked' + (isHidden ? ' hidden-unlocked' : '')
    : 'col-card locked' + (isHidden ? ' hidden-locked' : '')
  const nameClass = unlocked ? '' : 'locked-text'
  const detailClass = unlocked ? '' : 'locked-detail'
  const imgSrc = unlocked ? tier.imagePath : ''

  const displayName = unlocked ? tier.name
    : (isHidden ? '✦' : '???')
  const venueDisplay = unlocked ? venueName
    : (isHidden ? '隐藏星域' : '未解锁')

  let descHtml = ''
  if (unlocked && tier.desc) {
    descHtml = `<div class="col-desc">${tier.desc}</div>`
  }

  let riddleHtml = ''
  if (!unlocked && isHidden && lockedRiddle) {
    riddleHtml = `<div class="col-riddle">"${lockedRiddle}"</div>`
  }

  const cmDisplay = unlocked ? `CM ${tier.cmRequired || ''}`
    : ''

  return `<div class="${cardClass}">
    <div class="col-img-wrap">
      ${unlocked ? `<img src="${imgSrc}" alt="${tier.name}" onerror="this.style.display='none';this.nextSibling.style.display='flex'" />` : ''}
      <div class="col-placeholder" style="display:${unlocked ? 'none' : 'flex'}">${isHidden ? '✦' : '?'}</div>
    </div>
    <div class="col-name ${nameClass}">${displayName}</div>
    ${descHtml}
    ${riddleHtml}
    <div class="col-venue ${detailClass}">${venueDisplay}</div>
    ${cmDisplay ? `<div class="col-cm ${detailClass}">${cmDisplay}</div>` : ''}
  </div>`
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

  let venueIndex = 0
  let html = ''
  for (let i = 0; i < tiers.length; i++) {
    const tier = tiers[i]
    const unlocked = game.unlockedTiers.has(tier.name)

    while (venueIndex < venueList.length && venueList[venueIndex].minCm <= tier.cmRequired) {
      venueIndex++
    }
    const vn = venueIndex > 0 ? venueList[venueIndex - 1].name : ''

    html += renderCard(tier, unlocked, vn, false, '')
  }

  if (hiddenTiers.length > 0) {
    html += '<div class="col-divider"><span>✦ 隐藏星域 ✦</span></div>'

    for (const ht of hiddenTiers) {
      const unlocked = game.unlockedTiers.has(ht.name)
      const vn = ht.cmRequired != null ? venueNameForCm(ht.cmRequired) : '未知星域'
      html += renderCard(ht, unlocked, vn, true, ht.lockedRiddle || '')
    }
  }

  container.innerHTML = html
}
