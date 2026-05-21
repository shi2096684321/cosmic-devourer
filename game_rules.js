// 游戏规则配置文件
// 通过修改此文件来调整游戏参数和规则

const gameRules = {
  // 玩家初始属性
  player: {
    initialRadius: 7,        // 初始半径
    initialSpeed: 0.25,          // 初始移动速度
    maxRadius: 100,            // 最大半径
    invincibilityDuration: 5000, // 初始无敌时间（毫秒）
    evolutionDuration: 5000,      // 进化动画持续时间（毫秒）
  },

  // 动态视觉效果
  visualEffects: {
    // 呼吸脉动
    breathing: {
      enabled: true,
      amplitude: 0.015,     // 半径缩放幅度
      speedMin: 3.0,        // 最小时脉动频率 (Hz) — 小体积快节奏
      speedMax: 1.2,        // 最大时脉动频率 (Hz) — 大体积慢沉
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
    // 普通球配置
    entity: {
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
    // 掠食者配置
    predator: {
      useImage: true,              // 是否使用图片
      imagePath: 'src/assets/me.png', // 图片路径
      imageWidth: 50,               // 图片宽度
      imageHeight: 50,              // 图片高度
      // 如果不使用图片，则使用以下颜色配置
      hueMin: 180,                  // 色相最小值（蓝绿色调）
      hueMax: 240,                  // 色相最大值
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
    initialCmPerLevel: 50,        // 初始每级所需的 CM 值（1-5 级）
    cmPerLevelGrowth: 25,         // 每级增加的 CM 需求
    radiusPerLevel: 5,            // 每级增加的半径
  },
  
  // 进化等级划分（依据 planet_evolution_path.md）
  // 每个等级可配置 imagePath（图片路径）、imageWidth/imageHeight（图片原始尺寸）
  // 默认均使用 me.png，替换图片后修改对应字段即可
  evolution: [
    // === 太阳系（基础场地）===
    { name: '星尘', cmRequired: 0, imagePath: 'src/assets/me.png', imageWidth: 40, imageHeight: 40 },
    { name: '水星', cmRequired: 50, imagePath: 'src/assets/水星.jpeg', imageWidth: 40, imageHeight: 40 },
    { name: '火星', cmRequired: 125, imagePath: 'src/assets/火星.jpg', imageWidth: 40, imageHeight: 40 },
    { name: '金星', cmRequired: 225, imagePath: 'src/assets/金星.jpeg', imageWidth: 40, imageHeight: 40 },
    { name: '地球', cmRequired: 350, imagePath: 'src/assets/地球.jpeg', imageWidth: 40, imageHeight: 40 },
    { name: '海王星', cmRequired: 500, imagePath: 'src/assets/海王星.jpeg', imageWidth: 40, imageHeight: 40 },
    { name: '天王星', cmRequired: 675, imagePath: 'src/assets/天王星.jpeg', imageWidth: 40, imageHeight: 40 },
    { name: '土星', cmRequired: 875, imagePath: 'src/assets/土星.jpeg', imageWidth: 40, imageHeight: 40 },
    { name: '木星', cmRequired: 1100, imagePath: 'src/assets/木星.jpeg', imageWidth: 40, imageHeight: 40 },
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
      imagePath: 'src/assets/蓝离散星.png',
      imageWidth: 40, imageHeight: 40,
      condition: { type: 'noDeathReachVenue', value: 3 },
      lockedRiddle: '未被死亡触碰，便已抵达遥远的星河…'
    },
    {
      name: '超新星遗迹',
      desc: '恒星爆炸后残留的壮丽遗迹',
      imagePath: 'src/assets/超新星遗迹.png',
      imageWidth: 40, imageHeight: 40,
      condition: { type: 'venueReach', value: 4 },
      lockedRiddle: '走到星图的尽头，看万物终结之地…'
    },
  ],
  
  // 实体生成规则
  entities: {
    initialCount: 120,        // 初始生成数量
    initialPredatorCount: 3,  // 初始掠食者数量
    minSize: 3,               // 最小实体大小
    maxSize: 20,              // 最大实体大小
    minPredatorSize: 25,      // 最小掠食者大小
    maxPredatorSize: 45,      // 最大掠食者大小
    minSpeed: 0.15,            // 最小速度（慢速球，易捕捉）
    maxSpeed: 0.5,            // 最大速度（快速球，有挑战性）
    minSpawnDistance: 200,    // 生成时与玩家的最小距离
    spawnInterval: 1000,      // 基础生成间隔（毫秒）
    minSpawnInterval: 500,    // 最小生成间隔（毫秒）
    spawnCountBase: 3,        // 基础生成数量
    maxEntityCount: 200,       // 最大同时存在的实体数量
    edibleRatio: 0.85,        // 生成可吃球的比例（0-1，剩余为中等/大球）
  },
  
  // AI 行为规则
  ai: {
    detectionRange: 400,       // AI 检测范围（像素）
    smallSizeThreshold: 5,     // 小球阈值（半径 <= 此值视为小球，会逃跑）
    chaseProbability: 0.1,    // 每帧追逐/逃跑概率（越高反应越快）
  },
  
  // 难度递进（基于玩家等级线性叠加）
  difficulty: {
    spawnIntervalBase: 1000,       // 基础生成间隔(ms)，等级越高间隔越短
    spawnIntervalMin: 250,         // 生成间隔下限
    spawnIntervalDecay: 0.055,     // 每级缩短比例
    detectionBase: 400,            // AI 基础检测范围
    detectionPerLevel: 16,         // 每级增加检测范围
    chaseBase: 0.10,               // 基础追逐概率
    chasePerLevel: 0.008,          // 每级增加概率
    predatorSpeedBase: 0.35,       // 掠食者基础速度
    predatorSpeedPerLevel: 0.020,  // 每级增加速度
    entitySpeedBase: 0.15,         // 实体基础速度
    entitySpeedPerLevel: 0.008,    // 每级增加速度
  },
  
  // 吞噬规则
  devour: {
    sizeRatio: 1.3,          // 吞噬大小比例（需要比猎物的半径大多少倍）
    cmGainFactor: 0.3,        // CM 增长因子（吞噬后获得猎物 CM 的比例）
    radiusToCmFactor: 2,       // 半径转换为 CM 的系数（CM = radius * radiusToCmFactor）
    cmToRadiusFactor: 0.5,     // CM 转换为半径的系数（radius = CM / radiusToCmFactor）
  },
  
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
    width: 8000,
    height: 8000,
  },

  // 场地配置（依据 planet_evolution_path.md）
  venues: {
    transitionDuration: 3000,
    list: [
      {
        name: '太阳系',
        subtitle: '银河系·新手入门',
        minCm: 0,
        entityCmMin: 0,
        entityCmMax: 25,
        entityCount: 120,
        predatorCount: 3,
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
        minCm: 1100,
        entityCmMin: 0,
        entityCmMax: 45,
        entityCount: 100,
        predatorCount: 4,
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
        minCm: 2975,
        entityCmMin: 0,
        entityCmMax: 65,
        entityCount: 80,
        predatorCount: 5,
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
        minCm: 5300,
        entityCmMin: 0,
        entityCmMax: 90,
        entityCount: 60,
        predatorCount: 6,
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
    playerSpeed: 4,            // 玩家初始速度
    minPlayerSpeed: 1,         // 玩家达到最大体积时的最低速度
    speedCurveExponent: 1.5,   // 速度衰减曲线指数(>1=前期不掉速后期骤降, <1=前期骤降后期平缓, =1=线性)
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

export default gameRules;