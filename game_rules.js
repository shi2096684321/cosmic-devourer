// 游戏规则配置文件
// 通过修改此文件来调整游戏参数和规则

const gameRules = {
  // 玩家初始属性
  player: {
    initialRadius: 25,        // 初始半径
    initialSpeed: 0.15,          // 初始移动速度
    maxRadius: 100,            // 最大半径
  },
  
  // 等级规则
  levels: {
    cmPerLevel: 50,           // 每级所需的 CM 值
    radiusPerLevel: 5,         // 每级增加的半径
  },
  
  // 实体生成规则
  entities: {
    initialCount: 50,         // 初始生成数量
    initialPredatorCount: 5,  // 初始掠食者数量
    minSize: 5,               // 最小实体大小
    maxSize: 20,              // 最大实体大小
    minPredatorSize: 25,      // 最小掠食者大小
    maxPredatorSize: 45,      // 最大掠食者大小
    spawnInterval: 1000,      // 基础生成间隔（毫秒）
    minSpawnInterval: 300,    // 最小生成间隔（毫秒）
    spawnCountBase: 3,        // 基础生成数量
  },
  
  // 吞噬规则
  devour: {
    sizeRatio: 1.15,          // 吞噬大小比例（需要比猎物大多少倍）
    cmGainFactor: 0.3,        // CM 增长因子（吞噬后获得猎物 CM 的比例）
    radiusToCmFactor: 2,       // 半径转换为 CM 的系数（CM = radius * radiusToCmFactor）
    cmToRadiusFactor: 0.5,     // CM 转换为半径的系数（radius = CM / radiusToCmFactor）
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