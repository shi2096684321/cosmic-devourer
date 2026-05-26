import gameRules from '../../game_rules.js'

export function preloadImages(imageCache) {
  const robotConfig = gameRules.appearance.robot
  const playerConfig = gameRules.appearance.player

  const loadImage = (path) => {
    if (!imageCache[path]) {
      const img = new Image()
      img.onload = () => console.log(`图片加载成功: ${path}`)
      img.onerror = () => console.error(`图片加载失败: ${path}`)
      img.src = path
      imageCache[path] = img
    }
  }

  if (robotConfig.useImage) loadImage(robotConfig.imagePath)
  if (playerConfig.useImage) loadImage(playerConfig.imagePath)

  gameRules.evolution.forEach(tier => {
    if (tier.imagePath) loadImage(tier.imagePath)
  })

  const hiddenTiers = gameRules.hiddenTiers || []
  hiddenTiers.forEach(tier => {
    if (tier.imagePath) loadImage(tier.imagePath)
  })

  const venues = gameRules.venues && gameRules.venues.list || []
  venues.forEach(v => {
    if (v.bgImage) loadImage(v.bgImage)
  })
}
