import gameRules from '../../game_rules.js'

export function getCmPerLevel(currentLevel) {
  return gameRules.levels.initialCmPerLevel + (currentLevel - 1) * gameRules.levels.cmPerLevelGrowth
}

export function calculateLevel(cm) {
  let level = 1
  let totalCmNeeded = 0
  let cmForThisLevel = getCmPerLevel(level)

  while (totalCmNeeded + cmForThisLevel <= cm) {
    totalCmNeeded += cmForThisLevel
    level++
    cmForThisLevel = getCmPerLevel(level)
  }
  return level
}

export function getTierName(cm) {
  let tierName = gameRules.evolution[0].name
  for (let i = gameRules.evolution.length - 1; i >= 0; i--) {
    if (cm >= gameRules.evolution[i].cmRequired) {
      tierName = gameRules.evolution[i].name
      break
    }
  }
  return tierName
}

export function getTierForCm(cm) {
  let tier = gameRules.evolution[0]
  for (let i = gameRules.evolution.length - 1; i >= 0; i--) {
    if (cm >= gameRules.evolution[i].cmRequired) {
      tier = gameRules.evolution[i]
      break
    }
  }
  return tier
}

export function cmToRadius(cm) {
  const initialRadius = gameRules.player.initialRadius
  const maxRadius = gameRules.player.maxRadius
  const radiusPerLevel = gameRules.levels.radiusPerLevel
  const playerStartCm = initialRadius * gameRules.devour.radiusToCmFactor

  if (cm <= playerStartCm) {
    return Math.max(gameRules.player.minRenderRadius || 8, cm / gameRules.devour.radiusToCmFactor)
  }

  const level = calculateLevel(cm)

  if (level === 1) {
    const cmForLevel1 = getCmPerLevel(1)
    const fraction = (cm - playerStartCm) / (cmForLevel1 - playerStartCm)
    return initialRadius + fraction * radiusPerLevel
  }

  let cmAtLevelStart = 0
  for (let l = 1; l < level; l++) {
    cmAtLevelStart += getCmPerLevel(l)
  }

  const cmForThisLevel = getCmPerLevel(level)
  const prevLevelRadius = initialRadius + (level - 1) * radiusPerLevel
  const fraction = Math.min(1, (cm - cmAtLevelStart) / cmForThisLevel)
  return Math.min(maxRadius, prevLevelRadius + fraction * radiusPerLevel)
}

export function getTierConfig(cm) {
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
