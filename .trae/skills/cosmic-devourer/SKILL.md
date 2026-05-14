---
name: "cosmic-devourer"
description: "寰宇吞噬体 (Cosmic Devourer) - 太空题材吞噬成长游戏。基于 Matter.js + Canvas 的 Web 游戏。Invoke when working in d:\\program\\ai-game project."
---

# 寰宇吞噬体 (Cosmic Devourer)

太空题材"大鱼吃小鱼"吞噬游戏。Vite + Matter.js + Canvas + JS ES Module。

## 入口 & 主循环

- `index.html` → `src/main.js` (class `CosmicDevourer`)
- 游戏循环: `handleKeyboardMovement` → `Body.setPosition(player, center)` → `checkAndSpawnEntities` → `updateEntities(AI)` → `checkCollisions` → `Matter.Engine.update` → `renderImages`
- Matter.js 仅用于物理计算(位置/速度), **不使用** Matter.js 内置 Render 渲染器

## 核心架构 —— 相对移动

**玩家永远固定在屏幕中央** (`window.innerWidth/2, window.innerHeight/2`), 移动靠反向平移所有其他实体。

```
movePlayer(game, offsetX, offsetY):
  玩家 → Body.setPosition(center)
  AI 球 → Body.setPosition(x + dx, y + dy)  // 反向移动
  starOffset += dx  // 星星也跟随移动
```

键盘和鼠标点击都走同一个 `movePlayer`。

## 文件分工

| 文件 | 职责 |
|------|------|
| `game_rules.js` | **唯一的配置中心**, 所有游戏参数从此读取 |
| `src/main.js` | 游戏主类, 初始化, gameLoop, resetGame |
| `src/entities/Player.js` | `createPlayer()`, `movePlayer()`, `handleKeyboardMovement()` |
| `src/entities/EntitySpawner.js` | `spawnEntities()`, `checkAndSpawnEntities()`, `spawnSmallEntity()` |
| `src/systems/AISystem.js` | AI 行为: `updateEntities()`, `updatePredatorAI()`, `updateMediumAI()`, `randomWalk()` |
| `src/systems/CollisionSystem.js` | 碰撞检测(cover/touch 模式), 玩家碰撞, AI 碰撞 |
| `src/systems/DevourSystem.js` | `checkDevour()`(玩家吞噬), `checkEntityDevour()`(AI 吞噬) |
| `src/systems/LevelSystem.js` | `calculateLevel(CM)`, `getTierConfig(CM)`, `getTierName(CM)` |
| `src/systems/ViewSystem.js` | `shrinkOtherEntities()`, `increaseView()` — 视角缩放 |
| `src/systems/SkillSystem.js` | Q(冲刺), W(护盾), E(吸引) |
| `src/rendering/ImageRenderer.js` | **核心渲染**: 星空背景 + 实体(圆形裁剪图片) + 方向箭头 + 威胁圈 + 名称标签 |
| `src/input/InputManager.js` | 键盘/鼠标/UI按钮事件绑定 |
| `src/ui/HUD.js` | 左上角信息面板更新 |
| `src/core/ResourceLoader.js` | 图片预加载 |
| `src/core/SetupCanvas.js` | Canvas 尺寸初始化 |
| `src/core/ConfigValidator.js` | 配置校验 |

## 进化系统 (双轨并行)

1. **等级(Level)**: `calculateLevel(CM)` — 每级 CM 需求递增, 等级决定半径: `initialRadius(7) + (level-1) * radiusPerLevel(5)`, 最大 100
2. **进化阶段(Tier)**: `game_rules.js` 中 24 个阶段(星尘→涡状核心星), 每个有独立图片和名称
3. **渲染**: `getTierConfig(CM)` 自动匹配进化图片, **所有实体(玩家+AI)共用此逻辑**, 无需手动切换

## 关键约定

- **所有配置从 `game_rules.js` 读取**, 不要硬编码数值
- **实体属性**: `.circleRadius`, `.CM`, `.position`, `.label`('player'/'entity'/'predator'), `.speed`
- **移动**: 通过 `Body.setPosition` 直接设置位置, 不是施加力
- **吞噬**: CM += 猎物CM × 0.3; 半径走等级公式; 玩家和 AI 吞噬走同一个等级公式
- **不要使用 Matter.js Render**, 所有渲染在 `ImageRenderer.js` 中手动完成
- **`game` 对象**贯穿全局: `game.player`, `game.entities[]`, `game.keys{}`, `game.starOffsetX/Y`, `game.viewWidth`

## 当前实际状态

- ✅ Canvas 渲染(自定义)、玩家相对移动、吞噬成长、AI 行为(逃跑/追逐)、进化阶段+图片、技能系统(QWE)、HUD、视角缩放
- ❌ 音效系统、小地图、引力扭曲效果、对象池、粒子系统

## 构建命令

```
npm run dev    # 开发
npx vite build # 生产构建
```
