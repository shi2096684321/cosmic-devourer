---
name: "game-rule"
description: "游戏核心规则玩法介绍"
---

# 游戏角色
  - 玩家角色：固定在屏幕中心
    - 拥有独特的技能，由玩家操控
    - 键盘上下左右键（支持斜向移动）
    - 跟随鼠标移动
    - 罗盘指向移动（右键轮盘 / 触屏）
  - 机器人角色：label 为 `'robot'`，随机在玩家视角外生成
    - 具有 AI 自动移动能力（空间哈希寻路、dt 帧率无关运动）
    - 只有吞噬能力，无其他技能
    - 威胁（比自己大的球）100% 逃跑，猎物追逐受 chaseProb 概率控制
    - 速度通过 `initRobotSpeed` 生成时固定、`recalcRobotSpeed` 吞噬后重算
    - 机器人速度与玩家共用同一套衰减参数
  - BOSS角色：随机在玩家视角外生成
    - 自动移动
    - 可以发射子弹攻击玩家
    - 具有血条，玩家攻击会减少血量，血量为 0 时死亡

# 核心玩法
  - **成长机制**：
  - 吞噬比自己小的球体（CM 对比：猎物 CM < 自身 CM × sizeRatio × 0.9）
  - **碰撞检测规则**：
    - 使用 CM 和 circleRadius 判断
    - 玩家 CM > 球 CM × sizeRatio：玩家吃掉球
    - 球 CM >= 玩家 CM × sizeRatio：玩家死亡（除非有护盾）
    - 大小相近（不满足吞噬条件）：不触发任何效果
  - 吃球后 CM 值增加，体积变大（最大半径 100 像素）
  - 体积增长机制：吃球后增长所吃球 CM 值的 `cmGainFactor`（0.3）倍
  - **等级系统**：
    - 随着 CM 值提升，等级会逐步提升
    - 每级所需的 CM 值是递增的：1 级需要 50 CM，之后每级 +25 CM
    - 等级越高，升级需要的球越多，游戏难度逐渐增加
  - **速度衰减**（玩家与机器人共用）：
    - `speed = playerSpeed - (playerSpeed - minPlayerSpeed) × (radius / maxRadius)^speedCurveExponent`
    - `playerSpeed = 4.0`, `minPlayerSpeed = 3`, `speedCurveExponent = 1`（线性衰减）
    - 机器人等价的 CM 衰减：`t = CM / (maxRadius × radiusToCmFactor)`
    - Q 加速 ×2.5 倍
- **星球生成**：
  - 基础生成间隔 900ms
  - 根据吃球速度动态调整（吃的越快生成越快）
  - 根据当前星球数量动态调整（数量越少生成越快）
  - 生成间隔最低限制 350ms
  - 新星球在玩家视角外生成（最小距离 150px，最大距离为世界宽度 70% 以内）
- **AI 系统**：
  - 标签：label `'robot'`
  - 空间哈希网格（AI_CELL=300），3×3 邻居搜索
  - 小机器人（CM ≤ smallSizeThreshold=10）：检测到玩家在范围内直接远离
  - 大机器人（CM > 10）：扫描邻居 → 威胁优先（100% 逃跑）→ 猎物次之（chaseProb 概率追逐）→ 无目标随机漫步
  - 目标锁定：时间制 0.5~1.0 秒（帧率无关）
  - 转向：lerpVelocity 使用 dt 解耦的指数移动平均
  - 减速：clampSpeed 使用 dt 解耦的阻尼
  - 速度管理：生成时 initRobotSpeed 固定 `_targetSpeed`，吞噬时 recalcRobotSpeed 重算
  - 对象池复用时会清理 `_speedRatio`/`_targetSpeed`/`_aiLock` 残留属性
- **进化线路**
  - 参考 `planet_evolution_path.md` 文件
