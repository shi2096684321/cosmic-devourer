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
      img.onerror = () => {
        console.warn(`crossOrigin 图片加载失败，尝试无 CORS 加载: ${path}`)
        const fallback = new Image()
        fallback.onload = () => {
          imageCache[path] = fallback
          console.log(`无 CORS 图片加载成功: ${path}`)
        }
        fallback.onerror = () => console.error(`图片加载彻底失败: ${path}`)
        fallback.src = path
      }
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
