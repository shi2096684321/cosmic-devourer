---
name: "cosmic-devourer"
description: "寰宇吞噬体 (Cosmic Devourer) - 太空题材吞噬成长游戏。基于 Matter.js + Canvas 的 Web 游戏。Invoke when working in d:\\program\\ai-game project."
---

# 寰宇吞噬体 (Cosmic Devourer)

太空题材"大鱼吃小鱼"吞噬游戏。Vite + Matter.js + Canvas + JS ES Module。

## 入口 & 主循环

- `index.html` → `src/main.js` (class `CosmicDevourer`)
- 游戏循环: `tickDifficulty` → `handleKeyboardMovement` → `updateEntities(AI)` → `checkAndSpawnEntities` → 冷却tick → `tickBoost` → `tickAttract` → 蓝量恢复 → `Engine.update(1000/60)` → 进化计时 → 边界钳制 → `checkCollisions` → `renderImages`
- Matter.js 用于物理计算(velocity → 位置推导), **不使用** Matter.js 内置 Render 渲染器

## 核心架构 —— 有界地图 + 相机跟随

**世界地图 8000×8000**，玩家在世界坐标中自由移动，相机跟随玩家平移。

```
每帧流程:
  1. handleKeyboardMovement  →  Body.setVelocity(player, dir×speed)
  2. updateEntities          →  Body.setVelocity(AI, 追逐/逃跑)
  3. checkAndSpawnEntities   →  在玩家世界坐标周围生成实体
  4. Engine.update(1000/60)  →  Matter.js 根据 velocity 计算所有实体新位置
  5. 边界钳制                 →  所有实体钳制在 [r, worldSize - r] 范围内
  6. checkCollisions         →  自定义覆盖检测 + 吞噬
  7. renderImages            →  相机偏移: screenX = worldX - cameraX
```

**碰撞隔离**: 所有实体 `collisionFilter: { category: xxx, mask: 0 }`。Matter.js 不解析碰撞（不弹开），允许实体自由重叠穿过，吞噬逻辑由 CollisionSystem 的手动覆盖检测接管。

**玩家的移动**: WASD/箭头键设置方向 velocity，鼠标点击设置一次性方向 velocity。速度随体积指数衰减 `t^1.5` 曲线（前期几乎不掉速，后 25% 体积才骤降）。Q 按住加速 2.5 倍速。

## 文件分工

| 文件 | 职责 |
|------|------|
| `game_rules.js` | **唯一的配置中心**, 含 `world.width/height`、移动参数等所有数值 |
| `src/main.js` | 游戏主类, 初始化, gameLoop(含边界钳制 + 蓝量恢复 + 冷却tick), resetGame |
| `src/entities/Player.js` | `createPlayer()`(世界中心生成), `handleKeyboardMovement()`(velocity 驱动) |
| `src/entities/EntitySpawner.js` | `spawnEntities()`, `checkAndSpawnEntities()`, `spawnSmallEntity()`(世界坐标生成) |
| `src/systems/AISystem.js` | AI 行为: `updateEntities()`, `updatePredatorAI()`, `updateMediumAI()`, `randomWalk()`(velocity 驱动) |
| `src/systems/CollisionSystem.js` | 碰撞检测(cover/touch 模式), 玩家碰撞, AI 碰撞(手动距离判断) |
| `src/systems/DevourSystem.js` | `checkDevour()`(玩家吞噬), `checkEntityDevour()`(AI 吞噬), CM增长+scale |
| `src/systems/LevelSystem.js` | `calculateLevel(CM)`, `cmToRadius(CM)`, `getTierConfig(CM)`, `getTierName(CM)` |
| `src/systems/ViewSystem.js` | 已废弃(有界地图不需要反向缩放), 函数体为空 |
| `src/systems/SkillSystem.js` | `useSkill()`: W(护盾 flag+bubble视觉+免疫一次死亡+弹开); `tickBoost()`: Q(按住持续加速, 2.5倍速, 耗蓝0.7/帧, 蓝空过热90帧); `tickAttract()`: E(按住持续吸引, setPosition 匀速拉近, 耗蓝1.2/帧, 蓝空过热120帧) |
| `src/rendering/ImageRenderer.js` | **核心渲染**: 场地背景(星云+星星色系) + 玩家永久3D大气 + Q加速拖尾(脉冲光环+14粒子+6光弧) + W水泡护盾(渐变膜+高光+10闪烁粒子) + 进化光效(粒子/能量弧/冲击环) + 等级提示文字 + 实体(相机偏移) + 方向箭头(屏幕中央) + 威胁圈 + 名称标签 |
| `src/input/InputManager.js` | 键盘/鼠标(世界坐标方向)/UI按钮事件绑定(Q按住/skill1 mousedown+mouseup) |
| `src/ui/HUD.js` | 左上角信息面板(含难度Lv) + 蓝条 + 技能冷却UI更新 + `showVenueTransition()` 场地转换提示 |
| `src/ui/CollectionPanel.js` | **图鉴面板**: 24张常规星系卡片 + 5张隐藏星卡片(谜语暗示/金色样式), 解锁进度, 全屏暂停交互 |
| `src/core/ResourceLoader.js` | 图片预加载 |
| `src/core/SetupCanvas.js` | Canvas 尺寸初始化 |
| `src/core/ConfigValidator.js` | 配置校验 |

