---
name: "cosmic-devourer"
description: "星空吃吃吃：吞噬进化 (Cosmic Devourer) - 太空题材吞噬成长游戏。基于 Matter.js + Canvas 的 Web 游戏。Invoke when working in d:\\program\\ai-game project."
---

# 星空吃吃吃：吞噬进化 (Cosmic Devourer)

太空题材"大鱼吃小鱼"吞噬游戏。Vite + Matter.js + Canvas + JS ES Module。

## 入口 & 主循环

- `index.html` → `src/main.js` (class `CosmicDevourer`)
- 游戏循环: `tickDifficulty` → `handleKeyboardMovement` → `updateEntities(AI)` → `checkAndSpawnEntities` → 冷却tick → `tickBoost` → `tickAttract` → 蓝量恢复 → `Engine.update(1000/60)` → 进化计时 → 边界钳制 → `checkCollisions` → `renderImages` → `autoSave`(每10秒)
- 主循环通过 `requestAnimationFrame(timestamp)` 计算 `dt`（秒），传入 AI 系统实现帧率无关的运动
- 图鉴打开时: `tickCollection` → `renderCollectionIfDirty`（暂停世界更新）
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

**玩家的移动**: WASD/箭头键设置方向 velocity，鼠标点击设置一次性方向 velocity。速度随体积衰减 `t^1` 曲线（线性衰减）。Q 按住加速 2.5 倍速。机器人速度与玩家共用同一套速度衰减参数。

## 文件分工

| 文件 | 职责 |
|------|------|
| `game_rules.js` | **唯一的配置中心**, 含 `world.width/height`、移动参数等所有数值 |
| `src/main.js` | 游戏主类, 初始化, gameLoop(含边界钳制 + 蓝量恢复 + 冷却tick), resetGame |
| `src/entities/Player.js` | `createPlayer()`(世界中心生成), `handleKeyboardMovement()`(velocity 驱动) |
| `src/entities/EntitySpawner.js` | `spawnEntities()`, `checkAndSpawnEntities()`, `spawnSmallEntity()`(世界坐标生成) |
| `src/systems/AISystem.js` | AI 行为: `updateEntities()`, `updateRobotAI()`, `randomWalk()`(velocity 驱动+dt 帧率无关), 空间哈希寻路, `initRobotSpeed()`/`recalcRobotSpeed()` 速度管理 |
| `src/systems/CollisionSystem.js` | 碰撞检测(cover/touch 模式), 玩家碰撞, AI 碰撞(手动距离判断) |
| `src/systems/DevourSystem.js` | `checkDevour()`(玩家吞噬), `checkEntityDevour()`(AI 吞噬), CM增长+scale |
| `src/systems/LevelSystem.js` | `calculateLevel(CM)`, `cmToRadius(CM)`, `getTierConfig(CM)`, `getTierName(CM)` |
| `src/systems/ViewSystem.js` | 已废弃(有界地图不需要反向缩放), 函数体为空 |
| `src/systems/SkillSystem.js` | `useSkill()`: W(护盾 flag+bubble视觉+免疫一次死亡+弹开); `tickBoost()`: Q(按住持续加速, 2.5倍速, 耗蓝0.7/帧, 蓝空过热90帧); `tickAttract()`: E(按住持续吸引, setPosition 匀速拉近, 耗蓝1.2/帧, 蓝空过热120帧) |
| `src/systems/SoundSystem.js` | **音效引擎**: Web Audio API 程序化合成 10 种音效（见音效系统章节），预留 `PROD_AUDIO_FILE` 标记替换高音质文件 |
| `src/systems/SaveSystem.js` | **存档系统**: `saveGame()`/`loadSaveData()`/`deleteSave()`（游戏进度）；`saveCollection()`/`loadCollection()`（图鉴永久保留）；`saveSkin()`/`loadSkin()`（皮肤）；`autoSave()`（每10秒+beforeunload） |
| `src/systems/ObjectPool.js` | **对象池**: `acquireFromPool()` 复用/新建 Body；`releaseToPool()` 归还；`releaseAllToPool()` 批量回收；池上限 300，Boss 不进池 |
| `src/rendering/ImageRenderer.js` | **核心渲染**: 场地背景(星云+星星色系) + 玩家永久3D大气 + Q加速拖尾(脉冲光环+14粒子+6光弧) + W水泡护盾(渐变膜+高光+10闪烁粒子) + 进化光效(粒子/能量弧/冲击环) + 等级提示文字 + 实体(相机偏移) + 方向箭头(屏幕中央) + 威胁圈 + 名称标签 + 右键轮盘渲染 |
| `src/input/InputManager.js` | 键盘/鼠标(左键点击/右键轮盘)/触屏轮盘(touchstart/move/end)/UI按钮事件绑定 |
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

