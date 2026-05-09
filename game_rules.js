// 游戏规则配置文件
// 通过修改此文件来调整游戏参数和规则

const gameRules = {
  // 玩家初始属性
  player: {
    initialRadius: 7,        // 初始半径
    initialSpeed: 0.25,          // 初始移动速度
    maxRadius: 100,            // 最大半径
    invincibilityDuration: 5000, // 初始无敌时间（毫秒）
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
  
  // 实体生成规则
  entities: {
    initialCount: 50,         // 初始生成数量
    initialPredatorCount: 5,  // 初始掠食者数量
    minSize: 5,               // 最小实体大小
    maxSize: 20,              // 最大实体大小
    minPredatorSize: 25,      // 最小掠食者大小
    maxPredatorSize: 45,      // 最大掠食者大小
    minSpeed: 0.1,            // 最小速度（慢速球，易捕捉）
    maxSpeed: 0.5,            // 最大速度（快速球，有挑战性）
    minSpawnDistance: 200,    // 生成时与玩家的最小距离
    spawnInterval: 1000,      // 基础生成间隔（毫秒）
    minSpawnInterval: 300,    // 最小生成间隔（毫秒）
    spawnCountBase: 3,        // 基础生成数量
  },
  
  // AI 行为规则
  ai: {
    detectionRange: 250,       // AI 检测范围（像素）
    smallSizeThreshold: 10,    // 小球阈值（半径 <= 此值视为小球，会逃跑）
    chaseProbability: 0.06,    // 每帧追逐/逃跑概率（越高反应越快）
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
    dash: {
      cooldown: 60,            // 冷却时间（帧）
      force: 0.05,             // 冲刺力
    },
    shield: {
      duration: 3000,          // 持续时间（毫秒）
    },
    attract: {
      cooldown: 120,           // 冷却时间（帧）
      range: 200,              // 吸引范围
      force: 0.002,            // 吸引力
    },
  },
  
  // 移动规则
  movement: {
    baseMoveDistance: 50,      // 基础移动距离
    baseMoveMultiplier: 0.1,   // 基础移动乘数
    moveMultiplier: 2,         // 移动乘数（用于计算实体移动速度）
    maxEntitySpeed: 1,         // 实体最大速度
  },
  
  // 其他规则
  other: {
    entityShrinkFactor: 0.7,   // 实体缩小因子
    cmShrinkFactor: 0.49,      // CM 缩小因子
    eatSpeedUpdateInterval: 1000, // 吃球速度更新间隔（毫秒）
  }
};

export default gameRules;