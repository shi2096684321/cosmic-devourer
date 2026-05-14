# 寰宇吞噬体 (Cosmic Devourer)

太空题材吞噬成长游戏。Vite + Matter.js + Canvas + JS ES Module。

## 核心架构：相对移动

玩家固定在屏幕中央，移动靠反向平移所有实体和星空背景。`src/entities/Player.js` 中的 `movePlayer()` 是本项目的核心。

## 文件结构

```
src/
├── main.js                    ← 游戏主类, gameLoop
├── entities/
│   ├── Player.js              ← 玩家创建 & 相对移动
│   └── EntitySpawner.js       ← 实体生成
├── systems/
│   ├── AISystem.js            ← AI 行为(逃跑/追逐/漫游)
│   ├── CollisionSystem.js     ← 碰撞检测(cover/touch)
│   ├── DevourSystem.js        ← 吞噬逻辑(玩家&AI共用等级公式)
│   ├── LevelSystem.js         ← 等级/进化阶段计算
│   ├── SkillSystem.js         ← Q冲刺/W护盾/E吸引
│   └── ViewSystem.js          ← 视角缩放
├── rendering/
│   └── ImageRenderer.js       ← 核心渲染(星空+实体+UI)
├── input/
│   └── InputManager.js        ← 键盘/鼠标事件
├── ui/
│   └── HUD.js                 ← 信息面板
└── core/
    ├── ResourceLoader.js      ← 图片预加载
    ├── SetupCanvas.js         ← Canvas初始化
    └── ConfigValidator.js     ← 配置校验
```

## 关键约定

- 所有配置从 `game_rules.js` 读取
- Matter.js 仅用于物理计算，渲染在 ImageRenderer 手动完成
- 实体属性: .circleRadius, .CM, .label('player'/'entity'/'predator')
- 吞噬成长统一走 calculateLevel(CM) 公式，自动匹配进化图片

## 当前状态

已完成: Canvas渲染、相对移动、吞噬成长、AI行为、24阶进化(图片+名称)、技能系统、HUD、视角缩放
未完成: 音效、小地图、引力扭曲、粒子系统、对象池