`tickDifficulty()` 每帧根据 `calculateLevel(player.CM)` 计算动态参数写入 `game` 对象：

| 维度 | 初始值(Lv.1) | 终点(Lv.24) | 公式 |
|------|:---:|:---:|------|
| 生成间隔 | 900ms | 350ms | `900×(1-level×0.065)` 下限350 |
| AI 检测范围 | 600px | ~1128px | `600+level×22` |
| 追逐概率 | 25% | ~55% | `0.25+level×0.0125` |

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
- **右键轮盘**: 右键按住出现圆形轮盘, 拖拽控制方向(手柄+8刻度+方向线), 死区15%, 手柄离中心越远速度越快。桌面右键 + 手机单指触屏均支持
- **呼吸动画**: 球体半径脉动, 体积越小呼吸越快(3.0Hz → 1.2Hz 线性插值, 随半径渐变)

## 皮肤系统

- **解锁即换肤**: 图鉴中已解锁卡片可点击切换为对应星体的外观图片, 仅改变渲染图片, 体积(CM/radius)不受影响
- **独立持久化**: localStorage key `cosmic_devourer_skin`, 不受游戏存档删档影响
- **入口**: 底部圆形按钮显示当前皮肤缩略图(金色边框), 未选皮肤时显示灰色 `外观` 文字
- **视觉反馈**: 当前皮肤卡片金色边框+发光+`使用中` 徽章, 点击已选皮肤取消回到默认(按CM自动匹配)
- **代码链路**: `buildCard` 点击 → `game.setSkin(tier)` → `saveSkin()` + `updateSkinEntry()` → `ImageRenderer` 渲染时优先 `game.activeSkin.imagePath`

## 音效系统

通过 Web Audio API OscillatorNode 程序化合成, 无需外部音频文件。所有 `SoundSystem.play*()` 方法内部已有 `// PROD_AUDIO_FILE` 注释标记, 替换为 `decodeAudioData` + `BufferSource` 即可接入高音质 OGG/MP3。

| 方法 | 触发时机 | 合成方式 |
|------|----------|----------|
| `playEat()` | 吞噬实体 | 正弦blip + 三角副音 + 白噪声 |
| `playLevelUp()` | 等级提升 | 5音上行琶音 → 高音尾音 |
| `playShield()` | W 激活护盾 | 水晶高音 + 三角泛音 + 高频噪 |
| `tickBoost()` | Q 加速中(每12帧) | 低频锯齿波引擎声 |
| `tickAttract()` | E 吸引中(每15帧) | 下降吸气声 + 低噪 |
| `playKnockback()` | 护盾弹开敌人 | 低频方波打击声 |
| `playGameOver()` | 游戏结束 | 5音下行哀叹 |
| `playVenueTransition()` | 场地转换 | 3层递增和弦 |
| `tickDanger()` | 掠食者接近(每50帧) | 低频方波脉冲 |
| `playClick()` | UI点击(预留) | 短促高频 click |

**配置**: `game_rules.js → sound: { enabled, masterVolume }`

## 存档系统

三个独立 localStorage key, 互不干扰：

| Key | 内容 | 生命期 |
|-----|------|--------|
| `cosmic_devourer_save` | 游戏进度(玩家CM/位置/实体/场地/蓝量等) | 新游戏/死亡时删除 |
| `cosmic_devourer_collection` | 图鉴解锁列表 | 永久保留 |
| `cosmic_devourer_skin` | 当前皮肤 | 永久保留 |

**自动保存**: 每 10 秒 + `beforeunload` 页面关闭前  
**继续游戏**: 启动时检测存档存在 → 显示"继续游戏"按钮 → `loadGame()` 直接以保存半径创建 body（不再用有问题的 `Body.scale` 缩放）  
**死亡**: 自动 `deleteSave()` 删档, 防止复活读档

## 对象池

复用 Matter.js Body 避免频繁创建/销毁导致的 GC 压力。

**池参数**: `MAX_POOL_SIZE = 300`, Boss 不进池

**接入点**:
- `EntitySpawner.js`: 所有 `spawn*()` 用 `acquireFromPool()` 替代 `Bodies.circle`
- `DevourSystem.js`: `removeEntity()` 用 `releaseToPool()` 替代 `World.remove + splice`
- `main.js`: 实体裁剪(cullDist > 2000)用 `releaseToPool()`; `resetGame()` 调用 `clearPool()`

