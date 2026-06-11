const CONFIG = {
  Screen: {
    width: 360,
    height: 720,
    lanes: [74, 180, 286],
    hudHeight: 86,
    playTop: 86,
    playBottom: 620,
    bottomTop: 620,
    safePadding: 20,
    buttonGap: 10,
    laneWidth: 76
  },

  Perspective: {
    vanishingX: 180,
    horizonY: 118,
    playerGroundY: 568,
    nearRoadHalfWidth: 172,
    farRoadHalfWidth: 34,
    nearLaneGap: 106,
    farLaneGap: 24,
    depthPower: 1.32,
    minScale: 0.36,
    maxScale: 1.18,
    spawnDepth: 0,
    hiddenDepth: -0.22,
    playerDepth: 1,
    playerLayerDepth: 0.96,
    passDepth: 1.03,
    despawnDepth: 1.16,
    hitDepth: {
      normal: { min: 0.88, max: 1.02 },
      jumpable: { min: 0.86, max: 1.02 },
      crouchable: { min: 0.86, max: 1.02 },
      interactive: { min: 0.78, max: 0.94 },
      pickup: { min: 0.82, max: 1.04 }
    }
  },

  Road: {
    bottomY: 720,
    rhythmSpacingDepth: 0.12,
    rhythmPhaseScale: 1,
    laneLineSteps: 18,
    horizonGlowHeight: 72,
    sceneTransitionTime: 0.6,
    sceneTipTime: 1,
    sceneSafeTime: 1.2,
    cameraSpeedShake: 1.8,
    speedLineMinAlpha: 0.18,
    speedLineMaxAlpha: 0.5,
    materials: {
      office: { road: '#263349', edge: '#7ed6ff', lane: '#ffffff', rhythm: '#fff4cf' },
      street: { road: '#273343', edge: '#ffd36b', lane: '#ffffff', rhythm: '#ffe48a' },
      subway: { road: '#202d35', edge: '#f2c94c', lane: '#d9f7ff', rhythm: '#f2c94c' },
      campus: { road: '#253b34', edge: '#70d66b', lane: '#ffffff', rhythm: '#b9ffd5' }
    }
  },

  Shadow: {
    playerWidth: 52,
    playerHeight: 14,
    entityWidthRate: 0.7,
    entityHeightRate: 0.18,
    jumpMinScale: 0.55,
    alpha: 0.32,
    itemAlpha: 0.24
  },

  Assets: {
    images: {
      keyArt: 'assets/images/commute_escape_key_art.png',
      routeBackground: 'assets/images/route_background.png',
      speedLines: 'assets/images/speed_lines_25d_transparent.png',
      scenes: {
        office: 'assets/images/bg_25d_office.png',
        street: 'assets/images/bg_25d_street.png',
        subway: 'assets/images/bg_25d_subway.png',
        campus: 'assets/images/bg_25d_campus.png'
      },
      playerFrames: [
        'assets/images/intern_25d_run_smooth_transparent_cut_1.png',
        'assets/images/intern_25d_run_smooth_transparent_cut_2.png',
        'assets/images/intern_25d_run_smooth_transparent_cut_3.png',
        'assets/images/intern_25d_run_smooth_transparent_cut_4.png',
        'assets/images/intern_25d_run_smooth_transparent_cut_5.png',
        'assets/images/intern_25d_run_smooth_transparent_cut_6.png',
        'assets/images/intern_25d_run_smooth_transparent_cut_7.png',
        'assets/images/intern_25d_run_smooth_transparent_cut_8.png',
        'assets/images/intern_25d_run_smooth_transparent_cut_9.png'
      ],
      playerActions: {
        run: [
          'assets/images/intern_25d_run_smooth_transparent_cut_1.png',
          'assets/images/intern_25d_run_smooth_transparent_cut_2.png',
          'assets/images/intern_25d_run_smooth_transparent_cut_3.png',
          'assets/images/intern_25d_run_smooth_transparent_cut_4.png',
          'assets/images/intern_25d_run_smooth_transparent_cut_5.png',
          'assets/images/intern_25d_run_smooth_transparent_cut_6.png',
          'assets/images/intern_25d_run_smooth_transparent_cut_7.png',
          'assets/images/intern_25d_run_smooth_transparent_cut_8.png',
          'assets/images/intern_25d_run_smooth_transparent_cut_9.png'
        ],
        jump: [
          'assets/images/intern_25d_jump_smooth_transparent_cut_1.png',
          'assets/images/intern_25d_jump_smooth_transparent_cut_2.png',
          'assets/images/intern_25d_jump_smooth_transparent_cut_3.png',
          'assets/images/intern_25d_jump_smooth_transparent_cut_4.png',
          'assets/images/intern_25d_jump_smooth_transparent_cut_5.png',
          'assets/images/intern_25d_jump_smooth_transparent_cut_6.png',
          'assets/images/intern_25d_jump_smooth_transparent_cut_7.png',
          'assets/images/intern_25d_jump_smooth_transparent_cut_8.png',
          'assets/images/intern_25d_jump_smooth_transparent_cut_9.png'
        ],
        crouch: [
          'assets/images/intern_25d_crouch_smooth_transparent_cut_1.png',
          'assets/images/intern_25d_crouch_smooth_transparent_cut_2.png',
          'assets/images/intern_25d_crouch_smooth_transparent_cut_3.png',
          'assets/images/intern_25d_crouch_smooth_transparent_cut_4.png',
          'assets/images/intern_25d_crouch_smooth_transparent_cut_5.png',
          'assets/images/intern_25d_crouch_smooth_transparent_cut_6.png',
          'assets/images/intern_25d_crouch_smooth_transparent_cut_7.png',
          'assets/images/intern_25d_crouch_smooth_transparent_cut_8.png',
          'assets/images/intern_25d_crouch_smooth_transparent_cut_9.png'
        ],
        laneShift: [
          'assets/images/intern_25d_lane_shift_smooth_transparent_cut_1.png',
          'assets/images/intern_25d_lane_shift_smooth_transparent_cut_2.png',
          'assets/images/intern_25d_lane_shift_smooth_transparent_cut_3.png',
          'assets/images/intern_25d_lane_shift_smooth_transparent_cut_4.png',
          'assets/images/intern_25d_lane_shift_smooth_transparent_cut_5.png',
          'assets/images/intern_25d_lane_shift_smooth_transparent_cut_6.png',
          'assets/images/intern_25d_lane_shift_smooth_transparent_cut_7.png',
          'assets/images/intern_25d_lane_shift_smooth_transparent_cut_8.png',
          'assets/images/intern_25d_lane_shift_smooth_transparent_cut_9.png'
        ]
      },
      obstacles: {
        bossSight: 'assets/images/obstacles_25d_transparent_cut_1.png',
        meeting: 'assets/images/obstacles_25d_transparent_cut_2.png',
        printer: 'assets/images/obstacles_25d_transparent_cut_3.png',
        coworker: 'assets/images/obstacles_25d_transparent_cut_4.png',
        gate: 'assets/images/obstacles_25d_transparent_cut_5.png',
        delay: 'assets/images/obstacles_25d_transparent_cut_6.png',
        counselor: 'assets/images/obstacles_25d_transparent_cut_7.png',
        curfew: 'assets/images/obstacles_25d_transparent_cut_8.png',
        hrCheck: 'assets/images/obstacles_25d_transparent_cut_9.png',
        fileBox: '',
        chair: '',
        sign: ''
      },
      items: {
        coffee: 'assets/images/items_25d_transparent_cut_1.png',
        badge: 'assets/images/items_25d_transparent_cut_2.png',
        campusCard: 'assets/images/items_25d_transparent_cut_3.png',
        bike: 'assets/images/items_25d_transparent_cut_4.png',
        laptopBag: 'assets/images/items_25d_transparent_cut_5.png',
        shield: 'assets/images/items_25d_transparent_cut_6.png',
        star: 'assets/images/items_25d_transparent_cut_7.png',
        folder: 'assets/images/items_25d_transparent_cut_8.png',
        clock: 'assets/images/items_25d_transparent_cut_9.png'
      }
    },
    audio: {
      bgm: 'assets/audio/bgm_commute_loop.mp3',
      click: 'assets/audio/ui_click.mp3',
      pickup: 'assets/audio/pickup_powerup.mp3',
      hit: 'assets/audio/hit_obstacle.mp3',
      victory: 'assets/audio/victory_jingle.mp3',
      fail: 'assets/audio/fail_jingle.mp3'
    }
  },

  Player: {
    y: 560,
    width: 42,
    height: 56,
    crouchHeight: 34,
    drawWidth: 68,
    drawHeight: 72,
    crouchVisualScale: 0.64,
    maxLeanDeg: 12,
    runBobPixels: 3.5,
    runShoulderTiltDeg: 2.8,
    jumpStretch: 0.08,
    jumpSquash: 0.07,
    crouchEnterTime: 0.16,
    crouchExitTime: 0.22,
    laneCameraOffset: 5,
    laneShiftFps: 18,
    laneAfterImageCount: 2,
    laneAfterImageAlpha: 0.22,
    motionTrailAlpha: 0.18,
    landingSquashTime: 0.12,
    materialWobblePixels: 7,
    materialWobbleTime: 0.36,
    landingParticleType: 'landing',
    startLane: 1,
    laneMoveTime: 0.16,
    jumpDuration: 0.68,
    jumpHeight: 114,
    jumpAvoidMinOffset: 28,
    actionGraceTime: 0.16,
    crouchDuration: 0.72,
    maxCrouchHold: 1.25,
    invincibleTime: 0.85,
    knockbackPixels: 12,
    animationFps: 15,
    startEnergy: 100,
    maxEnergy: 120,
    startMaterial: 100,
    maxMaterial: 100,
    baseScore: 0
  },

  Input: {
    swipeThreshold: 22,
    tapMaxMove: 12,
    bottomButtonY: 636,
    bottomButtonHeight: 58,
    bottomButtonRadius: 16,
    pauseX: 306,
    pauseY: 18,
    pauseSize: 44,
    leftZoneX: 0,
    leftZoneWidth: 120,
    rightZoneX: 240,
    rightZoneWidth: 120,
    holdCrouchStep: 0.08,
    resumeCountSeconds: 0.8
  },

  Action: {
    interactWindow: 0.8,
    printerWindow: 2,
    printerClicks: 4,
    repeatedClickInterval: 0.65,
    gateWindow: 0.8,
    gatePause: 1.5,
    meetingPause: 3,
    coworkerSlowTime: 6,
    coworkerSlowRate: 0.82,
    bossSlowTime: 2,
    bossSlowRate: 0.55,
    subwayDelayTime: 5,
    subwayDelayRate: 0.8,
    coffeeTime: 4,
    coffeeSpeedRate: 1.25,
    bikeTime: 5,
    bikeSpeedRate: 1.4,
    shieldTime: 4,
    comboBoostTime: 2,
    comboBoostRate: 1.12,
    finalSprintProgress: 0.8,
    finalSprintMaxSpeed: 450,
    pressureInterval: 16,
    pressureDuration: 6,
    pressureLowSpeed: 230,
    pressureLowSpeedTime: 2.8,
    levelSixSupplyInterval: 24,
    levelSixSupplyDuration: 4
  },

  Entity: {
    spawnY: 104,
    despawnY: 760,
    obstacleSize: 58,
    bossWidth: 78,
    bossHeight: 100,
    meetingWidth: 66,
    meetingHeight: 54,
    printerSize: 64,
    gateWidth: 88,
    gateHeight: 70,
    itemSize: 42,
    itemMagnetRange: 8,
    warningTime: 0.8,
    obstaclePassedY: 620,
    minimumSpawnGap: 118,
    riskItemOffset: 92,
    laneBlockWidth: 52,
    collisionPadding: 8,
    backgroundScrollRate: 0.38,
    depthTravelPixels: 560,
    maxWorldEntities: 12,
    depthSpawnLead: 0.18,
    patternChanceBase: 0.24,
    patternChancePressure: 0.58,
    patternCooldown: 2.6
  },

  Feedback: {
    hitShakeFrames: 4,
    hitShakePixels: 4,
    heavyShakeFrames: 5,
    heavyShakePixels: 6,
    flashDuration: 0.08,
    bossFlashDuration: 0.12,
    printerFlashDuration: 0.1,
    floatingTextDuration: 0.8,
    floatingRise: 42,
    timeFloatingDuration: 0.9,
    timeFloatingRise: 46,
    comboFloatingDuration: 1,
    comboFloatingRise: 50,
    tutorialMinDuration: 1,
    popupLife: 2.4,
    routeTipDuration: 2.2,
    screenFlashAlpha: 0.45,
    particles: {
      pickup: { count: 12, duration: 0.45, range: 24, colors: ['#f2c94c', '#8fdcff'] },
      coffee: { count: 18, duration: 0.6, range: 36, colors: ['#8b4b2e', '#fff4dc', '#ff9f43'] },
      shield: { count: 20, duration: 0.7, range: 44, colors: ['#63e6d1', '#9dffb1'] },
      combo: { count: 16, duration: 0.55, range: 38, colors: ['#f2c94c', '#ffffff'] },
      clear: { count: 36, duration: 1, range: 80, colors: ['#f2c94c', '#9fd9ff', '#ffffff'] },
      paper: { count: 10, duration: 0.5, range: 32, colors: ['#fff6df', '#e25555'] },
      landing: { count: 8, duration: 0.25, range: 18, colors: ['#ffffff', '#cfd8dc'] },
      bike: { count: 24, duration: 0.7, range: 48, colors: ['#6ecbff', '#ffffff', '#70d66b'] }
    }
  },

  Scoring: {
    clearScore: 1000,
    timeScorePerSecond: 25,
    materialScoreRate: 8,
    itemScore: 80,
    comboScore: 35,
    hitPenalty: 120,
    comboThreeBonus: 100,
    perfectJumpBonus: 100,
    printerRepairBonus: 150,
    starBonus: 300,
    distanceScoreRate: 0.06
  },

  Penalty: {
    normalEnergy: 10,
    bossEnergy: 12,
    meetingEnergy: 8,
    coworkerEnergy: 6,
    hrEnergy: 10,
    printerTime: 5,
    printerMaterial: 8,
    gateTime: 3,
    counselorMaterial: 12,
    counselorTime: 4,
    collisionMaterial: 4,
    obstaclePause: 0.2,
    hrPause: 1
  },

  Items: {
    coffee: { label: '咖啡', text: '咖啡加速！', minLevel: 1, energy: 8, score: 80, rarity: 26 },
    badge: { label: '工牌', text: '工牌护体！', minLevel: 2, uses: 1, score: 80, rarity: 14 },
    campusCard: { label: '校园卡', text: '校园卡就位！', minLevel: 4, uses: 1, score: 80, rarity: 11 },
    bike: { label: '共享单车', text: '单车冲刺！', minLevel: 5, score: 120, rarity: 9, risk: true },
    laptopBag: { label: '电脑包', text: '电脑包防身！', minLevel: 3, uses: 1, score: 80, rarity: 13 },
    shield: { label: '摸鱼护盾', text: '摸鱼护盾！', minLevel: 2, score: 100, rarity: 6, risk: true },
    star: { label: '高分星星', text: '+300 分！', minLevel: 1, score: 300, rarity: 10, risk: true },
    folder: { label: '材料夹', text: '材料 +12', minLevel: 4, material: 12, score: 80, rarity: 14 },
    clock: { label: '倒计时闹钟', text: '时间 +5s', minLevel: 5, time: 5, score: 80, rarity: 5 }
  },

  Obstacles: {
    fileBox: { label: '文件箱', minLevel: 1, action: 'jump', width: 56, height: 46, energy: 8, score: 0, canJump: true },
    chair: { label: '低矮椅子', minLevel: 1, action: 'jump', width: 58, height: 36, energy: 8, score: 0, canJump: true },
    sign: { label: '横向提示牌', minLevel: 1, action: 'crouch', width: 64, height: 42, energy: 8, score: 0, canCrouch: true },
    bossSight: { label: '老板视线', minLevel: 2, action: 'avoidOrCrouch', width: 78, height: 100, lanesWideChance: 0.34, warning: true },
    meeting: { label: '会议邀请', minLevel: 2, action: 'jumpOrAvoid', width: 66, height: 54 },
    hrCheck: { label: 'HR 检查', minLevel: 2, action: 'badgeOrHit', width: 62, height: 58, eventChance: 0.3 },
    printer: { label: '打印机卡纸', minLevel: 3, action: 'interact', width: 64, height: 64 },
    coworker: { label: '同事求助', minLevel: 3, action: 'avoid', width: 60, height: 62 },
    counselor: { label: '辅导员催交', minLevel: 4, action: 'pressure', width: 64, height: 64 },
    gate: { label: '地铁闸机', minLevel: 5, action: 'timedInteract', width: 88, height: 70 },
    delay: { label: '地铁晚点', minLevel: 5, action: 'globalSlow', width: 120, height: 64, eventChance: 0.24 },
    curfew: { label: '宿舍门禁', minLevel: 5, action: 'finish', width: 116, height: 84 }
  },

  Levels: [
    {
      id: 1,
      title: '第一天入职就迷路',
      theme: '办公区逃离',
      timeLimit: 50,
      baseSpeed: 220,
      targetDistance: 10300,
      obstacleInterval: 1.8,
      itemInterval: 4.0,
      obstacles: ['fileBox', 'chair', 'sign'],
      items: ['coffee', 'star'],
      tip: '先从工位溜出去：左右换道、跳过文件箱。',
      winText: '成功逃出工位！下一站：电梯口。',
      failText: '工位像迷宫一样把你困住了。',
      tutorial: true,
      forcedCoffeeAt: 2.8,
      earlySafeTime: 7,
      printerFailLimit: 99,
      gateFailLimit: 99
    },
    {
      id: 2,
      title: '老板说五分钟开个会',
      theme: '办公区 + 电梯',
      timeLimit: 62,
      baseSpeed: 240,
      targetDistance: 14500,
      obstacleInterval: 1.55,
      itemInterval: 4.3,
      obstacles: ['fileBox', 'chair', 'sign', 'bossSight', 'meeting', 'hrCheck'],
      items: ['coffee', 'badge', 'shield', 'star'],
      tip: '别被老板看见，会议邀请能跳就跳。',
      winText: '你假装没看见会议邀请，电梯门刚好开了！',
      failText: '五分钟的小会变成了半小时。',
      printerFailLimit: 99,
      gateFailLimit: 99
    },
    {
      id: 3,
      title: '下班前突然改 PPT',
      theme: '办公区 + 公司楼下',
      timeLimit: 72,
      baseSpeed: 255,
      targetDistance: 18000,
      obstacleInterval: 1.38,
      itemInterval: 4.5,
      obstacles: ['fileBox', 'chair', 'sign', 'bossSight', 'meeting', 'printer', 'coworker', 'hrCheck'],
      items: ['coffee', 'badge', 'laptopBag', 'shield', 'star'],
      tip: '打印机卡纸要狂点修好，同事求助尽量绕开。',
      winText: 'PPT 没改完，但你学会了保存逃生路线。',
      failText: 'PPT 和打印机一起把你留住了。',
      printerFailLimit: 3,
      gateFailLimit: 99
    },
    {
      id: 4,
      title: '实习周报今晚截止',
      theme: '地铁/公交 + 校门',
      timeLimit: 82,
      baseSpeed: 270,
      targetDistance: 21800,
      obstacleInterval: 1.24,
      itemInterval: 4.8,
      obstacles: ['fileBox', 'chair', 'sign', 'bossSight', 'printer', 'coworker', 'counselor', 'hrCheck'],
      items: ['coffee', 'badge', 'campusCard', 'laptopBag', 'shield', 'star', 'folder'],
      tip: '材料完整度很重要，材料夹和电脑包能救命。',
      winText: '周报赶上了，虽然标题还叫最终版2。',
      failText: '周报被风吹成了最终版404。',
      materialCritical: true,
      pressure: true,
      printerFailLimit: 3,
      gateFailLimit: 99
    },
    {
      id: 5,
      title: '宿舍门禁最后三分钟',
      theme: '校门口 + 宿舍',
      timeLimit: 88,
      baseSpeed: 285,
      targetDistance: 25000,
      obstacleInterval: 1.14,
      itemInterval: 4.8,
      obstacles: ['fileBox', 'chair', 'sign', 'meeting', 'printer', 'coworker', 'gate', 'delay', 'counselor'],
      items: ['coffee', 'campusCard', 'bike', 'laptopBag', 'shield', 'star', 'folder', 'clock'],
      tip: '门禁进入最后两分钟，闸机亮绿时立刻点击！',
      winText: '门禁阿姨看了你一眼，还是让你进去了。',
      failText: '门禁咔哒一声，今天住大厅。',
      materialCritical: true,
      pressure: true,
      curfew: true,
      printerFailLimit: 3,
      gateFailLimit: 4
    },
    {
      id: 6,
      title: '答辩前的疯狂实习',
      theme: '综合路线',
      timeLimit: 95,
      baseSpeed: 305,
      targetDistance: 29100,
      obstacleInterval: 1.02,
      itemInterval: 4.6,
      obstacles: ['fileBox', 'chair', 'sign', 'bossSight', 'meeting', 'printer', 'coworker', 'gate', 'delay', 'counselor', 'hrCheck'],
      items: ['coffee', 'badge', 'campusCard', 'bike', 'laptopBag', 'shield', 'star', 'folder', 'clock'],
      tip: '综合路线开始，安全补给段会周期性出现。',
      winText: '你不仅下班了，还活着赶上了答辩。',
      failText: '答辩 PPT 打开了，你还在路上。',
      materialCritical: true,
      pressure: true,
      curfew: true,
      supplySegments: true,
      printerFailLimit: 3,
      gateFailLimit: 4
    }
  ],

  SceneSegments: {
    1: [
      { start: 0, end: 0.3, scene: 'office', tip: '穿过办公区，练习换道与跳跃。', pace: 'teach', speedModifier: 1 },
      { start: 0.3, end: 0.7, scene: 'office', tip: '文件箱和椅子变多了，跟着奖励线走。', pace: 'regular', speedModifier: 1.02 },
      { start: 0.7, end: 1, scene: 'street', tip: '冲到公司楼下，准备小加速！', pace: 'sprint', speedModifier: 1.06 }
    ],
    2: [
      { start: 0, end: 0.25, scene: 'office', tip: '老板视线来了，换道或下蹲。', pace: 'teach', speedModifier: 1 },
      { start: 0.25, end: 0.65, scene: 'office', tip: '会议弹窗会贴着车道追上来。', pace: 'pressure', speedModifier: 1.04 },
      { start: 0.65, end: 1, scene: 'street', tip: '冲向电梯口，别被 HR 扫到。', pace: 'reward', speedModifier: 1.07 }
    ],
    3: [
      { start: 0, end: 0.3, scene: 'office', tip: '打印机卡纸时狂点修复。', pace: 'teach', speedModifier: 1 },
      { start: 0.3, end: 0.65, scene: 'office', tip: '同事求助和打印机开始夹击。', pace: 'pressure', speedModifier: 1.05 },
      { start: 0.65, end: 1, scene: 'street', tip: '带着材料冲下楼，奖励线在安全车道。', pace: 'sprint', speedModifier: 1.08 }
    ],
    4: [
      { start: 0, end: 0.25, scene: 'street', tip: '周报材料很关键，别被撞散。', pace: 'regular', speedModifier: 1 },
      { start: 0.25, end: 0.7, scene: 'subway', tip: '进入地铁通道，晚点会拖慢节奏。', pace: 'pressure', speedModifier: 1.05 },
      { start: 0.7, end: 1, scene: 'campus', tip: '校门到了，材料夹能补回完整度。', pace: 'reward', speedModifier: 1.07 }
    ],
    5: [
      { start: 0, end: 0.35, scene: 'subway', tip: '闸机亮绿时立刻点击通过。', pace: 'teach', speedModifier: 1 },
      { start: 0.35, end: 0.7, scene: 'street', tip: '共享单车能抵消晚点，抓住加速线。', pace: 'pressure', speedModifier: 1.08 },
      { start: 0.7, end: 1, scene: 'campus', tip: '宿舍门禁在前方，最后冲刺！', pace: 'sprint', speedModifier: 1.12 }
    ],
    6: [
      { start: 0, end: 0.2, scene: 'office', tip: '综合逃亡开始，先摆脱办公室。', pace: 'regular', speedModifier: 1 },
      { start: 0.2, end: 0.4, scene: 'street', tip: '冲到街道，任务包和奖励线交错。', pace: 'pressure', speedModifier: 1.05 },
      { start: 0.4, end: 0.65, scene: 'subway', tip: '地铁高压段，闸机和晚点连续出现。', pace: 'pressure', speedModifier: 1.08 },
      { start: 0.65, end: 0.85, scene: 'campus', tip: '回到校园，守住实习材料。', pace: 'reward', speedModifier: 1.1 },
      { start: 0.85, end: 1, scene: 'campus', tip: '宿舍门禁最终冲刺！', pace: 'sprint', speedModifier: 1.14 }
    ]
  },

  Patterns: [
    { id: 'single_teach', minLevel: 1, paces: ['teach'], weight: 8, cooldown: 1.8, entities: [{ type: 'randomBasic', lane: 'random', depthOffset: 0 }] },
    { id: 'jump_then_reward', minLevel: 1, paces: ['teach', 'regular', 'reward', 'sprint'], weight: 8, cooldown: 2.2, entities: [{ type: 'jumpableBasic', lane: 'random', depthOffset: 0 }], rewards: [{ type: 'starOrCoffee', lane: 'same', depthOffset: -0.18 }] },
    { id: 'two_lane_block', minLevel: 2, paces: ['regular', 'pressure', 'sprint'], weight: 7, cooldown: 2.6, entities: [{ type: 'fileBox', lane: 'blockA', depthOffset: 0 }, { type: 'sign', lane: 'blockB', depthOffset: -0.04 }] },
    { id: 'boss_sweep_lane', minLevel: 2, paces: ['pressure', 'sprint'], weight: 6, cooldown: 2.6, entities: [{ type: 'bossSight', lane: 'random', laneSpan: 'oneOrTwo', depthOffset: 0 }] },
    { id: 'popup_over_box', minLevel: 2, paces: ['pressure'], weight: 5, cooldown: 2.8, entities: [{ type: 'fileBox', lane: 'random', depthOffset: 0 }, { type: 'meeting', lane: 'other', depthOffset: -0.16 }] },
    { id: 'printer_click_gate', minLevel: 3, paces: ['teach', 'regular', 'pressure'], weight: 5, cooldown: 3.2, entities: [{ type: 'printer', lane: 'random', depthOffset: 0 }], rewards: [{ type: 'laptopBagOrStar', lane: 'other', depthOffset: -0.1 }] },
    { id: 'delay_then_bike', minLevel: 5, paces: ['pressure'], weight: 4, cooldown: 3.4, entities: [{ type: 'delay', lane: 'center', depthOffset: 0 }], rewards: [{ type: 'bike', lane: 'safe', depthOffset: -0.22 }] },
    { id: 'subway_gate_chain', minLevel: 5, paces: ['teach', 'pressure', 'sprint'], weight: 4, cooldown: 4.2, entities: [{ type: 'gate', lane: 'all', depthOffset: 0 }, { type: 'gate', lane: 'all', depthOffset: -0.34 }] },
    { id: 'final_sprint_mix', minLevel: 6, paces: ['sprint'], weight: 5, cooldown: 4, entities: [{ type: 'bossSight', lane: 'oneOrTwo', depthOffset: 0 }, { type: 'gate', lane: 'all', depthOffset: -0.28 }], rewards: [{ type: 'clockOrFolder', lane: 'safe', depthOffset: -0.14 }] }
  ],

  Tutorial: [
    { id: 'move', text: '左右滑动或 A/D 换道，先离开工位视线。', minTime: 1 },
    { id: 'jump', text: '上滑或空格跳跃，跨过低矮障碍。', minTime: 1 },
    { id: 'crouch', text: '下滑或 S 下蹲，躲开横向提示牌。', minTime: 1 },
    { id: 'pickup', text: '靠近咖啡和校园卡，道具会自动拾取。', minTime: 1 },
    { id: 'interact', text: '出现互动按钮时点击或按 Enter，别让打印机拖住你。', minTime: 1 }
  ],

  UI: {
    colors: {
      ink: '#f8fbff',
      muted: '#b9c8dc',
      navy: '#13243f',
      dark: '#07111f',
      glass: 'rgba(13, 25, 43, 0.78)',
      glassLight: 'rgba(255, 255, 255, 0.12)',
      yellow: '#f2c94c',
      orange: '#ff8a3d',
      red: '#ff4d4f',
      blue: '#2f80ed',
      cyan: '#68e0cf',
      green: '#70d66b',
      paper: '#fff6df'
    },
    fonts: {
      title: '900 34px Trebuchet MS, Microsoft YaHei, sans-serif',
      subtitle: '700 16px Trebuchet MS, Microsoft YaHei, sans-serif',
      body: '600 14px Trebuchet MS, Microsoft YaHei, sans-serif',
      small: '600 12px Trebuchet MS, Microsoft YaHei, sans-serif',
      hud: '800 13px Trebuchet MS, Microsoft YaHei, sans-serif',
      number: '900 20px Trebuchet MS, Microsoft YaHei, sans-serif'
    },
    titleY: 102,
    cardX: 28,
    cardW: 304,
    cardRadius: 22,
    buttonH: 48,
    buttonRadius: 16,
    overlayAlpha: 0.72,
    maxTextWidth: 304,
    routeTipY: 102,
    routeTipH: 40,
    statusIconSize: 22
  },

  Storage: {
    key: 'commute_escape_save_v1',
    defaultUnlocked: 1,
    maxLevel: 6
  }
};
