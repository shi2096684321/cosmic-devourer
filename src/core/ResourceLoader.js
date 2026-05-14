import gameRules from '../../game_rules.js'

export function preloadImages(imageCache) {
  const entityConfig = gameRules.appearance.entity
  const predatorConfig = gameRules.appearance.predator
  const playerConfig = gameRules.appearance.player

  const loadImage = (path) => {
    if (!imageCache[path]) {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => console.log(`图片加载成功: ${path}`)
      img.onerror = (err) => console.error(`图片加载失败: ${path}`, err)
      img.src = path
      imageCache[path] = img
    }
  }

  if (entityConfig.useImage) loadImage(entityConfig.imagePath)
  if (predatorConfig.useImage) loadImage(predatorConfig.imagePath)
  if (playerConfig.useImage) loadImage(playerConfig.imagePath)

  gameRules.evolution.forEach(tier => {
    if (tier.imagePath) loadImage(tier.imagePath)
  })
}