**复用流程**: `acquireFromPool` → 池中有则 `setPosition + scale + 属性重置（含 _speedRatio/_targetSpeed/_aiLock 清理） + World.add`, 池空则新建 `Bodies.circle` → 归还时 `World.remove` 后 push 回数组

## 关键约定

- **所有配置从 `game_rules.js` 读取**, 不要硬编码数值
- **实体属性**: `.circleRadius`, `.CM`, `.position`, `.label`('player'/'robot'), `._targetSpeed`, `._speedRatio`, `._aiLock`
- **AI 判断**: 统一使用 CM 而非半径进行大小比较和威胁判定；威胁检测 100% 逃跑，猎物追逐受 chaseProb 概率控制
- **移动**: 玩家和 AI 都用 `Body.setVelocity` 驱动, `Engine.update` 推导位置, 机器人速度与玩家共用同一套衰减参数
- **速度**: 机器人速度通过 `initRobotSpeed` 在生成时固定，`recalcRobotSpeed` 在吞噬时重算；`lerpVelocity`/`clampSpeed` 使用 dt 帧率解耦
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
| 移动 | `playerSpeed: 4`, `minPlayerSpeed: 3`, `speedCurveExponent: 1` |
| 实体 | `initialRobotCount: 120`, `minSizeCm: 16`, `maxSizeCm: 48` |
| 等级 | `initialCmPerLevel: 50`, `radiusPerLevel: 5` |
| 吞噬 | `sizeRatio: 1.3`, `cmGainFactor: 0.3`, `radiusToCmFactor: 2` |
| 碰撞 | `detectionMode: 'cover'` |
| AI | `detectionRange: 600`, `chaseProbability: 0.25`, `smallSizeThreshold: 10`(CM) |
| 难度 | `spawnIntervalDecay: 0.065`, `detectionPerLevel: 22`, `chasePerLevel: 0.0125` |
| 技能 | speedBoost(multiplier 2.5, 耗蓝0.7/帧, 过热90帧), shield(3000ms, mana 30, knockback 15), attract(范围400, 耗蓝1.2/帧, 拉速1.5, 过热120帧) |
| 蓝量 | `manaMax: 100`, `manaRegen: 0.12/帧` |
| 轮盘 | `wheelControl: { radius: 100, handleRadius: 16, deadzoneRatio: 0.15 }` |
| 呼吸 | `breathing: { amplitude: 0.015, speedMin: 3.0, speedMax: 1.2 }` |
| 音效 | `sound: { enabled: true, masterVolume: 0.5 }` |
| 进化 | `evolutionDuration: 2000`(ms) |

## 当前实际状态

- ✅ Canvas 渲染(自定义)、有界地图+相机跟随、velocity 驱动移动、吞噬成长、AI 行为(威胁 100% 逃跑/猎物追逐/CM 判断/时间制目标锁定)、进化阶段+图片、技能系统(Q加速(按住)/W水泡护盾(免疫+弹开)/E吸引(按住)) + 蓝条+过热冷却UI、HUD、等级提升进化动画+禁操+无敌+特效、4场地系统(自动转换/清场重生/背景渐变/文字提示)、玩家永久3D大气包围效果、Q加速拖尾特效、W水泡护盾视觉、3维度难度递进(生成间隔/检测范围/追逐概率)、星图图鉴(24常规+5隐藏星+谜语)、Web Audio 音效引擎(10种合成音效)、游戏存档系统(localStorage 3独立key)、皮肤系统(图鉴换肤+独立持久化)、对象池(Body 复用+AI属性清理 减少 GC)、右键轮盘控制(桌面+触屏)、呼吸动画(体积越大越慢)、帧率无关运动(dt 解耦 lerpVelocity/clampSpeed)、机器人速度衰减(与玩家共用同一套参数)

## 构建命令

```
npm run dev    # 开发
npx vite build # 生产构建
```

## 代码提交规则

- 只有开发者提出来才需要提交

## 代码规范

- 所有代码必须尽可能的复用
- 所有代码必须考虑性能
- 所有代码必须添加少量注解, 说明关键逻辑和参数
- 所有代码必须符合 Matter.js 规范, 不要硬编码数值
- 使用CM作为逻辑判断的统一单位
- AI 系统所有运动使用 dt 参数实现帧率无关
- 速度衰减参数 playerSpeed/minPlayerSpeed/speedCurveExponent 玩家与机器人共用