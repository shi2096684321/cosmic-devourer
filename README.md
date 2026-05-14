# ai-game

#### 介绍

{**以下是 Gitee 平台说明，您可以替换此简介**
Gitee 是 OSCHINA 推出的基于 Git 的代码托管平台（同时支持 SVN）。专为开发者提供稳定、高效、安全的云端软件开发协作平台
无论是个人、团队、或是企业，都能够用 Gitee 实现代码托管、项目管理、协作开发。企业项目请看 <https://gitee.com/enterprises>}

#### 软件架构

软件架构说明

#### 安装教程

1. xxxx
2. xxxx
3. xxxx

#### 使用说明

1. xxxx
2. xxxx
3. xxxx

#### 参与贡献

1. Fork 本仓库
2. 新建 Feat\_xxx 分支
3. 提交代码
4. 新建 Pull Request

#### 特技

1. 使用 Readme\_XXX.md 来支持不同的语言，例如 Readme\_en.md, Readme\_zh.md
2. Gitee 官方博客 [blog.gitee.com](https://blog.gitee.com)
3. 你可以 <https://gitee.com/explore> 这个地址来了解 Gitee 上的优秀开源项目
4. [GVP](https://gitee.com/gvp) 全称是 Gitee 最有价值开源项目，是综合评定出的优秀开源项目
5. Gitee 官方提供的使用手册 <https://gitee.com/help>
6. Gitee 封面人物是一档用来展示 Gitee 会员风采的栏目 <https://gitee.com/gitee-stars/>

<br />

#### 项目结构说明
src/
├── core/ # 🧠 核心层
│ ├── ConfigValidator.js # 配置校验
│ ├── Engine.js # 物理引擎工厂
│ ├── ResourceLoader.js # 图片预加载
│ └── SetupCanvas.js # Canvas 初始化
│
├── entities/ # 🎮 实体层
│ ├── Player.js # 玩家创建+移动+键盘处理
│ └── EntitySpawner.js # 球体生成+刷新
│
├── systems/ # ⚙️ 系统层（业务逻辑）
│ ├── AISystem.js # AI 行为（逃跑/追逐/猎杀）
│ ├── CollisionSystem.js # 碰撞检测+吞噬判定
│ ├── DevourSystem.js # 吞噬执行+成长计算
│ ├── SkillSystem.js # 技能系统（冲刺/护盾/吸引）
│ ├── ViewSystem.js # 视角缩放+实体缩小
│ └── LevelSystem.js # 等级/进化/外观配置
│
├── rendering/ # 🎨 渲染层
│ └── ImageRenderer.js # 圆形裁剪图片+移动箭头
│
├── input/ # ⌨️ 输入层
│ └── InputManager.js # 事件监听+技能绑定
│
├── ui/ # 📱 UI 层
│ └── HUD.js # 状态面板+GameOver
│
├── main.js # 🏗️ 编排器（112行）
└── style.css # 样式
