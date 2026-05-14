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
