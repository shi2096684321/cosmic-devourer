// 游戏规则配置文件
// 通过修改此文件来调整游戏参数和规则

const gameRules = {
  // 🌌 游戏背景故事
  story: {
    intro: '宇宙诞生于一场大爆炸。在那之后，无数星尘在虚空中飘荡、碰撞、聚合……它们中的一些，成为了恒星；另一些，成为了行星；而剩下的，在漫长的岁月中成为了吞噬者——一种以吞噬其他天体为生的原始存在。',
    chapter: '你，就是其中之一。\n\n你诞生于太阳系边缘的一团星云中，只有微尘般大小。在浩瀚的宇宙面前，你渺小得不值一提。但你知道——每一颗恒星都曾是一粒微尘，每一个星系都从吞噬开始。\n\n你的命运，由你自己一口一口吃出来。',
    ending: '当最后一颗星辰的光芒在你体内熄灭，宇宙重新归于寂静。你闭上眼，感受到体内亿万星球的脉动——它们从未消失，只是换了一种方式存在。\n\n你不是吞噬者，你是宇宙的容器。',
  },

  // 玩家初始属性
  player: {
    initialRadius: 14,        // 初始半径
    minRenderRadius: 8,        // 最小渲染半径（纯显示，不影响逻辑）
    initialSpeed: 0.25,          // 初始移动速度
    maxRadius: 100,            // 最大半径
    invincibilityDuration: 5000, // 初始无敌时间（毫秒）
    evolutionDuration: 1000,      // 进化动画持续时间（毫秒）
  },

  // 动态视觉效果
  visualEffects: {
    // 呼吸脉动
    breathing: {
      enabled: true,
      amplitude: 0.015,     // 半径缩放幅度
      speedMin: 3.0,        // 最小时脉动频率 (Hz) — 小体积快节奏
      speedMax: 1.2,        // 最大时脉动频率 (Hz) — 大体积慢沉
      speedExponent: 0.5,   // 速度衰减曲线指数(<1=早期快速下降, =1=线性, >1=后期骤降)
    },
    // 吞噬反馈
    swallowEffect: {
      duration: 350,        // 弹性缩放持续时间 (ms)
      elasticScale: 0.12,   // 最大弹性缩放比例
      ringDuration: 400,    // 脉冲光环持续时间 (ms)
    },
    // 边缘辉光
    edgeGlow: {
      enabled: true,
      baseIntensity: 0.06,
      pulseAmplitude: 0.03,
      pulseSpeed: 1.8,
    },
    // 危险预警
    warning: {
      enabled: true,
      range: 500,           // 检测范围
      dangerMaxFactor: 0.7, // 最大红色强度
    },
    // 移动拉伸
    movementStretch: {
      enabled: true,
      maxStretch: 0.04,     // 最大拉伸比例
    },
  },
  
  // 实体外观配置
  appearance: {
    // 机器人配置
    robot: {
      useImage: true,              // 是否使用图片（true: 使用图片, false: 使用颜色）
      imagePath: 'src/assets/me.png', // 图片路径（支持 GIF 动图）
      imageWidth: 40,               // 图片宽度
      imageHeight: 40,              // 图片高度
      // 如果不使用图片，则使用以下颜色配置
      hueMin: 0,                    // 色相最小值
      hueMax: 360,                  // 色相最大值
      saturation: 70,               // 饱和度
      lightness: 50,                // 亮度
    },
    // 玩家配置
    player: {
      useImage: true,              // 是否使用图片
      imagePath: 'src/assets/me.png',   // 图片路径
      imageWidth: 40,               // 图片宽度
      imageHeight: 40,              // 图片高度
      // 如果不使用图片，则使用以下颜色配置
      fillStyle: '#ffcc00',         // 填充颜色
      strokeStyle: '#ffffff',       // 边框颜色
      lineWidth: 4,                 // 边框宽度
    }
  },
  
  // 等级规则
  levels: {
    initialCmPerLevel: 80,        // 初始每级所需的 CM 值（1-5 级）
    cmPerLevelGrowth: 60,         // 每级增加的 CM 需求（越大后期越难）
    radiusPerLevel: 5,            // 每级增加的半径
  },
  
  // 进化等级划分（依据 planet_evolution_path.md）
  // 每个等级可配置 imagePath（图片路径）、imageWidth/imageHeight（图片原始尺寸）
  // 默认均使用 me.png，替换图片后修改对应字段即可
  evolution: [
    // === 太阳系（基础场地）===
    { name: '星尘', cmRequired: 0, imagePath: 'src/assets/星尘.png', imageWidth: 40, imageHeight: 40 },
    { name: '水星', cmRequired: 50, imagePath: 'src/assets/水星.jpeg', imageWidth: 40, imageHeight: 40 },
    { name: '火星', cmRequired: 125, imagePath: 'src/assets/火星.jpg', imageWidth: 40, imageHeight: 40 },
    { name: '金星', cmRequired: 225, imagePath: 'src/assets/金星.jpeg', imageWidth: 40, imageHeight: 40 },
    { name: '地球', cmRequired: 350, imagePath: 'src/assets/地球.png', imageWidth: 40, imageHeight: 40 },
    { name: '海王星', cmRequired: 500, imagePath: 'src/assets/海王星.jpeg', imageWidth: 40, imageHeight: 40 },
    { name: '天王星', cmRequired: 675, imagePath: 'src/assets/天王星.jpeg', imageWidth: 40, imageHeight: 40 },
    { name: '土星', cmRequired: 875, imagePath: 'src/assets/土星.png', imageWidth: 40, imageHeight: 40 },
    { name: '木星', cmRequired: 1100, imagePath: 'src/assets/木星.png', imageWidth: 40, imageHeight: 40 },
    // === 半人马座阿尔法星系（进阶场地）===
    { name: '阿尔法星b', cmRequired: 1350, imagePath: 'src/assets/阿尔法星b.png', imageWidth: 40, imageHeight: 40 },
    { name: '比邻星b', cmRequired: 1625, imagePath: 'src/assets/比邻星b.jpg', imageWidth: 40, imageHeight: 40 },
    { name: '阿尔法星c', cmRequired: 1925, imagePath: 'src/assets/阿尔法星c.png', imageWidth: 40, imageHeight: 40 },
    { name: '半人马β星', cmRequired: 2250, imagePath: 'src/assets/半人马β星.png', imageWidth: 40, imageHeight: 40 },
    { name: '半人马α星', cmRequired: 2600, imagePath: 'src/assets/半人马α星.png', imageWidth: 40, imageHeight: 40 },
    { name: '半人马巨行星', cmRequired: 2975, imagePath: 'src/assets/半人马巨行星.png', imageWidth: 40, imageHeight: 40 },
    // === 仙女座星系（高阶场地）===
    { name: 'M31-1号星', cmRequired: 3375, imagePath: 'src/assets/M31-1号星.png', imageWidth: 40, imageHeight: 40 },
    { name: 'M31-2号星', cmRequired: 3800, imagePath: 'src/assets/M31-2号星.png', imageWidth: 40, imageHeight: 40 },
    { name: 'PA-99-N2', cmRequired: 4250, imagePath: 'src/assets/PA-99-N2.png', imageWidth: 40, imageHeight: 40 },
    { name: 'M31ULS1b', cmRequired: 4750, imagePath: 'src/assets/M31ULS1b.png', imageWidth: 40, imageHeight: 40 },
    { name: '仙女座超巨行星', cmRequired: 5300, imagePath: 'src/assets/仙女座超巨行星.png', imageWidth: 40, imageHeight: 40 },
    // === 涡状星系（终极场地）===
    { name: 'M51-1号星', cmRequired: 5850, imagePath: 'src/assets/M51-1号星.png', imageWidth: 40, imageHeight: 40 },
    { name: 'M51ULS1b', cmRequired: 6425, imagePath: 'src/assets/M51ULS1b.png', imageWidth: 40, imageHeight: 40 },
    { name: '涡状巨行星A', cmRequired: 7025, imagePath: 'src/assets/涡状巨行星A.png', imageWidth: 40, imageHeight: 40 },
    { name: '涡状核心星', cmRequired: 7650, imagePath: 'src/assets/涡状核心星.png', imageWidth: 40, imageHeight: 40 },
  ],

  // 隐藏星球图鉴（不显示在常规进化列表中，满足特殊条件后解锁）
  hiddenTiers: [
    {
      name: '流浪行星',
      desc: '在星际间流浪的孤独行星',
      imagePath: 'src/assets/流浪行星.png',
      imageWidth: 40, imageHeight: 40,
      condition: { type: 'eat', value: 50 },
      lockedRiddle: '在群星间汲取足够的养分…'
    },
    {
      name: '脉冲星',
      desc: '以极高频率辐射电磁波的中子星',
      imagePath: 'src/assets/脉冲星.png',
      imageWidth: 40, imageHeight: 40,
      condition: { type: 'dashUses', value: 20 },
      lockedRiddle: '反复撕裂空间，直到被宇宙记住…'
    },
    {
      name: '暗物质星',
      desc: '由暗物质构成的神秘天体，肉眼不可见',
      imagePath: 'src/assets/暗物质星.png',
      imageWidth: 40, imageHeight: 40,
      condition: { type: 'doubleEat', value: 3 },
      lockedRiddle: '在瞬息之间吞噬不止一个猎物…'
    },
    {
      name: '蓝离散星',
      desc: '星团中异常年轻的恒星，如同被时间遗忘',
      imagePath: 'src/assets/兰离散星.png',
      imageWidth: 40, imageHeight: 40,
      condition: { type: 'noDeathReachVenue', value: 3 },
      lockedRiddle: '未被死亡触碰，便已抵达遥远的星河…'
    },
    {
      name: '超新星遗迹',
      desc: '恒星爆炸后残留的壮丽遗迹',
      imagePath: 'src/assets/0.png',
      imageWidth: 40, imageHeight: 40,
      condition: { type: 'venueReach', value: 4 },
      lockedRiddle: '走到星图的尽头，看万物终结之地…'
    },
  ],
  
  // 实体生成规则
  entities: {
    initialRobotCount: 120,    // 初始机器人生成数量
    minSizeCm: 16,             // 最小实体 CM
    maxSizeCm: 48,             // 最大实体 CM
    minSpeed: 2,            // 最小速度（最大体积时速度下限）
    maxSpeed: 4.0,            // 最大速度（最小体积时速度上限）
    minSpawnDistance: 150,    // 生成时与玩家的最小距离
    spawnInterval: 900,       // 基础生成间隔（毫秒）
    minSpawnInterval: 350,    // 最小生成间隔（毫秒）
    spawnCountBase: 4,        // 基础生成数量
    edibleRatio: 0.38,        // 生成可吃球的比例（越低大球越多，难度越高）
    levelBigBias: 0.05,       // 每级增加生成大球的概率（0.05=每级+5%）
    maxBigBias: 0.65,         // 大球概率上限
    viewportMargin: 80,       // 视角外生成的安全边距（像素）
  },
  
  // AI 行为规则
  ai: {
    detectionRange: 600,       // AI 检测范围（像素）
    smallSizeThreshold: 10,    // 小球阈值（CM <= 此值视为小球，会逃跑）
    chaseProbability: 0.25,   // 每帧追逐/逃跑概率（越高反应越快）
  },
  
  // 难度递进（基于玩家等级线性叠加）
  difficulty: {
    spawnIntervalBase: 1000,       // 基础生成间隔(ms)，等级越高间隔越短
    spawnIntervalMin: 180,         // 生成间隔下限
    spawnIntervalDecay: 0.065,     // 每级缩短比例
    detectionBase: 450,            // AI 基础检测范围
    detectionPerLevel: 22,         // 每级增加检测范围
    chaseBase: 0.14,               // 基础追逐概率
    chasePerLevel: 0.012,          // 每级增加概率
    entitySpeedBase: 0.25,         // 实体基础速度
    entitySpeedPerLevel: 0.012,    // 每级增加速度
  },
  
  // 吞噬规则
  devour: {
    sizeRatio: 1.01,         // NPC互吃需要比猎物半径大多少倍（越低越容易互吃）
    cmGainFactor: 0.2,        // CM 增长因子（吞噬后获得猎物 CM 的比例）
    radiusToCmFactor: 2,       // 半径转换为 CM 的系数（CM = radius * radiusToCmFactor）
    cmToRadiusFactor: 0.5,     // CM 转换为半径的系数（radius = CM / radiusToCmFactor）
  },

  // 通关条件
  winCm: 8000,              // CM 达到此值视为通关
  
  bosses: {
    hpFactor: 0.5,           // Boss血量 = 玩家CM × hpFactor × 星域系数
    sizeFactor: 1.4,         // Boss半径 = 玩家半径 × sizeFactor
    speed: 1.5,              // Boss基础速度
    cmRewardFactor: 0.8,     // 击败后获得的CM = Boss血量 × cmRewardFactor
    chaseAggression: 0.8,    // 追逐积极性
    damageFlash: 150,        // 受伤闪烁毫秒数
    itemSpawnInterval: 3000, // 道具生成间隔（毫秒）
    bulletSpeed: 6,          // 玩家子弹速度
    bossBulletSpeed: 3.0,    // Boss子弹速度
    bossShootInterval: 1800, // Boss射击间隔（毫秒）
    bulletDamage: 25,        // 每发子弹伤害
    bulletSize: 4,           // 玩家子弹大小
    bossBulletSize: 6,       // Boss子弹大小
    eatToBulletFactor: 0.08, // 吃一个球→多少发子弹（按CM比例）
  },
  
  // 🪐 通关命格故事 — 根据最终星球等级匹配】
  destinyStories: [
    { maxCm: 2000, title: '尘埃初醒', story: '你是宇宙中最渺小的一粒星尘，在无尽黑暗中翻滚。没有人注意过你，但你从未停止旋转。终于有一天，你吞下了第一颗比你还小的微尘——那一刻，你明白了一件事：成长，从来不是等待，而是一口一口吃出来的。星河浩瀚，你的故事才刚刚开始。' },
    { maxCm: 3500, title: '星核觉醒', story: '你已经不是那颗无人问津的尘埃了。路过的天体开始注意到你的引力，有的躲开，有的被你吞噬。引力是什么？是孤独者最沉默的语言。你学会了一个道理：在这个宇宙里，谁的质量大，谁就拥有话语权。星辰低语，而你选择用吞噬来回答。' },
    { maxCm: 5000, title: '星系巡游者', story: '你穿梭于星系之间，如同游子归乡。半人马座的恒星在你身后连成一道光弧，那是只有穿越者才能看见的彩虹。你开始懂得，吞噬不是为了消灭，而是为了记住。每吞下一颗星球，它的记忆便成为了你的一部分。你不再只是一颗球，你是无数星球的合集。' },
    { maxCm: 7000, title: '黑洞边界', story: '仙女座的旋臂在你周围缓缓转动，像一只巨大的眼睛凝视着你。你已经大到连星系都不敢忽视你的存在。曾经追捕你的掠食者，如今见你就逃。但莫名的，你感到一丝寂寞。质量越大，引力越强；引力越强，越难亲近。宇宙中最重的代价，是孤独。' },
    { maxCm: 8000, title: '吞噬终章', story: '涡状星系的中心爆发出最后的光芒，那是你吞噬了第无数颗星球后的余晖。你已经到达了宇宙规则的边界——再往前，也许就是大爆炸前的奇点，也许就是另一个宇宙的起点。所有的尘埃、星核、星系和黑洞都在你体内凝聚成一颗小小的球。忽然你笑了：原来吞噬的尽头，是创造。好故事，从不结束，它只是换了一种形式，重新开始。' },
    { maxCm: Infinity, title: '寰宇传说', story: '没有天体能描述你的体积，因为没有参照物足够与你匹敌。你在虚空之中缓缓旋转，像一个沉睡的巨人。有人说你是一切的开端，有人说你是一切的终结。只有你自己知道——在每一个深夜，当你数着体内那些被你吞噬的星球发出的微光，你依然是那颗最初在黑暗中旋转的小小星尘。不忘初心，方得始终。🌌' },
  ],

  // 通关条件
  winCm: 8000,              // CM 达到此值视为通关
  
  bosses: {
    hpFactor: 0.5,           // Boss血量 = 玩家CM × hpFactor × 星域系数
    sizeFactor: 1.4,         // Boss半径 = 玩家半径 × sizeFactor
    speed: 1.5,              // Boss基础速度
    cmRewardFactor: 0.8,     // 击败后获得的CM = Boss血量 × cmRewardFactor
    chaseAggression: 0.8,    // 追逐积极性
    damageFlash: 150,        // 受伤闪烁毫秒数
    itemSpawnInterval: 3000, // 道具生成间隔（毫秒）
    bulletSpeed: 6,          // 玩家子弹速度
    bossBulletSpeed: 3.0,    // Boss子弹速度
    bossShootInterval: 1800, // Boss射击间隔（毫秒）
    bulletDamage: 25,        // 每发子弹伤害
    bulletSize: 4,           // 玩家子弹大小
    bossBulletSize: 6,       // Boss子弹大小
    eatToBulletFactor: 0.08, // 吃一个球→多少发子弹（按CM比例）
  },
  
  // 🪐 通关命格故事 — 根据最终星球等级匹配】
  destinyStories: [
    { maxCm: 2000, title: '尘埃初醒', story: '你是宇宙中最渺小的一粒星尘，在无尽黑暗中翻滚。没有人注意过你，但你从未停止旋转。终于有一天，你吞下了第一颗比你还小的微尘——那一刻，你明白了一件事：成长，从来不是等待，而是一口一口吃出来的。星河浩瀚，你的故事才刚刚开始。' },
    { maxCm: 3500, title: '星核觉醒', story: '你已经不是那颗无人问津的尘埃了。路过的天体开始注意到你的引力，有的躲开，有的被你吞噬。引力是什么？是孤独者最沉默的语言。你学会了一个道理：在这个宇宙里，谁的质量大，谁就拥有话语权。星辰低语，而你选择用吞噬来回答。' },
    { maxCm: 5000, title: '星系巡游者', story: '你穿梭于星系之间，如同游子归乡。半人马座的恒星在你身后连成一道光弧，那是只有穿越者才能看见的彩虹。你开始懂得，吞噬不是为了消灭，而是为了记住。每吞下一颗星球，它的记忆便成为了你的一部分。你不再只是一颗球，你是无数星球的合集。' },
    { maxCm: 7000, title: '黑洞边界', story: '仙女座的旋臂在你周围缓缓转动，像一只巨大的眼睛凝视着你。你已经大到连星系都不敢忽视你的存在。曾经追捕你的掠食者，如今见你就逃。但莫名的，你感到一丝寂寞。质量越大，引力越强；引力越强，越难亲近。宇宙中最重的代价，是孤独。' },
    { maxCm: 8000, title: '吞噬终章', story: '涡状星系的中心爆发出最后的光芒，那是你吞噬了第无数颗星球后的余晖。你已经到达了宇宙规则的边界——再往前，也许就是大爆炸前的奇点，也许就是另一个宇宙的起点。所有的尘埃、星核、星系和黑洞都在你体内凝聚成一颗小小的球。忽然你笑了：原来吞噬的尽头，是创造。好故事，从不结束，它只是换了一种形式，重新开始。' },
    { maxCm: Infinity, title: '寰宇传说', story: '没有天体能描述你的体积，因为没有参照物足够与你匹敌。你在虚空之中缓缓旋转，像一个沉睡的巨人。有人说你是一切的开端，有人说你是一切的终结。只有你自己知道——在每一个深夜，当你数着体内那些被你吞噬的星球发出的微光，你依然是那颗最初在黑暗中旋转的小小星尘。不忘初心，方得始终。🌌' },
  ],
  
  // 碰撞规则
  collision: {
    detectionMode: 'cover',   // 碰撞检测模式：'touch'（接触即触发）、'cover'（覆盖才触发）
  },
  
  // 视角规则
  view: {
    initialViewWidth: 1,       // 初始视角宽度
    maxViewWidth: 10,          // 最大视角宽度
    viewGrowthRate: 1.05,      // 视角增长速率
  },
  
  // 技能系统
  skills: {
    manaMax: 100,
    manaRegen: 0.12,
    speedBoost: {
      multiplier: 2.5,
      manaPerFrame: 0.7,
      overheatCooldown: 90,
    },
    shield: {
      duration: 3000,
      manaCost: 30,
      knockbackForce: 15,
    },
    attract: {
      range: 400,
      manaPerFrame: 1.2,
      pullSpeed: 1.5,
      overheatCooldown: 120,
    },
  },
  
  // 世界地图
  world: {
    width: 7000,
    height: 5000,
  },

  // 场地配置（依据 planet_evolution_path.md）
  venues: {
    transitionDuration: 3000,
    list: [
      {
        name: '太阳系',
        subtitle: '银河系·新手入门',
        sceneImage: 'src/assets/太阳系.png',
        bgImage: 'src/assets/太阳系.png',
        bossName: '阿尔法星b',
        bossImage: 'src/assets/半人马α星.png',
        minCm: 0,
        entityCmMin: 0,
        robotCount: 120,
        maxRobotCount: 120,
        bgColor: '#000011',
        nebulaHue: 220,
        nebulaIntensity: 0.04,
        starHueCenter: 0,
        starHueSpread: 360,
        starSat: 5,
        starLight: 95,
      },
      {
        name: '半人马座阿尔法星系',
        subtitle: '近邻星系·中级挑战',
        sceneImage: 'src/assets/半人马α星.png',
        bgImage: 'src/assets/半人马α星.png',
        bossName: 'M31-1号星',
        bossImage: 'src/assets/M31-1号星.png',
        minCm: 1100,
        entityCmMin: 0,
        robotCount: 100,
        maxRobotCount: 100,
        bgColor: '#020015',
        nebulaHue: 40,
        nebulaIntensity: 0.06,
        starHueCenter: 35,
        starHueSpread: 50,
        starSat: 25,
        starLight: 88,
      },
      {
        name: '仙女座星系',
        subtitle: 'M31·高阶挑战',
        sceneImage: 'src/assets/仙女座星系.png',
        bgImage: 'src/assets/仙女座星系.png',
        bossName: 'M51-1号星',
        bossImage: 'src/assets/M51-1号星.png',
        minCm: 2975,
        entityCmMin: 0,
        robotCount: 80,
        maxRobotCount: 80,
        bgColor: '#020010',
        nebulaHue: 280,
        nebulaIntensity: 0.08,
        starHueCenter: 290,
        starHueSpread: 60,
        starSat: 35,
        starLight: 82,
      },
      {
        name: '涡状星系',
        subtitle: 'M51·终极挑战',
        sceneImage: 'src/assets/涡状星系.png',
        bgImage: 'src/assets/涡状星系.png',
        minCm: 5300,
        entityCmMin: 0,
        robotCount: 60,
        maxRobotCount: 60,
        bgColor: '#030008',
        nebulaHue: 340,
        nebulaIntensity: 0.10,
        starHueCenter: 350,
        starHueSpread: 50,
        starSat: 45,
        starLight: 78,
      },
    ],
  },

  // 移动规则
  movement: {
    playerSpeed: 4.0,            // 玩家初始速度
    minPlayerSpeed: 3,         // 玩家达到最大体积时的最低速度
    speedCurveExponent: 1,     // 速度衰减曲线指数(<1=前期平缓后期平缓, =1=线性, >1=前期骤降)
    baseMoveDistance: 50,
    baseMoveMultiplier: 0.1,
    moveMultiplier: 2,
    maxEntitySpeed: 1,
    mouseFollowDeadzone: 15,   // 鼠标跟随死区（屏幕像素，鼠标在此范围内不移动）
  },

  // 右键轮盘控制
  wheelControl: {
    radius: 100,              // 轮盘外圈半径
    handleRadius: 16,         // 方向手柄半径
    deadzoneRatio: 0.15,      // 死区比例（相对半径，手柄在此范围内不走）
    ringWidth: 3,             // 外圈线宽
    ringAlpha: 0.35,          // 外圈透明度
    fillAlpha: 0.08,          // 轮盘填充透明度
    handleAlpha: 0.7,         // 手柄透明度
    arrowAlpha: 0.5,          // 方向线透明度
  },
  
  // 其他规则
  other: {
    entityShrinkFactor: 0.7,   // 实体缩小因子
    cmShrinkFactor: 0.49,      // CM 缩小因子
    eatSpeedUpdateInterval: 1000, // 吃球速度更新间隔（毫秒）
  },

  // 音效系统 — 程序化合成（Web Audio API），无需外部文件即可运行
  // 如需替换高音质音频文件（OGG/MP3），将其放入 src/assets/audio/ 目录，
  // 然后在 SoundSystem.js 中按 / PROD_AUDIO_FILE 标记替换 buffer 播放
  sound: {
    enabled: true,              // 音效总开关
    masterVolume: 0.5,          // 主音量 0~1
  }
};

export function getVenueEntityCmMax(venueIndex) {
  const venues = gameRules.venues.list
  const next = venues[venueIndex + 1]
  if (next) return next.minCm - 1
  const lastEvo = gameRules.evolution[gameRules.evolution.length - 1]
  if (lastEvo) return lastEvo.cmRequired
  return 9999
}

export default gameRules;