## 进化系统

1. **CM → 半径**: `cmToRadius(CM)` — 三段平滑映射
   - CM ≤ 14(玩家起点): `radius = CM / radiusToCmFactor` 线性, 最小 minSize
   - CM 14~50(Level 1 后半段): Level 1 内线性插值 7→12
   - CM ≥ 50(Level 2+): 每等级内平滑插值, 最大 100
2. **等级(Level)**: `calculateLevel(CM)` — 每级 CM 需求递增: `50 + (level-1)×25`
3. **进化触发**: 仅在等级提升时触发 — 吃球即时变大，`calculateLevel(CM) > player.lastLevel` 时启动进化动画
4. **进化期间**: `player.controlsDisabled = true` (禁止移动/技能), `player.evolving = true` (无敌), 持续 `evolutionDuration` ms
5. **进化阶段(Tier)**: `game_rules.js` 中 24 个阶段(星尘→涡状核心星), 每个有独立图片和名称
6. **进化特效**: 屏幕中央显示 "等级提升! + Lv.X 星名"(脉冲缩放+金色发光), 5层粒子光效(爆发粒子+能量弧+冲击环+涡旋团+冰晶)
7. **渲染**: `getTierConfig(CM)` 自动匹配进化图片, **所有实体(玩家+AI)共用此逻辑**

## 图鉴系统

- **常规图鉴（24 张）**: 随玩家 CM 达到 `cmRequired` 自动解锁，显示星球名称/场地/CM值
- **隐藏星域（5 张）**: 位于 `hiddenTiers` 数组，不随 CM 自动解锁

| 隐藏星 | 解锁条件类型 | 参数 | 谜语 |
|--------|-------------|------|------|
| 流浪行星 | `eat` 累计吞噬 | 50 | "在群星间汲取足够的养分…" |
| 脉冲星 | `dashUses` 冲刺次数 | 20 | "反复撕裂空间，直到被宇宙记住…" |
| 暗物质星 | `doubleEat` 连吞(300ms内) | 3 | "在瞬息之间吞噬不止一个猎物…" |
| 蓝离散星 | `noDeathReachVenue` 不败抵达 | 仙女座(3) | "未被死亡触碰，便已抵达遥远的星河…" |
| 超新星遗迹 | `venueReach` 抵达终极场地 | 涡状星系(4) | "走到星图的尽头，看万物终结之地…" |

- 未解锁卡片显示 ✦ 占位符 + 谜语（模糊暗示），已解锁显示真实名称 + 完整描述
- 隐藏卡片金色边框+发光，常规卡片蓝色边框
- 打开图鉴时游戏暂停（`game.collectionOpen` 阻止 gameLoop 后续逻辑）

## 难度递进系统

`tickDifficulty()` 每帧根据 `calculateLevel(player.CM)` 计算 5 个动态参数写入 `game` 对象：

| 维度 | 初始值(Lv.1) | 终点(Lv.24) | 公式 |
|------|:---:|:---:|------|
| 生成间隔 | 1000ms | 250ms | `1000×(1-level×0.055)` 下限250 |
| AI 检测范围 | 400px | 784px | `400+level×16` |
| 追逐概率 | 10% | 28% | `0.10+level×0.008` 上限35% |
| 实体速度上限 | 0.50 | 0.33 | `0.15+level×0.008` |
| 掠食者速度倍率 | ×1.00 | ×1.13 | `1+level×0.057` |

AISystem 和 EntitySpawner 从 `game.aiDetectionRange`/`aiChaseProbability`/`aiMaxSpeed`/`predatorSpeedMult` 读取动态值。

## 场地系统（4 星系）

依据 `planet_evolution_path.md`，4 个场地随玩家 CM 增长自动转换：

| 场地 | CM阈值 | 实体CM上限 | 实体数 | 掠食者 | 背景色系 | 星云色 |
|------|--------|-----------|--------|--------|----------|--------|
| 太阳系 | 0 | 25 | 120 | 3 | 深蓝黑 | 蓝色 |
| 半人马座阿尔法星系 | 1100 | 45 | 100 | 4 | 暖黑 | 橙黄色 |
| 仙女座星系 M31 | 2975 | 65 | 80 | 5 | 紫黑 | 紫色 |
| 涡状星系 M51 | 5300 | 90 | 60 | 6 | 暗黑 | 粉色 |

**转换机制**：
- 进化结束后检测 `CM >= nextVenue.minCm` → 触发转换
- `respawnForVenue()`: 清空所有旧实体（保留玩家）→ 按新场地配置重生
- `renderVenueBackground()`: 3秒渐变过渡（背景色 + 3团星云 + 800颗星星色系）
- `showVenueTransition()`: 屏幕中央大字提示（缩放弹入+3秒驻留+淡出）
- 持续生成 (`checkAndSpawnEntities`) 受当前场地 `entityCmMax` 上限约束

## 玩家视觉效果

- **永久 3D 大气**: 6层云涡弧(正反向旋转) + 球体光影 + 涡旋团 + 辉光 + 50颗轨道冰晶 — 始终可见
- **Q 加速拖尾**: 按住 Q 时激活 — 橙金脉冲光环(呼吸收缩) + 14节蛇形拖尾粒子 + 6道旋转光弧
- **W 水泡护盾**: 蓝色半透明泡泡 — 径向渐变膜 + 左上高光弧 + 10颗闪烁粒子 + 最后 25% 淡出
- **进化特效**: 仅在等级提升时触发（见进化系统）, 72粒子系统(爆发/火星/拖尾循环)

## 关键约定

- **所有配置从 `game_rules.js` 读取**, 不要硬编码数值
- **实体属性**: `.circleRadius`, `.CM`, `.position`, `.label`('player'/'entity'/'predator')
- **移动**: 玩家和 AI 都用 `Body.setVelocity` 驱动, `Engine.update` 推导位置, **不再用 setPosition 覆盖**
- **碰撞**: `collisionFilter.mask = 0` 禁用 Matter.js 碰撞解析, 吞噬由 CollisionSystem 手动处理
- **吞噬**: CM += 猎物CM × 0.3; 半径走 `cmToRadius()`; 玩家和 AI 吞噬走同一个函数
- **渲染**: 世界坐标 → 屏幕坐标 = `entity.position - camera`, camera = player.position - screenCenter
- **不要使用 Matter.js Render**, 所有渲染在 `ImageRenderer.js` 中手动完成
- **`game` 对象**贯穿全局: `game.player`, `game.entities[]`, `game.keys{}`, `game.moveDirection`, `game.mouseDirection`, `game.viewWidth`

## 配置速查 (game_rules.js)

| 分类 | 关键参数 |
|------|----------|
| 世界 | `world.width/height` = 8000 |
| 玩家 | `initialRadius: 7`, `maxRadius: 100` |
| 移动 | `playerSpeed: 4`, `minPlayerSpeed: 1`, `speedCurveExponent: 1.5` |
| 实体 | `initialCount: 120`, `predatorCount: 3`, `minSize: 3`, `edibleRatio: 0.85` |
| 等级 | `initialCmPerLevel: 50`, `radiusPerLevel: 5` |
| 吞噬 | `sizeRatio: 1.3`, `cmGainFactor: 0.3`, `radiusToCmFactor: 2` |
| 碰撞 | `detectionMode: 'cover'` |
| AI | `detectionRange: 400`, `chaseProbability: 0.1` |
| 难度 | `spawnIntervalDecay: 0.055`, `detectionPerLevel: 16`, `chasePerLevel: 0.008` |
| 技能 | speedBoost(multiplier 2.5, 耗蓝0.7/帧, 过热90帧), shield(3000ms, mana 30, knockback 15), attract(范围400, 耗蓝1.2/帧, 拉速1.5, 过热120帧) |
| 蓝量 | `manaMax: 100`, `manaRegen: 0.12/帧` |

## 当前实际状态

- ✅ Canvas 渲染(自定义)、有界地图+相机跟随、velocity 驱动移动、吞噬成长、AI 行为(逃跑/追逐)、进化阶段+图片(损坏图片 fallback 纯色)、技能系统(Q加速(按住)/W水泡护盾(免疫+弹开)/E吸引(按住)) + 蓝条+过热冷却UI、HUD、等级提升进化动画+禁操+无敌+特效、4场地系统(自动转换/清场重生/背景渐变/文字提示)、玩家永久3D大气包围效果、Q加速拖尾特效、W水泡护盾视觉、5维度难度递进、星图图鉴(24常规+5隐藏星+谜语)
- ❌ 音效系统、小地图、引力扭曲效果、对象池

## 构建命令

```
npm run dev    # 开发
npx vite build # 生产构建
```

## 代码提交规则

- 只有开发者提出来才需要提交
