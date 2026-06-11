const Game = {
  canvas: null,
  ctx: null,
  state: 'boot',
  lastTime: 0,
  buttons: [],
  save: null,
  selectedLevel: 1,
  currentLevelIndex: 0,
  level: null,
  audioEnabled: true,
  audioUnlocked: false,
  bgmStarted: false,
  touchCrouchActive: false,

  init() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.canvas.width = CONFIG.Screen.width;
    this.canvas.height = CONFIG.Screen.height;
    this.save = Utils.loadData(CONFIG.Storage.key, this.defaultSave());
    this.save.unlocked = Utils.clamp(this.save.unlocked || CONFIG.Storage.defaultUnlocked, 1, CONFIG.Storage.maxLevel);
    this.save.stars = this.save.stars || {};
    this.save.scores = this.save.scores || {};
    this.audioEnabled = this.save.sound !== false;
    this.selectedLevel = this.save.unlocked;
    Input.init(this.canvas, {
      onAction: (action, data) => this.handleAction(action, data),
      onTap: (point) => this.handleTap(point),
      onPointerDown: (point) => this.handlePointerDown(point),
      onPointerUp: (point, data) => this.handlePointerUp(point, data),
      onFirstGesture: () => this.handleFirstGesture()
    });
    this.lastTime = performance.now();
    requestAnimationFrame((time) => this.loop(time));
  },

  defaultSave() {
    return {
      unlocked: CONFIG.Storage.defaultUnlocked,
      stars: {},
      scores: {},
      sound: true,
      tutorialDone: false
    };
  },

  showStartScreen() {
    this.state = 'start';
    this.routeTipTimer = 0;
  },

  loop(time) {
    const dt = Utils.clamp((time - this.lastTime) / 1000, 0, 0.05);
    this.lastTime = time;
    this.update(dt);
    this.render();
    requestAnimationFrame((nextTime) => this.loop(nextTime));
  },

  update(dt) {
    if (this.state === 'playing') {
      this.updateRun(dt);
    } else if (this.state === 'countdown') {
      this.updateCountdown(dt);
    } else if (this.state === 'result') {
      this.updateEffects(dt);
    }
  },

  handleFirstGesture() {
    this.audioUnlocked = true;
    Loader.unlockAudio();
    this.playBgm();
  },

  playBgm() {
    const bgm = Loader.getAudio('bgm');
    if (!bgm || !this.audioEnabled || !this.audioUnlocked) return;
    bgm.loop = true;
    bgm.volume = this.state === 'start' ? 0.32 : 0.46;
    const playPromise = bgm.play();
    if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
    this.bgmStarted = true;
  },

  pauseBgm() {
    const bgm = Loader.getAudio('bgm');
    if (bgm) bgm.pause();
  },

  playSound(key) {
    if (!this.audioEnabled || !this.audioUnlocked) return;
    const audio = Loader.getAudio(key);
    if (!audio) return;
    audio.currentTime = 0;
    audio.volume = key === 'click' ? 0.42 : 0.64;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
  },

  toggleSound() {
    this.audioEnabled = !this.audioEnabled;
    this.save.sound = this.audioEnabled;
    this.persistSave();
    if (this.audioEnabled) {
      this.playBgm();
    } else {
      this.pauseBgm();
    }
  },

  persistSave() {
    Utils.saveData(CONFIG.Storage.key, this.save);
  },

  startLevel(levelId) {
    const index = Utils.clamp(levelId, 1, CONFIG.Levels.length) - 1;
    this.currentLevelIndex = index;
    this.level = CONFIG.Levels[index];
    this.selectedLevel = this.level.id;
    this.state = 'playing';
    this.result = null;
    this.buttons = [];
    this.player = {
      lane: CONFIG.Player.startLane,
      targetLane: CONFIG.Player.startLane,
      x: CONFIG.Screen.lanes[CONFIG.Player.startLane],
      startX: CONFIG.Screen.lanes[CONFIG.Player.startLane],
      laneMoveTimer: 0,
      laneMoveDir: 0,
      materialWobbleTimer: 0,
      wasJumping: false,
      jumpTimer: 0,
      crouchTimer: 0,
      crouchElapsed: 0,
      crouchExitTimer: 0,
      crouching: false,
      jumpGraceTimer: 0,
      crouchGraceTimer: 0,
      landingSquashTimer: 0,
      invincibleTimer: 0,
      animationTimer: 0,
      actionName: 'run',
      actionTimer: 0,
      perfectJumpGiven: false
    };
    this.run = {
      elapsed: 0,
      timeLeft: this.level.timeLimit,
      distance: 0,
      progress: 0,
      score: CONFIG.Player.baseScore,
      energy: CONFIG.Player.startEnergy,
      material: CONFIG.Player.startMaterial,
      collisions: 0,
      itemsCollected: 0,
      combo: 0,
      bestCombo: 0,
      printerFails: 0,
      gateFails: 0,
      printerSuccess: 0,
      gateSuccess: 0,
      dodges: 0,
      finished: false
    };
    this.entities = [];
    this.items = [];
    this.particles = [];
    this.floatingTexts = [];
    this.popups = [];
    this.status = {
      badge: 0,
      campusCard: 0,
      laptopBag: 0
    };
    this.effects = {
      coffee: 0,
      bike: 0,
      shield: 0,
      comboBoost: 0,
      bossSlow: 0,
      coworkerSlow: 0,
      subwayDelay: 0,
      forcedStop: 0,
      shakeFrames: 0,
      shakePixels: 0,
      flash: 0,
      flashColor: '#ffffff',
      knockback: 0
    };
    this.spawnTimers = {
      obstacle: this.level.obstacleInterval,
      item: this.level.forcedCoffeeAt || this.level.itemInterval,
      pressure: CONFIG.Action.pressureInterval,
      supply: CONFIG.Action.levelSixSupplyInterval,
      supplyRemaining: 0,
      patternCooldown: 0,
      sceneSafe: 0
    };
    this.currentInteraction = null;
    this.touchCrouchActive = false;
    this.backgroundOffset = 0;
    this.roadOffsetDepth = 0;
    this.sceneFlow = null;
    this.initSceneFlow();
    this.routeTip = this.sceneFlow ? this.sceneFlow.tip : this.level.tip;
    this.routeTipTimer = CONFIG.Feedback.routeTipDuration;
    this.failReason = '';
    this.tutorial = {
      active: this.level.tutorial && !this.save.tutorialDone,
      index: 0,
      stepTime: 0
    };
    this.forcedCoffeeSpawned = false;
    this.playBgm();
    this.addPopup(`第 ${this.level.id} 关：${this.level.title}`, CONFIG.UI.colors.yellow);
  },

  handleAction(action, data) {
    if (this.state === 'playing') {
      if (action === 'pause') {
        this.pauseGame();
        return;
      }
      if (action === 'interact') {
        this.handleInteract();
        this.advanceTutorial('interact');
        return;
      }
      if (action === 'moveLeft') this.moveLane(-1);
      if (action === 'moveRight') this.moveLane(1);
      if (action === 'jump') this.jump();
      if (action === 'crouch') this.crouch(data && data.source === 'keyboard');
      if (action === 'crouchEnd') this.endCrouch();
      if (action === 'moveLeft' || action === 'moveRight') this.advanceTutorial('move');
      if (action === 'jump') this.advanceTutorial('jump');
      if (action === 'crouch') this.advanceTutorial('crouch');
      return;
    }

    if (this.state === 'paused') {
      if (action === 'pause') this.resumeWithCountdown();
      return;
    }

    if (this.state === 'countdown') {
      if (action === 'pause') this.pauseGame();
    }
  },

  handlePointerDown(point) {
    if (this.state !== 'playing') return false;
    const button = this.getTopButtonAtPoint(point);
    if (button) {
      this.playSound('click');
      button.onClick();
      return true;
    }
    if (this.currentInteraction && this.currentInteraction.active && point.y >= CONFIG.Screen.bottomTop) {
      this.handleInteract();
      return true;
    }
    const control = this.getControlAtPoint(point);
    if (!control) return false;
    this.playSound('click');
    control.action();
    if (control.type === 'crouch') this.touchCrouchActive = true;
    return true;
  },

  handlePointerUp(point, data) {
    if (this.touchCrouchActive) {
      this.touchCrouchActive = false;
      this.endCrouch();
    }
    if (data && data.consumed) return;
  },

  getTopButtonAtPoint(point) {
    for (let i = this.buttons.length - 1; i >= 0; i -= 1) {
      const button = this.buttons[i];
      if (!button.disabled && button.y < CONFIG.Screen.bottomTop && Utils.pointInRect(point, button)) return button;
    }
    return null;
  },

  getControlAtPoint(point) {
    if (this.state !== 'playing') return null;
    const pad = CONFIG.Screen.safePadding;
    const gap = CONFIG.Screen.buttonGap;
    const y = CONFIG.Input.bottomButtonY;
    const h = CONFIG.Input.bottomButtonHeight;
    if (point.y < y || point.y > y + h) return null;
    const w = (CONFIG.Screen.width - pad * 2 - gap * 3) / 4;
    const controls = [
      { type: 'left', action: () => { this.moveLane(-1); this.advanceTutorial('move'); } },
      { type: 'crouch', action: () => { this.crouch(true); this.advanceTutorial('crouch'); } },
      { type: 'jump', action: () => { this.jump(); this.advanceTutorial('jump'); } },
      { type: 'right', action: () => { this.moveLane(1); this.advanceTutorial('move'); } }
    ];
    for (let i = 0; i < controls.length; i += 1) {
      const x = pad + i * (w + gap);
      if (Utils.pointInRect(point, { x, y, w, h })) return controls[i];
    }
    return null;
  },

  handleTap(point) {
    this.playSound('click');
    for (let i = this.buttons.length - 1; i >= 0; i -= 1) {
      const button = this.buttons[i];
      if (!button.disabled && Utils.pointInRect(point, button)) {
        button.onClick();
        return;
      }
    }

    if (this.state !== 'playing') return;
    if (this.currentInteraction && this.currentInteraction.active) {
      this.handleInteract();
      return;
    }
    if (this.tutorial && this.tutorial.active && CONFIG.Tutorial[this.tutorial.index].id === 'interact') {
      this.advanceTutorial('interact');
      return;
    }
    if (point.x <= CONFIG.Input.leftZoneX + CONFIG.Input.leftZoneWidth && point.y >= CONFIG.Screen.playTop) {
      this.moveLane(-1);
      this.advanceTutorial('move');
    } else if (point.x >= CONFIG.Input.rightZoneX && point.y >= CONFIG.Screen.playTop) {
      this.moveLane(1);
      this.advanceTutorial('move');
    } else if (point.y >= CONFIG.Screen.bottomTop) {
      this.jump();
      this.advanceTutorial('jump');
    }
  },

  moveLane(delta) {
    if (this.effects.forcedStop > 0) return;
    const nextLane = Utils.clamp(this.player.targetLane + delta, 0, CONFIG.Screen.lanes.length - 1);
    if (nextLane === this.player.targetLane) return;
    this.player.lane = this.nearestLaneIndex(this.player.x);
    this.player.targetLane = nextLane;
    this.player.startX = this.player.x;
    this.player.laneMoveDir = delta;
    this.player.materialWobbleTimer = CONFIG.Player.materialWobbleTime;
    this.player.laneMoveTimer = CONFIG.Player.laneMoveTime;
  },

  nearestLaneIndex(x) {
    let bestIndex = 0;
    let bestDistance = Infinity;
    CONFIG.Screen.lanes.forEach((laneX, index) => {
      const distance = Math.abs(x - laneX);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });
    return bestIndex;
  },

  jump() {
    if (this.effects.forcedStop > 0) return;
    if (this.player.jumpTimer <= 0) {
      this.player.jumpTimer = CONFIG.Player.jumpDuration;
      this.player.jumpGraceTimer = CONFIG.Player.actionGraceTime;
      this.player.crouching = false;
      this.player.crouchTimer = 0;
      this.player.crouchElapsed = 0;
      this.player.crouchExitTimer = 0;
      this.player.crouchGraceTimer = 0;
      this.player.landingSquashTimer = 0;
    }
  },

  crouch(hold) {
    if (this.effects.forcedStop > 0 || this.player.jumpTimer > 0) return;
    if (!this.player.crouching) this.player.crouchElapsed = 0;
    this.player.crouching = true;
    this.player.crouchExitTimer = 0;
    this.player.crouchGraceTimer = CONFIG.Player.actionGraceTime;
    this.player.crouchTimer = hold ? CONFIG.Player.maxCrouchHold : CONFIG.Player.crouchDuration;
  },

  endCrouch() {
    if (!this.player || !this.player.crouching) return;
    this.player.crouchTimer = Math.min(this.player.crouchTimer, CONFIG.Player.crouchExitTime);
  },

  pauseGame() {
    if (this.state !== 'playing' && this.state !== 'countdown') return;
    this.state = 'paused';
    this.pauseBgm();
  },

  resumeWithCountdown() {
    if (this.state !== 'paused') return;
    this.state = 'countdown';
    this.countdown = {
      value: 3,
      timer: CONFIG.Input.resumeCountSeconds
    };
  },

  updateCountdown(dt) {
    this.updateEffects(dt);
    this.countdown.timer -= dt;
    if (this.countdown.timer <= 0) {
      this.countdown.value -= 1;
      this.countdown.timer = CONFIG.Input.resumeCountSeconds;
      if (this.countdown.value <= 0) {
        this.state = 'playing';
        this.playBgm();
      }
    }
  },

  initSceneFlow() {
    const segments = CONFIG.SceneSegments[this.level.id] || [{ start: 0, end: 1, scene: 'office', tip: this.level.tip, pace: 'regular', speedModifier: 1 }];
    const first = segments[0];
    this.sceneFlow = {
      segments,
      currentIndex: 0,
      current: first.scene,
      previous: first.scene,
      transition: 0,
      tip: first.tip,
      tipTimer: CONFIG.Road.sceneTipTime,
      pace: first.pace,
      speedModifier: first.speedModifier || 1
    };
  },

  updateSceneFlow(dt) {
    if (!this.sceneFlow) return;
    if (this.sceneFlow.transition > 0) this.sceneFlow.transition = Math.max(0, this.sceneFlow.transition - dt);
    if (this.sceneFlow.tipTimer > 0) this.sceneFlow.tipTimer = Math.max(0, this.sceneFlow.tipTimer - dt);
    if (this.spawnTimers.sceneSafe > 0) this.spawnTimers.sceneSafe = Math.max(0, this.spawnTimers.sceneSafe - dt);
    const segments = this.sceneFlow.segments;
    const progress = this.run.progress;
    let nextIndex = this.sceneFlow.currentIndex;
    for (let i = 0; i < segments.length; i += 1) {
      if (progress >= segments[i].start && progress <= segments[i].end + 0.001) {
        nextIndex = i;
        break;
      }
    }
    if (nextIndex !== this.sceneFlow.currentIndex) {
      const segment = segments[nextIndex];
      this.sceneFlow.previous = this.sceneFlow.current;
      this.sceneFlow.current = segment.scene;
      this.sceneFlow.currentIndex = nextIndex;
      this.sceneFlow.transition = CONFIG.Road.sceneTransitionTime;
      this.sceneFlow.tip = segment.tip;
      this.sceneFlow.tipTimer = CONFIG.Road.sceneTipTime;
      this.sceneFlow.pace = segment.pace;
      this.sceneFlow.speedModifier = segment.speedModifier || 1;
      this.spawnTimers.sceneSafe = CONFIG.Road.sceneSafeTime;
      this.routeTip = segment.tip;
      this.routeTipTimer = Math.max(this.routeTipTimer, CONFIG.Road.sceneTipTime);
    }
  },

  getSceneImageKey(scene) {
    return `scenes.${scene || 'office'}`;
  },

  getSceneMaterial() {
    const scene = this.sceneFlow ? this.sceneFlow.current : 'office';
    return CONFIG.Road.materials[scene] || CONFIG.Road.materials.office;
  },

  project(laneIndex, depth, laneSpan) {
    const p = CONFIG.Perspective;
    const rawDepth = Utils.clamp(depth, 0, 1.08);
    const eased = Math.pow(Utils.clamp(rawDepth, 0, 1), p.depthPower);
    const laneGap = Utils.lerp(p.farLaneGap, p.nearLaneGap, eased);
    const x = p.vanishingX + (laneIndex - 1) * laneGap;
    const y = p.horizonY + (p.playerGroundY - p.horizonY) * eased;
    const scale = Utils.lerp(p.minScale, p.maxScale, eased);
    const roadHalfWidth = Utils.lerp(p.farRoadHalfWidth, p.nearRoadHalfWidth, eased);
    const span = laneSpan || 1;
    return { x, y, scale, laneGap, roadHalfWidth, spanWidth: laneGap * Math.max(1, span) };
  },

  projectRoadPoint(side, depth) {
    const projected = this.project(1, depth);
    const x = CONFIG.Perspective.vanishingX + side * projected.roadHalfWidth;
    return { x, y: projected.y };
  },

  getEntityProjection(entity) {
    const laneIndex = entity.lanes && entity.lanes.length > 1 ? this.lanesAverageIndex(entity.lanes) : entity.lane;
    return this.project(laneIndex, entity.depth, entity.lanes ? entity.lanes.length : 1);
  },

  lanesAverageIndex(lanes) {
    if (!lanes || !lanes.length) return CONFIG.Player.startLane;
    return lanes.reduce((sum, lane) => sum + lane, 0) / lanes.length;
  },

  getDepthWindow(entity) {
    if (entity.kind === 'item') return CONFIG.Perspective.hitDepth.pickup;
    if (entity.type === 'printer' || entity.type === 'gate') return CONFIG.Perspective.hitDepth.interactive;
    if (entity.type === 'fileBox' || entity.type === 'chair' || entity.type === 'meeting') return CONFIG.Perspective.hitDepth.jumpable;
    if (entity.type === 'sign' || entity.type === 'bossSight') return CONFIG.Perspective.hitDepth.crouchable;
    return CONFIG.Perspective.hitDepth.normal;
  },

  isInDepthWindow(entity) {
    const windowConfig = this.getDepthWindow(entity);
    return entity.depth >= windowConfig.min && entity.depth <= windowConfig.max;
  },

  updateRun(dt) {
    this.run.elapsed += dt;
    this.run.timeLeft -= dt;
    if (this.routeTipTimer > 0) this.routeTipTimer -= dt;
    this.updateTutorial(dt);
    this.updatePlayer(dt);
    this.updateEffects(dt);
    this.updatePressure(dt);
    this.updateInteractions(dt);

    const speed = this.getCurrentSpeed();
    const movingSpeed = this.effects.forcedStop > 0 ? 0 : speed;
    const depthDelta = movingSpeed * dt / CONFIG.Entity.depthTravelPixels;
    this.backgroundOffset = (this.backgroundOffset + movingSpeed * CONFIG.Entity.backgroundScrollRate * dt) % CONFIG.Screen.height;
    this.roadOffsetDepth = (this.roadOffsetDepth + depthDelta * CONFIG.Road.rhythmPhaseScale) % CONFIG.Road.rhythmSpacingDepth;
    this.run.distance += movingSpeed * dt;
    this.run.progress = Utils.clamp(this.run.distance / this.level.targetDistance, 0, 1);
    this.run.score += movingSpeed * CONFIG.Scoring.distanceScoreRate * dt;
    this.updateSceneFlow(dt);

    this.updateSpawns(dt);
    this.updateEntities(dt, depthDelta);
    this.updateItems(dt, depthDelta);
    this.checkCollisions();

    if (this.run.progress >= 1) {
      this.finishLevel(true, this.level.winText);
      return;
    }
    if (this.run.timeLeft <= 0) {
      this.finishLevel(false, '倒计时归零，准点失败。');
      return;
    }
    if (this.run.energy <= 0) {
      this.finishLevel(false, '精力耗尽，被迫原地加班。');
      return;
    }
    if (this.level.materialCritical && this.run.material <= 0) {
      this.finishLevel(false, '材料完整度归零，周报当场散架。');
      return;
    }
    if (this.run.printerFails >= this.level.printerFailLimit) {
      this.finishLevel(false, '打印机卡纸太多次，逃跑路线堵死了。');
      return;
    }
    if (this.run.gateFails >= this.level.gateFailLimit) {
      this.finishLevel(false, '闸机连环失误，门禁已经进入倒计时终章。');
    }
  },

  updatePlayer(dt) {
    const previousAction = this.player.actionName || 'run';
    if (this.player.laneMoveTimer > 0) {
      const remaining = Math.max(0, this.player.laneMoveTimer - dt);
      const t = 1 - remaining / CONFIG.Player.laneMoveTime;
      const eased = Utils.easeInOutQuad(t);
      this.player.x = Utils.lerp(this.player.startX, CONFIG.Screen.lanes[this.player.targetLane], eased);
      this.player.laneMoveTimer = remaining;
      if (this.player.laneMoveTimer <= 0) {
        this.player.x = CONFIG.Screen.lanes[this.player.targetLane];
        this.player.lane = this.player.targetLane;
        this.player.laneMoveDir = 0;
      }
    }
    const wasJumping = this.player.jumpTimer > 0;
    if (this.player.jumpTimer > 0) this.player.jumpTimer = Math.max(0, this.player.jumpTimer - dt);
    if (wasJumping && this.player.jumpTimer <= 0) {
      this.player.landingSquashTimer = CONFIG.Player.landingSquashTime;
      this.addParticles(CONFIG.Player.landingParticleType, this.player.x, CONFIG.Perspective.playerGroundY + 4);
    }
    if (this.player.jumpGraceTimer > 0) this.player.jumpGraceTimer = Math.max(0, this.player.jumpGraceTimer - dt);
    if (this.player.crouchGraceTimer > 0) this.player.crouchGraceTimer = Math.max(0, this.player.crouchGraceTimer - dt);
    if (this.player.crouching) this.player.crouchElapsed += dt;
    if (this.player.crouchTimer > 0) {
      this.player.crouchTimer = Math.max(0, this.player.crouchTimer - dt);
      if (this.player.crouchTimer <= 0) {
        this.player.crouching = false;
        this.player.crouchElapsed = 0;
        this.player.crouchExitTimer = CONFIG.Player.crouchExitTime;
      }
    }
    if (this.player.crouchExitTimer > 0) this.player.crouchExitTimer = Math.max(0, this.player.crouchExitTimer - dt);
    if (this.player.landingSquashTimer > 0) this.player.landingSquashTimer = Math.max(0, this.player.landingSquashTimer - dt);
    if (this.player.materialWobbleTimer > 0) this.player.materialWobbleTimer = Math.max(0, this.player.materialWobbleTimer - dt);
    if (this.player.invincibleTimer > 0) this.player.invincibleTimer = Math.max(0, this.player.invincibleTimer - dt);
    if (this.effects.knockback > 0) this.effects.knockback = Math.max(0, this.effects.knockback - dt * CONFIG.Player.knockbackPixels * 4);
    this.player.animationTimer += dt;
    const currentAction = this.getPlayerAction();
    if (currentAction !== previousAction) {
      this.player.actionName = currentAction;
      this.player.actionTimer = 0;
    } else {
      this.player.actionTimer += dt;
    }
  },

  updateEffects(dt) {
    ['coffee', 'bike', 'shield', 'comboBoost', 'bossSlow', 'coworkerSlow', 'subwayDelay', 'forcedStop'].forEach((key) => {
      if (this.effects && this.effects[key] > 0) this.effects[key] = Math.max(0, this.effects[key] - dt);
    });
    if (this.effects && this.effects.flash > 0) this.effects.flash = Math.max(0, this.effects.flash - dt);
    if (this.effects && this.effects.shakeFrames > 0) this.effects.shakeFrames -= 1;
    if (this.particles) {
      this.particles = this.particles.filter((particle) => {
        particle.life -= dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vy += 16 * dt;
        return particle.life > 0;
      });
    }
    if (this.floatingTexts) {
      this.floatingTexts = this.floatingTexts.filter((text) => {
        text.life -= dt;
        return text.life > 0;
      });
    }
    if (this.popups) {
      this.popups = this.popups.filter((popup) => {
        popup.life -= dt;
        return popup.life > 0;
      });
    }
  },

  updateTutorial(dt) {
    if (!this.tutorial || !this.tutorial.active) return;
    this.tutorial.stepTime += dt;
  },

  advanceTutorial(action) {
    if (!this.tutorial || !this.tutorial.active) return;
    const step = CONFIG.Tutorial[this.tutorial.index];
    if (!step || this.tutorial.stepTime < step.minTime) return;
    const accepts = {
      move: ['move'],
      jump: ['jump'],
      crouch: ['crouch'],
      pickup: ['pickup'],
      interact: ['interact']
    };
    if (!accepts[step.id] || accepts[step.id].indexOf(action) === -1) return;
    this.tutorial.index += 1;
    this.tutorial.stepTime = 0;
    if (this.tutorial.index >= CONFIG.Tutorial.length) {
      this.tutorial.active = false;
      this.save.tutorialDone = true;
      this.persistSave();
      this.addFloatingText('教学完成，开始准点逃亡！', CONFIG.Screen.width / 2, 290, CONFIG.UI.colors.yellow, 20, CONFIG.Feedback.comboFloatingDuration, CONFIG.Feedback.comboFloatingRise);
    }
  },

  updatePressure(dt) {
    if (!this.level.pressure) return;
    if (this.spawnTimers.supplyRemaining > 0) return;
    if (this.pressureWave && this.pressureWave.active) {
      this.pressureWave.remaining -= dt;
      const speed = this.effects.forcedStop > 0 ? 0 : this.getCurrentSpeed();
      if (speed < CONFIG.Action.pressureLowSpeed) {
        this.pressureWave.lowSpeedTime += dt;
      } else {
        this.pressureWave.lowSpeedTime = Math.max(0, this.pressureWave.lowSpeedTime - dt);
      }
      if (this.pressureWave.lowSpeedTime >= CONFIG.Action.pressureLowSpeedTime) {
        this.pressureWave.lowSpeedTime = 0;
        this.applyCounselorPenalty();
      }
      if (this.pressureWave.remaining <= 0) this.pressureWave.active = false;
      return;
    }
    this.spawnTimers.pressure -= dt;
    if (this.spawnTimers.pressure <= 0) {
      this.pressureWave = {
        active: true,
        remaining: CONFIG.Action.pressureDuration,
        lowSpeedTime: 0
      };
      this.spawnTimers.pressure = CONFIG.Action.pressureInterval;
      this.addPopup('辅导员：材料呢？我追上来了！', CONFIG.UI.colors.red);
      this.addFloatingText('保持速度，保护材料！', CONFIG.Screen.width / 2, 212, CONFIG.UI.colors.paper, 18, CONFIG.Feedback.comboFloatingDuration, CONFIG.Feedback.comboFloatingRise);
    }
  },

  applyCounselorPenalty() {
    if (this.status.laptopBag > 0) {
      this.status.laptopBag -= 1;
      this.addFloatingText('电脑包挡住催交！', CONFIG.Screen.width / 2, 300, CONFIG.UI.colors.cyan, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
      this.addParticles('shield', this.player.x, CONFIG.Perspective.playerGroundY);
      this.playSound('pickup');
      return;
    }
    this.run.material = Utils.clamp(this.run.material - CONFIG.Penalty.counselorMaterial, 0, CONFIG.Player.maxMaterial);
    this.player.materialWobbleTimer = CONFIG.Player.materialWobbleTime;
    this.run.timeLeft = Math.max(0, this.run.timeLeft - CONFIG.Penalty.counselorTime);
    this.run.combo = 0;
    this.addFloatingText(`材料 -${CONFIG.Penalty.counselorMaterial}`, CONFIG.Screen.width / 2, 300, CONFIG.UI.colors.red, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
    this.addFloatingText(`时间 -${CONFIG.Penalty.counselorTime}s`, CONFIG.Screen.width / 2, 332, CONFIG.UI.colors.orange, 22, CONFIG.Feedback.timeFloatingDuration, CONFIG.Feedback.timeFloatingRise);
    this.addParticles('paper', this.player.x, CONFIG.Perspective.playerGroundY);
    this.triggerShake(CONFIG.Feedback.heavyShakeFrames, CONFIG.Feedback.heavyShakePixels, CONFIG.Feedback.printerFlashDuration, '#fff6df');
    this.playSound('hit');
  },

  updateInteractions(dt) {
    if (!this.currentInteraction || !this.currentInteraction.active) return;
    this.currentInteraction.timeLeft -= dt;
    if (this.currentInteraction.timeLeft <= 0) {
      if (this.currentInteraction.type === 'printer') this.failPrinter(this.currentInteraction.entity);
      if (this.currentInteraction.type === 'gate') this.failGate(this.currentInteraction.entity);
      this.currentInteraction.active = false;
      this.currentInteraction = null;
    }
  },

  updateSpawns(dt) {
    if (this.spawnTimers.patternCooldown > 0) this.spawnTimers.patternCooldown = Math.max(0, this.spawnTimers.patternCooldown - dt);
    if (this.spawnTimers.supplyRemaining > 0) {
      this.spawnTimers.supplyRemaining = Math.max(0, this.spawnTimers.supplyRemaining - dt);
    } else if (this.level.supplySegments) {
      this.spawnTimers.supply -= dt;
      if (this.spawnTimers.supply <= 0) {
        this.spawnTimers.supplyRemaining = CONFIG.Action.levelSixSupplyDuration;
        this.spawnTimers.supply = CONFIG.Action.levelSixSupplyInterval;
        this.addPopup('安全补给段：快捡道具！', CONFIG.UI.colors.green);
      }
    }

    this.spawnTimers.item -= dt;
    if (!this.forcedCoffeeSpawned && this.level.forcedCoffeeAt && this.run.elapsed >= this.level.forcedCoffeeAt) {
      this.spawnItem('coffee');
      this.forcedCoffeeSpawned = true;
      this.spawnTimers.item = this.level.itemInterval;
    } else if (this.spawnTimers.item <= 0 || this.spawnTimers.supplyRemaining > 0) {
      this.spawnItem(this.spawnTimers.supplyRemaining > 0 ? Utils.choice(['coffee', 'folder', 'clock', 'star']) : '');
      this.spawnTimers.item = this.spawnTimers.supplyRemaining > 0 ? this.level.itemInterval * 0.45 : this.level.itemInterval;
    }

    if (this.spawnTimers.supplyRemaining > 0 || this.spawnTimers.sceneSafe > 0) return;
    const earlySafe = this.level.earlySafeTime && this.run.elapsed < this.level.earlySafeTime;
    this.spawnTimers.obstacle -= dt;
    if (this.spawnTimers.obstacle <= 0 && this.entities.length < CONFIG.Entity.maxWorldEntities) {
      const usedPattern = !earlySafe && this.trySpawnPattern();
      if (!usedPattern) this.spawnObstacle('');
      const pace = this.sceneFlow ? this.sceneFlow.pace : 'regular';
      const paceRate = pace === 'pressure' ? 0.88 : pace === 'sprint' ? 0.8 : pace === 'teach' ? 1.25 : 1;
      this.spawnTimers.obstacle = (earlySafe ? this.level.obstacleInterval * 1.5 : this.level.obstacleInterval * paceRate);
    }
  },

  updateEntities(dt, depthDelta) {
    this.entities = this.entities.filter((entity) => {
      if (entity.warningTime > 0) entity.warningTime = Math.max(0, entity.warningTime - dt);
      entity.depth += depthDelta;
      const projection = this.getEntityProjection(entity);
      entity.x = projection.x;
      entity.y = projection.y;
      entity.scale = projection.scale;
      if (!entity.passed && entity.depth > CONFIG.Perspective.passDepth) {
        entity.passed = true;
        if (!entity.hit && !entity.resolved && entity.type !== 'delay') this.registerDodge(entity);
      }
      if (entity.type === 'delay' && !entity.triggered && entity.depth >= 0.42) {
        entity.triggered = true;
        this.triggerSubwayDelay();
      }
      if (entity.type === 'printer') this.maybeStartPrinter(entity);
      if (entity.type === 'gate') this.maybeStartGate(entity);
      return entity.depth < CONFIG.Perspective.despawnDepth && !entity.remove;
    });
  },

  updateItems(dt, depthDelta) {
    this.items = this.items.filter((item) => {
      item.depth += depthDelta;
      const projection = this.getEntityProjection(item);
      item.x = projection.x;
      item.y = projection.y;
      item.scale = projection.scale;
      return item.depth < CONFIG.Perspective.despawnDepth && !item.collected;
    });
  },

  registerDodge(entity) {
    if (entity.type === 'printer' || entity.type === 'gate') return;
    this.run.combo += 1;
    this.run.dodges += 1;
    this.run.bestCombo = Math.max(this.run.bestCombo, this.run.combo);
    if (this.run.combo === 3) {
      this.run.score += CONFIG.Scoring.comboThreeBonus;
      this.addFloatingText('准点意识 +3', CONFIG.Screen.width / 2, 238, CONFIG.UI.colors.yellow, 22, CONFIG.Feedback.comboFloatingDuration, CONFIG.Feedback.comboFloatingRise);
      this.addParticles('combo', this.player.x, CONFIG.Perspective.playerGroundY);
    }
    if (this.run.combo === 5) {
      this.effects.comboBoost = CONFIG.Action.comboBoostTime;
      this.addFloatingText('下班雷达启动', CONFIG.Screen.width / 2, 238, CONFIG.UI.colors.yellow, 22, CONFIG.Feedback.comboFloatingDuration, CONFIG.Feedback.comboFloatingRise);
      this.addParticles('combo', this.player.x, CONFIG.Perspective.playerGroundY);
    }
  },

  maybeStartPrinter(entity) {
    if (entity.hit || entity.resolved || this.currentInteraction || entity.interactionExpired) return;
    const playerLane = this.player.targetLane;
    if (entity.lanes.indexOf(playerLane) === -1) return;
    if (this.isInDepthWindow(entity)) {
      this.currentInteraction = {
        active: true,
        type: 'printer',
        entity,
        timeLeft: CONFIG.Action.printerWindow,
        clicks: 0,
        required: CONFIG.Action.printerClicks,
        lastClickAt: -CONFIG.Action.repeatedClickInterval
      };
      entity.interactive = true;
      this.addPopup('打印机卡纸：狂点修！', CONFIG.UI.colors.orange);
    } else if (entity.depth > CONFIG.Perspective.hitDepth.interactive.max) {
      entity.interactionExpired = true;
    }
  },

  maybeStartGate(entity) {
    if (entity.hit || entity.resolved || this.currentInteraction || entity.interactionExpired) return;
    if (!this.isInDepthWindow(entity)) {
      if (entity.depth > CONFIG.Perspective.hitDepth.interactive.max) entity.interactionExpired = true;
      return;
    }
    if (this.status.campusCard > 0) {
      this.status.campusCard -= 1;
      this.succeedGate(entity, true);
      return;
    }
    this.currentInteraction = {
      active: true,
      type: 'gate',
      entity,
      timeLeft: CONFIG.Action.gateWindow,
      clicks: 0,
      required: 1,
      lastClickAt: -CONFIG.Action.repeatedClickInterval
    };
    entity.interactive = true;
    this.addPopup('闸机亮绿：点击通过！', CONFIG.UI.colors.green);
  },

  handleInteract() {
    if (!this.currentInteraction || !this.currentInteraction.active) return;
    const interaction = this.currentInteraction;
    if (this.run.elapsed - interaction.lastClickAt > CONFIG.Action.repeatedClickInterval && interaction.clicks > 0) {
      interaction.clicks = 0;
    }
    interaction.clicks += 1;
    interaction.lastClickAt = this.run.elapsed;
    this.playSound('click');
    if (interaction.type === 'printer' && interaction.clicks >= interaction.required) {
      this.succeedPrinter(interaction.entity);
      this.currentInteraction = null;
    }
    if (interaction.type === 'gate') {
      this.succeedGate(interaction.entity, false);
      this.currentInteraction = null;
    }
  },

  succeedPrinter(entity) {
    entity.resolved = true;
    entity.remove = true;
    this.run.printerSuccess += 1;
    this.run.score += CONFIG.Scoring.printerRepairBonus;
    this.addFloatingText(`修好了 +${CONFIG.Scoring.printerRepairBonus}`, this.player.x, CONFIG.Perspective.playerGroundY - 80, CONFIG.UI.colors.cyan, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
    this.addParticles('shield', this.player.x, CONFIG.Perspective.playerGroundY - 24);
    this.playSound('pickup');
  },

  failPrinter(entity) {
    if (!entity || entity.hit) return;
    entity.hit = true;
    entity.remove = true;
    this.run.printerFails += 1;
    this.run.timeLeft = Math.max(0, this.run.timeLeft - CONFIG.Penalty.printerTime);
    this.run.material = Utils.clamp(this.run.material - CONFIG.Penalty.printerMaterial, 0, CONFIG.Player.maxMaterial);
    this.player.materialWobbleTimer = CONFIG.Player.materialWobbleTime;
    this.run.combo = 0;
    this.addFloatingText(`时间 -${CONFIG.Penalty.printerTime}s`, this.player.x, CONFIG.Perspective.playerGroundY - 92, CONFIG.UI.colors.orange, 22, CONFIG.Feedback.timeFloatingDuration, CONFIG.Feedback.timeFloatingRise);
    this.addFloatingText(`材料 -${CONFIG.Penalty.printerMaterial}`, this.player.x, CONFIG.Perspective.playerGroundY - 62, CONFIG.UI.colors.red, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
    this.addParticles('paper', this.player.x, CONFIG.Perspective.playerGroundY);
    this.triggerShake(CONFIG.Feedback.heavyShakeFrames, CONFIG.Feedback.heavyShakePixels, CONFIG.Feedback.printerFlashDuration, '#ffffff');
    this.playSound('hit');
  },

  succeedGate(entity, usedCard) {
    entity.resolved = true;
    entity.remove = true;
    this.run.gateSuccess += 1;
    this.addFloatingText(usedCard ? '校园卡秒过闸机！' : '闸机通过！', CONFIG.Screen.width / 2, 286, CONFIG.UI.colors.green, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
    this.addParticles('pickup', this.player.x, CONFIG.Perspective.playerGroundY);
    this.playSound('pickup');
  },

  failGate(entity) {
    if (!entity || entity.hit) return;
    entity.hit = true;
    entity.remove = true;
    this.run.gateFails += 1;
    this.run.timeLeft = Math.max(0, this.run.timeLeft - CONFIG.Penalty.gateTime);
    this.effects.forcedStop = Math.max(this.effects.forcedStop, CONFIG.Action.gatePause);
    this.run.combo = 0;
    this.addFloatingText(`时间 -${CONFIG.Penalty.gateTime}s`, CONFIG.Screen.width / 2, 296, CONFIG.UI.colors.orange, 22, CONFIG.Feedback.timeFloatingDuration, CONFIG.Feedback.timeFloatingRise);
    this.addFloatingText('闸机：请重试', CONFIG.Screen.width / 2, 326, CONFIG.UI.colors.red, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
    this.triggerShake(CONFIG.Feedback.hitShakeFrames, CONFIG.Feedback.hitShakePixels, CONFIG.Feedback.flashDuration, '#fff6a8');
    this.playSound('hit');
  },

  getCurrentSpeed() {
    if (!this.level) return 0;
    let speed = this.level.baseSpeed;
    if (this.sceneFlow) speed *= this.sceneFlow.speedModifier || 1;
    if (this.effects.coffee > 0) speed *= CONFIG.Action.coffeeSpeedRate;
    if (this.effects.bike > 0) speed *= CONFIG.Action.bikeSpeedRate;
    if (this.effects.comboBoost > 0) speed *= CONFIG.Action.comboBoostRate;
    if (this.effects.bossSlow > 0) speed *= CONFIG.Action.bossSlowRate;
    if (this.effects.coworkerSlow > 0) speed *= CONFIG.Action.coworkerSlowRate;
    if (this.effects.subwayDelay > 0 && this.effects.bike <= 0) speed *= CONFIG.Action.subwayDelayRate;
    const speedCap = this.level.curfew && this.run.progress >= CONFIG.Action.finalSprintProgress ? CONFIG.Action.finalSprintMaxSpeed : 420;
    return Utils.clamp(speed, 120, speedCap);
  },

  trySpawnPattern() {
    if (this.spawnTimers.patternCooldown > 0) return false;
    const pace = this.sceneFlow ? this.sceneFlow.pace : 'regular';
    const chance = pace === 'pressure' || pace === 'sprint' ? CONFIG.Entity.patternChancePressure : CONFIG.Entity.patternChanceBase;
    if (Math.random() > chance) return false;
    const patterns = CONFIG.Patterns.filter((pattern) => {
      return pattern.minLevel <= this.level.id && pattern.paces.indexOf(pace) !== -1;
    });
    if (!patterns.length) return false;
    const pattern = Utils.weightedChoice(patterns, (item) => item.weight);
    const context = this.createPatternContext();
    pattern.entities.forEach((entry) => {
      const type = this.resolvePatternType(entry.type);
      if (this.level.obstacles.indexOf(type) === -1 && ['fileBox', 'chair', 'sign'].indexOf(type) === -1) return;
      if (type === 'delay' && Math.random() > (CONFIG.Obstacles.delay.eventChance || 1)) return;
      const lanes = this.resolvePatternLanes(entry, type, context);
      this.spawnObstacle(type, {
        lanes,
        depth: CONFIG.Perspective.spawnDepth + (entry.depthOffset || 0),
        fromPattern: pattern.id
      });
    });
    (pattern.rewards || []).forEach((entry) => {
      const type = this.resolveRewardType(entry.type);
      if (!CONFIG.Items[type] || CONFIG.Items[type].minLevel > this.level.id) return;
      const lane = this.resolveRewardLane(entry, context);
      this.spawnItem(type, { lane, depth: CONFIG.Perspective.spawnDepth + (entry.depthOffset || -0.16) });
    });
    this.spawnTimers.patternCooldown = pattern.cooldown || CONFIG.Entity.patternCooldown;
    return true;
  },

  createPatternContext() {
    const safeLane = Utils.randInt(0, CONFIG.Screen.lanes.length - 1);
    const lanes = [0, 1, 2].filter((lane) => lane !== safeLane);
    return {
      safeLane,
      blockA: lanes[0],
      blockB: lanes[1],
      primaryLane: Utils.randInt(0, CONFIG.Screen.lanes.length - 1)
    };
  },

  resolvePatternType(type) {
    if (type === 'randomBasic') return Utils.choice(['fileBox', 'chair', 'sign']);
    if (type === 'jumpableBasic') return Utils.choice(['fileBox', 'chair']);
    return type;
  },

  resolveRewardType(type) {
    if (type === 'starOrCoffee') return Math.random() < 0.5 ? 'star' : 'coffee';
    if (type === 'laptopBagOrStar') return this.level.id >= 3 && Math.random() < 0.55 ? 'laptopBag' : 'star';
    if (type === 'clockOrFolder') return this.level.id >= 5 && Math.random() < 0.45 ? 'clock' : 'folder';
    return type;
  },

  resolvePatternLanes(entry, type, context) {
    if (entry.lane === 'all' || type === 'gate') return [0, 1, 2];
    if (entry.lane === 'blockA') return [context.blockA];
    if (entry.lane === 'blockB') return [context.blockB];
    if (entry.lane === 'center') return [1];
    if (entry.lane === 'other') return [this.pickOtherLane(context.primaryLane)];
    if (entry.lane === 'oneOrTwo' || entry.laneSpan === 'oneOrTwo') return this.pickOneOrTwoLanes(context.primaryLane);
    if (entry.lane === 'random') {
      context.primaryLane = Utils.randInt(0, CONFIG.Screen.lanes.length - 1);
      return [context.primaryLane];
    }
    if (typeof entry.lane === 'number') return [Utils.clamp(entry.lane, 0, 2)];
    return [context.primaryLane];
  },

  resolveRewardLane(entry, context) {
    if (entry.lane === 'same') return context.primaryLane;
    if (entry.lane === 'other') return this.pickOtherLane(context.primaryLane);
    if (entry.lane === 'safe') return context.safeLane;
    if (typeof entry.lane === 'number') return Utils.clamp(entry.lane, 0, 2);
    return Utils.randInt(0, 2);
  },

  pickOtherLane(lane) {
    const options = [0, 1, 2].filter((index) => index !== lane);
    return Utils.choice(options);
  },

  pickOneOrTwoLanes(lane) {
    if (Math.random() > 0.5) return [lane];
    if (lane === 0) return [0, 1];
    if (lane === 2) return [1, 2];
    return Math.random() < 0.5 ? [0, 1] : [1, 2];
  },

  spawnObstacle(forcedType, options = {}) {
    const pool = this.level.obstacles.filter((type) => {
      const config = CONFIG.Obstacles[type];
      if (!config || config.minLevel > this.level.id) return false;
      if (this.level.earlySafeTime && this.run.elapsed < this.level.earlySafeTime) return ['fileBox', 'chair', 'sign'].indexOf(type) !== -1;
      return true;
    });
    if (!pool.length && !forcedType) return;
    let type = forcedType || Utils.choice(pool);
    const obstacleConfig = CONFIG.Obstacles[type];
    if (!obstacleConfig) return;
    if (!forcedType && obstacleConfig.eventChance && Math.random() > obstacleConfig.eventChance) type = Utils.choice(['fileBox', 'chair', 'sign']);
    if (type === 'counselor' && this.level.pressure) type = Utils.choice(['fileBox', 'chair', 'sign', 'coworker']);
    const config = CONFIG.Obstacles[type];
    const lane = options.lanes ? options.lanes[0] : Utils.randInt(0, CONFIG.Screen.lanes.length - 1);
    let lanes = options.lanes ? options.lanes.slice() : [lane];
    if (!options.lanes && type === 'bossSight' && Math.random() < config.lanesWideChance) {
      lanes = lane === 0 ? [0, 1] : lane === 2 ? [1, 2] : (Math.random() < 0.5 ? [0, 1] : [1, 2]);
    }
    if (type === 'gate') lanes = [0, 1, 2];
    const depth = options.depth !== undefined ? options.depth : CONFIG.Perspective.spawnDepth;
    const projection = this.project(this.lanesAverageIndex(lanes), depth, lanes.length);
    const entity = {
      kind: 'obstacle',
      type,
      label: config.label,
      lane: lanes[0],
      lanes,
      depth,
      x: projection.x,
      y: projection.y,
      scale: projection.scale,
      width: config.width || CONFIG.Entity.obstacleSize,
      height: config.height || CONFIG.Entity.obstacleSize,
      warningTime: config.warning || lanes.length > 1 || type === 'gate' ? CONFIG.Entity.warningTime : 0,
      hit: false,
      passed: false,
      resolved: false,
      remove: false,
      interactive: false,
      triggered: false,
      avoided: false,
      patternId: options.fromPattern || ''
    };
    this.entities.push(entity);
  },

  lanesCenter(lanes) {
    const total = lanes.reduce((sum, lane) => sum + CONFIG.Screen.lanes[lane], 0);
    return total / lanes.length;
  },

  spawnItem(forcedType, options = {}) {
    const available = this.level.items.filter((type) => {
      const item = CONFIG.Items[type];
      return item && item.minLevel <= this.level.id;
    });
    if (!available.length && !forcedType) return;
    let type = forcedType && CONFIG.Items[forcedType] && CONFIG.Items[forcedType].minLevel <= this.level.id ? forcedType : '';
    if (!type) type = Utils.weightedChoice(available, (itemType) => CONFIG.Items[itemType].rarity);
    const config = CONFIG.Items[type];
    if (!config) return;
    let lane = options.lane !== undefined ? options.lane : Utils.randInt(0, CONFIG.Screen.lanes.length - 1);
    if (config.risk && this.entities.length && options.lane === undefined) {
      const recent = this.entities[this.entities.length - 1];
      const optionsList = CONFIG.Screen.lanes.map((_, index) => index).filter((index) => recent.lanes.indexOf(index) === -1);
      if (optionsList.length) lane = Utils.choice(optionsList);
    }
    const depth = options.depth !== undefined ? options.depth : CONFIG.Perspective.hiddenDepth;
    const projection = this.project(lane, depth);
    this.items.push({
      kind: 'item',
      type,
      label: config.label,
      lane,
      lanes: [lane],
      depth,
      x: projection.x,
      y: projection.y,
      scale: projection.scale,
      width: CONFIG.Entity.itemSize,
      height: CONFIG.Entity.itemSize,
      collected: false
    });
  },

  checkCollisions() {
    const playerLane = this.player.targetLane;
    this.items.forEach((item) => {
      if (item.collected) return;
      if (item.lane === playerLane && this.isInDepthWindow(item)) this.collectItem(item);
    });

    this.entities.forEach((entity) => {
      if (entity.hit || entity.resolved || entity.remove || entity.warningTime > 0) return;
      if (entity.type === 'delay') return;
      if (entity.type === 'printer' || entity.type === 'gate') return;
      if (entity.lanes.indexOf(playerLane) === -1) return;
      if (!this.isInDepthWindow(entity) || entity.avoided) return;
      if (this.canAvoidByAction(entity)) {
        entity.avoided = true;
        return;
      }
      this.hitObstacle(entity);
    });
  },

  canAvoidByAction(entity) {
    const jumpAvoidActive = this.isJumpAvoidActive();
    const crouchAvoidActive = this.isCrouchAvoidActive();
    if ((entity.type === 'fileBox' || entity.type === 'chair' || entity.type === 'meeting') && jumpAvoidActive) {
      if (entity.type !== 'meeting' && !this.player.perfectJumpGiven) {
        this.player.perfectJumpGiven = true;
        this.run.score += CONFIG.Scoring.perfectJumpBonus;
        this.addFloatingText(`完美避开 +${CONFIG.Scoring.perfectJumpBonus}`, this.player.x, CONFIG.Perspective.playerGroundY - 92, CONFIG.UI.colors.yellow, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
      }
      return true;
    }
    if ((entity.type === 'sign' || entity.type === 'bossSight') && crouchAvoidActive) return true;
    if ((entity.type === 'bossSight' || entity.type === 'meeting') && this.effects.shield > 0) return true;
    return false;
  },

  isJumpAvoidActive() {
    if (!this.player || this.player.jumpTimer <= 0) return false;
    return this.getJumpOffset() >= CONFIG.Player.jumpAvoidMinOffset || this.player.jumpGraceTimer > 0;
  },

  isCrouchAvoidActive() {
    if (!this.player) return false;
    return this.player.crouching || this.player.crouchExitTimer > 0 || this.player.crouchGraceTimer > 0;
  },

  hitObstacle(entity) {
    if (this.player.invincibleTimer > 0 && entity.type !== 'bossSight') return;
    entity.hit = true;
    this.player.invincibleTimer = CONFIG.Player.invincibleTime;
    this.run.collisions += 1;
    this.run.combo = 0;
    this.effects.knockback = CONFIG.Player.knockbackPixels;
    this.player.materialWobbleTimer = CONFIG.Player.materialWobbleTime;

    if (entity.type === 'bossSight') {
      this.run.energy = Utils.clamp(this.run.energy - CONFIG.Penalty.bossEnergy, 0, CONFIG.Player.maxEnergy);
      this.effects.bossSlow = CONFIG.Action.bossSlowTime;
      this.addFloatingText(`精力 -${CONFIG.Penalty.bossEnergy}`, this.player.x, CONFIG.Perspective.playerGroundY - 86, CONFIG.UI.colors.red, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
      this.triggerShake(CONFIG.Feedback.heavyShakeFrames, CONFIG.Feedback.heavyShakePixels, CONFIG.Feedback.bossFlashDuration, '#ff4d4f');
    } else if (entity.type === 'meeting') {
      this.run.energy = Utils.clamp(this.run.energy - CONFIG.Penalty.meetingEnergy, 0, CONFIG.Player.maxEnergy);
      this.effects.forcedStop = Math.max(this.effects.forcedStop, CONFIG.Action.meetingPause);
      this.addPopup('会议邀请：强制停顿 3 秒', CONFIG.UI.colors.red);
      this.addFloatingText(`精力 -${CONFIG.Penalty.meetingEnergy}`, this.player.x, CONFIG.Perspective.playerGroundY - 86, CONFIG.UI.colors.red, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
      this.triggerShake(3, 3, 0, '#ffffff');
    } else if (entity.type === 'coworker') {
      this.hitCoworker(entity);
      return;
    } else if (entity.type === 'hrCheck') {
      this.hitHrCheck(entity);
      return;
    } else if (entity.type === 'counselor') {
      this.applyCounselorPenalty();
    } else {
      this.run.energy = Utils.clamp(this.run.energy - CONFIG.Penalty.normalEnergy, 0, CONFIG.Player.maxEnergy);
      if (this.level.materialCritical) {
        this.run.material = Utils.clamp(this.run.material - CONFIG.Penalty.collisionMaterial, 0, CONFIG.Player.maxMaterial);
        this.player.materialWobbleTimer = CONFIG.Player.materialWobbleTime;
      }
      this.addFloatingText(`精力 -${CONFIG.Penalty.normalEnergy}`, this.player.x, CONFIG.Perspective.playerGroundY - 86, CONFIG.UI.colors.red, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
      this.triggerShake(CONFIG.Feedback.hitShakeFrames, CONFIG.Feedback.hitShakePixels, CONFIG.Feedback.flashDuration, '#ffffff');
    }
    this.playSound('hit');
  },

  hitCoworker(entity) {
    if (this.status.laptopBag > 0) {
      this.status.laptopBag -= 1;
      entity.resolved = true;
      this.addFloatingText('电脑包挡住任务包！', this.player.x, CONFIG.Perspective.playerGroundY - 86, CONFIG.UI.colors.cyan, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
      this.addParticles('shield', this.player.x, CONFIG.Perspective.playerGroundY);
      this.playSound('pickup');
      return;
    }
    this.run.energy = Utils.clamp(this.run.energy - CONFIG.Penalty.coworkerEnergy, 0, CONFIG.Player.maxEnergy);
    this.effects.coworkerSlow = CONFIG.Action.coworkerSlowTime;
    this.addPopup('同事求助：任务包负担 6 秒', CONFIG.UI.colors.orange);
    this.addFloatingText(`精力 -${CONFIG.Penalty.coworkerEnergy}`, this.player.x, CONFIG.Perspective.playerGroundY - 86, CONFIG.UI.colors.red, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
    this.triggerShake(CONFIG.Feedback.hitShakeFrames, CONFIG.Feedback.hitShakePixels, CONFIG.Feedback.flashDuration, '#ffffff');
    this.playSound('hit');
  },

  hitHrCheck(entity) {
    if (this.status.badge > 0) {
      this.status.badge -= 1;
      entity.resolved = true;
      this.addFloatingText('工牌抵消 HR 检查！', this.player.x, CONFIG.Perspective.playerGroundY - 86, CONFIG.UI.colors.cyan, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
      this.addParticles('shield', this.player.x, CONFIG.Perspective.playerGroundY);
      this.playSound('pickup');
      return;
    }
    this.run.energy = Utils.clamp(this.run.energy - CONFIG.Penalty.hrEnergy, 0, CONFIG.Player.maxEnergy);
    this.effects.forcedStop = Math.max(this.effects.forcedStop, CONFIG.Penalty.hrPause);
    this.addFloatingText(`精力 -${CONFIG.Penalty.hrEnergy}`, this.player.x, CONFIG.Perspective.playerGroundY - 86, CONFIG.UI.colors.red, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
    this.addPopup('HR 检查：没有工牌！', CONFIG.UI.colors.red);
    this.triggerShake(CONFIG.Feedback.hitShakeFrames, CONFIG.Feedback.hitShakePixels, CONFIG.Feedback.flashDuration, '#ffffff');
    this.playSound('hit');
  },

  collectItem(item) {
    item.collected = true;
    const config = CONFIG.Items[item.type];
    this.run.itemsCollected += 1;
    const pickupScore = item.type === 'star' ? 0 : (config.score || CONFIG.Scoring.itemScore);
    this.run.score += pickupScore;
    if (item.type === 'coffee') {
      this.effects.coffee = CONFIG.Action.coffeeTime;
      this.run.energy = Utils.clamp(this.run.energy + config.energy, 0, CONFIG.Player.maxEnergy);
      this.addParticles('coffee', item.x, item.y);
      this.triggerShake(3, 3, 0, '#ffffff');
    } else if (item.type === 'badge') {
      this.status.badge += config.uses;
      this.addParticles('pickup', item.x, item.y);
    } else if (item.type === 'campusCard') {
      this.status.campusCard += config.uses;
      this.addParticles('pickup', item.x, item.y);
    } else if (item.type === 'bike') {
      this.effects.bike = CONFIG.Action.bikeTime;
      this.addParticles('bike', item.x, item.y);
      this.triggerShake(3, 3, 0, '#ffffff');
    } else if (item.type === 'laptopBag') {
      this.status.laptopBag += config.uses;
      this.addParticles('pickup', item.x, item.y);
    } else if (item.type === 'shield') {
      this.effects.shield = CONFIG.Action.shieldTime;
      this.addParticles('shield', item.x, item.y);
    } else if (item.type === 'star') {
      this.run.score += CONFIG.Scoring.starBonus;
      this.addParticles('combo', item.x, item.y);
    } else if (item.type === 'folder') {
      this.run.material = Utils.clamp(this.run.material + config.material, 0, CONFIG.Player.maxMaterial);
      this.addParticles('paper', item.x, item.y);
    } else if (item.type === 'clock') {
      this.run.timeLeft += config.time;
      this.addParticles('pickup', item.x, item.y);
    }
    this.addFloatingText(config.text, item.x, item.y - 26, item.type === 'star' ? CONFIG.UI.colors.yellow : CONFIG.UI.colors.blue, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
    this.advanceTutorial('pickup');
    this.playSound('pickup');
  },

  triggerSubwayDelay() {
    if (this.effects.bike > 0) {
      this.addFloatingText('单车绕开晚点！', CONFIG.Screen.width / 2, 260, CONFIG.UI.colors.cyan, 20, CONFIG.Feedback.floatingTextDuration, CONFIG.Feedback.floatingRise);
      return;
    }
    this.effects.subwayDelay = CONFIG.Action.subwayDelayTime;
    this.addPopup('地铁晚点：全局减速 5 秒', CONFIG.UI.colors.orange);
    this.triggerShake(CONFIG.Feedback.hitShakeFrames, CONFIG.Feedback.hitShakePixels, CONFIG.Feedback.flashDuration, '#fff6a8');
  },

  getPlayerRect() {
    const height = this.getCrouchVisualRate() > 0 ? CONFIG.Player.crouchHeight : CONFIG.Player.height;
    return {
      x: this.player.x - CONFIG.Player.width / 2,
      y: CONFIG.Perspective.playerGroundY - this.getJumpOffset() - height / 2 + this.effects.knockback * 0.35,
      w: CONFIG.Player.width,
      h: height
    };
  },

  getPlayerBaseRect() {
    return {
      x: this.player.x - CONFIG.Player.width / 2,
      y: CONFIG.Perspective.playerGroundY - CONFIG.Player.height / 2 + this.effects.knockback * 0.35,
      w: CONFIG.Player.width,
      h: CONFIG.Player.height
    };
  },

  getEntityRect(entity) {
    const padding = CONFIG.Entity.collisionPadding;
    const scale = entity.scale || 1;
    return {
      x: entity.x - entity.width * scale / 2 + padding * 0.5,
      y: entity.y - entity.height * scale / 2 + padding * 0.5,
      w: entity.width * scale - padding,
      h: entity.height * scale - padding
    };
  },

  getJumpProgress() {
    if (!this.player || this.player.jumpTimer <= 0) return 0;
    return Utils.clamp(1 - this.player.jumpTimer / CONFIG.Player.jumpDuration, 0, 1);
  },

  getJumpOffset() {
    const progress = this.getJumpProgress();
    if (progress <= 0) return 0;
    return Math.sin(progress * Math.PI) * CONFIG.Player.jumpHeight;
  },

  getCrouchVisualRate() {
    if (!this.player) return 0;
    if (this.player.crouching) {
      return Utils.clamp(this.player.crouchElapsed / CONFIG.Player.crouchEnterTime, 0, 1);
    }
    if (this.player.crouchExitTimer > 0) {
      return Utils.clamp(this.player.crouchExitTimer / CONFIG.Player.crouchExitTime, 0, 1);
    }
    return 0;
  },

  getLandingSquashRate() {
    if (!this.player || this.player.landingSquashTimer <= 0) return 0;
    const progress = 1 - this.player.landingSquashTimer / CONFIG.Player.landingSquashTime;
    return Math.sin(progress * Math.PI);
  },

  triggerShake(frames, pixels, flashDuration, flashColor) {
    this.effects.shakeFrames = Math.max(this.effects.shakeFrames, frames);
    this.effects.shakePixels = pixels;
    this.effects.flash = Math.max(this.effects.flash, flashDuration);
    this.effects.flashColor = flashColor || '#ffffff';
  },

  addParticles(type, x, y) {
    const config = CONFIG.Feedback.particles[type] || CONFIG.Feedback.particles.pickup;
    for (let i = 0; i < config.count; i += 1) {
      const angle = Utils.rand(0, Math.PI * 2);
      const speed = Utils.rand(config.range * 0.8, config.range * 2.1);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: config.duration,
        maxLife: config.duration,
        size: Utils.rand(2, 5),
        color: Utils.choice(config.colors)
      });
    }
  },

  addFloatingText(text, x, y, color, size, duration, rise) {
    this.floatingTexts.push({
      text,
      x,
      y,
      color,
      size,
      life: duration,
      maxLife: duration,
      rise
    });
  },

  addPopup(text, color) {
    this.popups.push({
      text,
      color,
      life: CONFIG.Feedback.popupLife,
      maxLife: CONFIG.Feedback.popupLife
    });
  },

  finishLevel(victory, reason) {
    if (this.run.finished) return;
    this.run.finished = true;
    this.state = 'result';
    this.pauseBgm();
    const totalScore = this.calculateFinalScore(victory);
    const stars = victory ? this.calculateStars() : 0;
    this.result = {
      victory,
      reason,
      totalScore,
      stars,
      timeLeft: Math.max(0, this.run.timeLeft),
      material: Math.round(this.run.material),
      collisions: this.run.collisions,
      itemsCollected: this.run.itemsCollected,
      bestCombo: this.run.bestCombo
    };
    if (victory) {
      const levelId = this.level.id;
      this.save.stars[levelId] = Math.max(this.save.stars[levelId] || 0, stars);
      this.save.scores[levelId] = Math.max(this.save.scores[levelId] || 0, totalScore);
      this.save.unlocked = Math.max(this.save.unlocked, Math.min(CONFIG.Storage.maxLevel, levelId + 1));
      this.persistSave();
      this.addParticles('clear', CONFIG.Screen.width / 2, 310);
      this.playSound('victory');
    } else {
      this.playSound('fail');
    }
  },

  calculateFinalScore(victory) {
    if (!victory) return Math.max(0, Math.round(this.run.score - this.run.collisions * CONFIG.Scoring.hitPenalty));
    const distanceScore = CONFIG.Scoring.clearScore;
    const timeScore = Math.ceil(Math.max(0, this.run.timeLeft)) * CONFIG.Scoring.timeScorePerSecond;
    const materialScore = Math.round(this.run.material) * CONFIG.Scoring.materialScoreRate;
    const collectScore = this.run.itemsCollected * CONFIG.Scoring.itemScore;
    const comboScore = this.run.bestCombo * CONFIG.Scoring.comboScore;
    const hitPenalty = this.run.collisions * CONFIG.Scoring.hitPenalty;
    return Math.max(0, distanceScore + timeScore + materialScore + collectScore + comboScore - hitPenalty);
  },

  calculateStars() {
    let stars = 1;
    if (this.run.collisions <= 4 && this.run.material >= 60) stars = 2;
    if (this.run.timeLeft >= 15 && this.run.collisions <= 2 && this.run.material >= 80 && this.run.itemsCollected >= 5) stars = 3;
    return stars;
  },

  render() {
    if (!this.ctx) return;
    this.buttons = [];
    if (this.state === 'start') {
      this.drawStartScreen();
      return;
    }
    if (this.state === 'levelSelect') {
      this.drawLevelSelect();
      return;
    }
    if (this.level) {
      this.drawGameScene();
      if (this.state === 'paused') this.drawPauseOverlay();
      if (this.state === 'countdown') this.drawCountdownOverlay();
      if (this.state === 'result') this.drawResultOverlay();
      return;
    }
    this.drawStartScreen();
  },

  clearScreen() {
    this.ctx.clearRect(0, 0, CONFIG.Screen.width, CONFIG.Screen.height);
  },

  drawStartScreen() {
    const ctx = this.ctx;
    this.clearScreen();
    this.drawKeyArtBackground();
    const colors = CONFIG.UI.colors;
    ctx.fillStyle = 'rgba(7, 17, 31, 0.38)';
    ctx.fillRect(0, 0, CONFIG.Screen.width, CONFIG.Screen.height);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '900 42px Trebuchet MS, Microsoft YaHei, sans-serif';
    ctx.fillStyle = '#fff4cf';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.fillText('下班大逃亡', CONFIG.Screen.width / 2, 72);
    ctx.font = CONFIG.UI.fonts.subtitle;
    ctx.fillStyle = colors.ink;
    ctx.fillText('准点下班，是实习生最后的倔强。', CONFIG.Screen.width / 2, 124);
    ctx.restore();

    Utils.fillRoundRect(ctx, CONFIG.UI.cardX, 430, CONFIG.UI.cardW, 214, CONFIG.UI.cardRadius, 'rgba(13, 25, 43, 0.82)');
    Utils.strokeRoundRect(ctx, CONFIG.UI.cardX, 430, CONFIG.UI.cardW, 214, CONFIG.UI.cardRadius, 'rgba(255,255,255,0.18)', 1);
    Utils.drawWrappedText(ctx, '从工位一路冲向学校，躲开会议、闸机和门禁，守住精力与实习材料。', 52, 452, 256, 20, {
      font: CONFIG.UI.fonts.body,
      color: 'rgba(248,251,255,0.9)',
      align: 'center'
    });
    this.drawButton('开始游戏', 58, 516, 244, CONFIG.UI.buttonH, { kind: 'primary' }, () => {
      const playable = Utils.clamp(this.selectedLevel || this.save.unlocked, 1, this.save.unlocked);
      this.startLevel(playable);
    });
    this.drawButton('关卡选择', 58, 574, 116, 44, { kind: 'secondary' }, () => {
      this.state = 'levelSelect';
    });
    this.drawButton(this.audioEnabled ? '音效：开' : '音效：关', 186, 574, 116, 44, { kind: 'secondary' }, () => this.toggleSound());
  },

  drawLevelSelect() {
    const ctx = this.ctx;
    this.clearScreen();
    this.drawKeyArtBackground();
    ctx.fillStyle = 'rgba(7, 17, 31, 0.68)';
    ctx.fillRect(0, 0, CONFIG.Screen.width, CONFIG.Screen.height);
    Utils.drawText(ctx, '选择逃亡路线', CONFIG.Screen.width / 2, 44, {
      font: '900 30px Trebuchet MS, Microsoft YaHei, sans-serif',
      color: '#fff4cf',
      align: 'center',
      shadow: true
    });
    Utils.drawText(ctx, `已解锁 ${this.save.unlocked} / ${CONFIG.Storage.maxLevel}`, CONFIG.Screen.width / 2, 86, {
      font: CONFIG.UI.fonts.body,
      color: CONFIG.UI.colors.muted,
      align: 'center'
    });

    const x = 28;
    const yStart = 126;
    const rowH = 68;
    const gap = 10;
    CONFIG.Levels.forEach((level, index) => {
      const y = yStart + index * (rowH + gap);
      const locked = level.id > this.save.unlocked;
      const stars = this.save.stars[level.id] || 0;
      const fill = locked ? 'rgba(19, 36, 63, 0.55)' : 'rgba(13, 25, 43, 0.84)';
      Utils.fillRoundRect(ctx, x, y, 304, rowH, 16, fill);
      Utils.strokeRoundRect(ctx, x, y, 304, rowH, 16, locked ? 'rgba(255,255,255,0.08)' : 'rgba(242,201,76,0.28)', 1);
      Utils.drawText(ctx, locked ? '锁' : String(level.id), x + 20, y + 18, {
        font: '900 24px Trebuchet MS, Microsoft YaHei, sans-serif',
        color: locked ? 'rgba(255,255,255,0.28)' : CONFIG.UI.colors.yellow
      });
      Utils.drawText(ctx, level.title, x + 58, y + 13, {
        font: CONFIG.UI.fonts.subtitle,
        color: locked ? 'rgba(255,255,255,0.45)' : CONFIG.UI.colors.ink
      });
      Utils.drawText(ctx, level.theme, x + 58, y + 38, {
        font: CONFIG.UI.fonts.small,
        color: locked ? 'rgba(255,255,255,0.30)' : CONFIG.UI.colors.muted
      });
      this.drawStars(x + 252, y + 22, stars, 13, locked ? 'rgba(255,255,255,0.25)' : CONFIG.UI.colors.yellow);
      this.buttons.push({
        x,
        y,
        w: 304,
        h: rowH,
        disabled: locked,
        onClick: () => this.startLevel(level.id)
      });
    });
    this.drawButton('返回首页', 88, 650, 184, 46, { kind: 'secondary' }, () => this.showStartScreen());
  },

  drawGameScene() {
    const ctx = this.ctx;
    this.clearScreen();
    ctx.save();
    if (this.effects && this.effects.shakeFrames > 0) {
      ctx.translate(Utils.rand(-this.effects.shakePixels, this.effects.shakePixels), Utils.rand(-this.effects.shakePixels, this.effects.shakePixels));
    }
    if (this.player && this.player.laneMoveTimer > 0) {
      const t = 1 - this.player.laneMoveTimer / CONFIG.Player.laneMoveTime;
      const cameraOffset = Math.sin(t * Math.PI) * CONFIG.Player.laneCameraOffset * -this.player.laneMoveDir;
      ctx.translate(cameraOffset, 0);
    }
    this.drawRouteBackground();
    this.drawRoad();
    this.drawWorldEntities();
    this.drawParticles();
    this.drawSpeedLines();
    ctx.restore();
    this.drawHud();
    this.drawPopups();
    this.drawFloatingTexts();
    this.drawRouteTip();
    this.drawMobileControls();
    this.drawInteractionButton();
    this.drawTutorialOverlay();
    this.drawScreenFlash();
  },

  drawKeyArtBackground() {
    const ctx = this.ctx;
    const img = Loader.getImage('keyArt');
    if (!Utils.drawImageCover(ctx, img, 0, 0, CONFIG.Screen.width, CONFIG.Screen.height)) {
      const gradient = ctx.createLinearGradient(0, 0, CONFIG.Screen.width, CONFIG.Screen.height);
      gradient.addColorStop(0, '#13243f');
      gradient.addColorStop(0.55, '#283f5f');
      gradient.addColorStop(1, '#ff8a3d');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, CONFIG.Screen.width, CONFIG.Screen.height);
    }
  },

  drawRouteBackground() {
    const ctx = this.ctx;
    const current = this.sceneFlow ? this.sceneFlow.current : 'office';
    const previous = this.sceneFlow ? this.sceneFlow.previous : current;
    const currentImg = Loader.getImage(this.getSceneImageKey(current));
    const previousImg = Loader.getImage(this.getSceneImageKey(previous));
    const transitionTime = CONFIG.Road.sceneTransitionTime;
    const blend = this.sceneFlow && transitionTime > 0 ? 1 - this.sceneFlow.transition / transitionTime : 1;
    this.drawSceneImage(previousImg, previous, 1);
    if (current !== previous || blend < 1) this.drawSceneImage(currentImg, current, Utils.clamp(blend, 0, 1));
    ctx.save();
    const vignette = ctx.createLinearGradient(0, 0, 0, CONFIG.Screen.height);
    vignette.addColorStop(0, 'rgba(4, 10, 20, 0.22)');
    vignette.addColorStop(0.5, 'rgba(4, 10, 20, 0.08)');
    vignette.addColorStop(1, 'rgba(4, 10, 20, 0.48)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, CONFIG.Screen.width, CONFIG.Screen.height);
    ctx.restore();
  },

  drawSceneImage(img, scene, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (!Utils.drawImageCover(ctx, img, 0, 0, CONFIG.Screen.width, CONFIG.Screen.height)) {
      const gradients = {
        office: ['#1d2d44', '#34445e', '#111827'],
        street: ['#1f3646', '#3d5060', '#1c2434'],
        subway: ['#172a34', '#2e3b44', '#101821'],
        campus: ['#183a34', '#315146', '#112620']
      };
      const colors = gradients[scene] || gradients.office;
      const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.Screen.height);
      gradient.addColorStop(0, colors[0]);
      gradient.addColorStop(0.52, colors[1]);
      gradient.addColorStop(1, colors[2]);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, CONFIG.Screen.width, CONFIG.Screen.height);
    }
    ctx.restore();
  },

  drawRoad() {
    const ctx = this.ctx;
    const p = CONFIG.Perspective;
    const material = this.getSceneMaterial();
    const bottomLeft = { x: p.vanishingX - p.nearRoadHalfWidth, y: CONFIG.Road.bottomY };
    const bottomRight = { x: p.vanishingX + p.nearRoadHalfWidth, y: CONFIG.Road.bottomY };
    const farLeft = { x: p.vanishingX - p.farRoadHalfWidth, y: p.horizonY };
    const farRight = { x: p.vanishingX + p.farRoadHalfWidth, y: p.horizonY };

    ctx.save();
    const roadGradient = ctx.createLinearGradient(0, p.horizonY, 0, CONFIG.Road.bottomY);
    roadGradient.addColorStop(0, 'rgba(255,255,255,0.08)');
    roadGradient.addColorStop(0.18, material.road);
    roadGradient.addColorStop(1, 'rgba(8,15,25,0.92)');
    ctx.beginPath();
    ctx.moveTo(farLeft.x, farLeft.y);
    ctx.lineTo(farRight.x, farRight.y);
    ctx.lineTo(bottomRight.x, bottomRight.y);
    ctx.lineTo(bottomLeft.x, bottomLeft.y);
    ctx.closePath();
    ctx.fillStyle = roadGradient;
    ctx.fill();

    ctx.save();
    ctx.clip();
    const centerGlow = ctx.createRadialGradient(p.vanishingX, p.horizonY, 12, p.vanishingX, CONFIG.Road.bottomY, 260);
    centerGlow.addColorStop(0, 'rgba(255,255,255,0.20)');
    centerGlow.addColorStop(0.38, 'rgba(255,255,255,0.05)');
    centerGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, p.horizonY, CONFIG.Screen.width, CONFIG.Screen.height - p.horizonY);
    this.drawRoadRhythmLines(material);
    this.drawLaneLines(material);
    ctx.restore();

    ctx.strokeStyle = material.edge;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(farLeft.x, farLeft.y);
    ctx.lineTo(bottomLeft.x, bottomLeft.y);
    ctx.moveTo(farRight.x, farRight.y);
    ctx.lineTo(bottomRight.x, bottomRight.y);
    ctx.stroke();

    const horizonGlow = ctx.createLinearGradient(0, p.horizonY - CONFIG.Road.horizonGlowHeight * 0.3, 0, p.horizonY + CONFIG.Road.horizonGlowHeight);
    horizonGlow.addColorStop(0, 'rgba(255,255,255,0)');
    horizonGlow.addColorStop(0.45, 'rgba(255,255,255,0.16)');
    horizonGlow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, p.horizonY - 22, CONFIG.Screen.width, CONFIG.Road.horizonGlowHeight);
    ctx.restore();
  },

  drawLaneLines(material) {
    const ctx = this.ctx;
    const steps = CONFIG.Road.laneLineSteps;
    [0.5, 1.5].forEach((laneBoundary) => {
      ctx.beginPath();
      for (let i = 0; i <= steps; i += 1) {
        const depth = i / steps;
        const projected = this.project(laneBoundary, depth);
        if (i === 0) ctx.moveTo(projected.x, projected.y);
        else ctx.lineTo(projected.x, projected.y);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 16]);
      ctx.lineDashOffset = -this.roadOffsetDepth * 180;
      ctx.stroke();
      ctx.setLineDash([]);
    });
    [0, 1, 2].forEach((lane) => {
      const near = this.project(lane, 0.98);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.ellipse(near.x, near.y + 28, near.laneGap * 0.34, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  },

  drawRoadRhythmLines(material) {
    const ctx = this.ctx;
    const spacing = CONFIG.Road.rhythmSpacingDepth;
    for (let depth = -spacing; depth <= 1.04; depth += spacing) {
      const d = (depth + this.roadOffsetDepth + 1) % 1;
      if (d < 0.02 || d > 1) continue;
      const left = this.projectRoadPoint(-1, d);
      const right = this.projectRoadPoint(1, d);
      const width = Utils.lerp(1, 4, Math.pow(d, CONFIG.Perspective.depthPower));
      ctx.save();
      ctx.globalAlpha = Utils.lerp(0.10, 0.34, d);
      ctx.strokeStyle = material.rhythm;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.stroke();
      ctx.restore();
    }
  },

  drawHud() {
    const ctx = this.ctx;
    const colors = CONFIG.UI.colors;
    Utils.fillRoundRect(ctx, 10, 8, 340, 74, 18, 'rgba(7, 17, 31, 0.76)');
    Utils.strokeRoundRect(ctx, 10, 8, 340, 74, 18, 'rgba(255,255,255,0.12)', 1);

    Utils.drawText(ctx, Utils.formatTime(this.run.timeLeft), 24, 20, {
      font: CONFIG.UI.fonts.number,
      color: this.run.timeLeft < 10 ? colors.red : colors.yellow
    });
    this.drawBar(104, 20, 118, 12, this.run.energy / CONFIG.Player.maxEnergy, colors.green, '精力');
    this.drawBar(104, 42, 118, 12, this.run.material / CONFIG.Player.maxMaterial, colors.cyan, '材料');
    Utils.drawText(ctx, `${Math.round(this.run.score)}`, 242, 19, {
      font: CONFIG.UI.fonts.hud,
      color: colors.ink
    });
    Utils.drawText(ctx, `连击 x${this.run.combo}`, 242, 43, {
      font: CONFIG.UI.fonts.hud,
      color: this.run.combo >= 3 ? colors.yellow : colors.muted
    });
    this.drawProgressBar(24, 66, 278, 6, this.run.progress);
    this.drawStatusIcons();
    this.drawPauseButton();
  },

  drawBar(x, y, w, h, rate, color, label) {
    const ctx = this.ctx;
    Utils.drawText(ctx, label, x - 36, y - 2, {
      font: CONFIG.UI.fonts.small,
      color: CONFIG.UI.colors.muted
    });
    Utils.fillRoundRect(ctx, x, y, w, h, h / 2, 'rgba(255,255,255,0.14)');
    Utils.fillRoundRect(ctx, x, y, w * Utils.clamp(rate, 0, 1), h, h / 2, color);
  },

  drawProgressBar(x, y, w, h, rate) {
    const ctx = this.ctx;
    Utils.fillRoundRect(ctx, x, y, w, h, h / 2, 'rgba(255,255,255,0.13)');
    const gradient = ctx.createLinearGradient(x, y, x + w, y);
    gradient.addColorStop(0, CONFIG.UI.colors.yellow);
    gradient.addColorStop(1, CONFIG.UI.colors.cyan);
    Utils.fillRoundRect(ctx, x, y, w * Utils.clamp(rate, 0, 1), h, h / 2, gradient);
  },

  drawStatusIcons() {
    const ctx = this.ctx;
    const y = 87;
    const size = CONFIG.UI.statusIconSize;
    const statuses = [
      { key: 'coffee', active: this.effects.coffee > 0, text: '咖' },
      { key: 'bike', active: this.effects.bike > 0, text: '车' },
      { key: 'shield', active: this.effects.shield > 0, text: '盾' },
      { key: 'badge', active: this.status.badge > 0, text: `牌${this.status.badge}` },
      { key: 'campusCard', active: this.status.campusCard > 0, text: `卡${this.status.campusCard}` },
      { key: 'laptopBag', active: this.status.laptopBag > 0, text: `包${this.status.laptopBag}` }
    ].filter((item) => item.active);
    statuses.slice(0, 6).forEach((item, index) => {
      const x = 16 + index * (size + 6);
      Utils.fillRoundRect(ctx, x, y, size + (item.text.length > 1 ? 12 : 0), size, 8, 'rgba(13,25,43,0.74)');
      Utils.drawText(ctx, item.text, x + (item.text.length > 1 ? 17 : 11), y + 4, {
        font: '800 11px Trebuchet MS, Microsoft YaHei, sans-serif',
        color: CONFIG.UI.colors.yellow,
        align: 'center'
      });
    });
  },

  drawPauseButton() {
    this.drawButton('Ⅱ', CONFIG.Input.pauseX, CONFIG.Input.pauseY, CONFIG.Input.pauseSize, CONFIG.Input.pauseSize, { kind: 'icon' }, () => this.pauseGame());
  },

  drawMobileControls() {
    if (this.state !== 'playing') return;
    const pad = CONFIG.Screen.safePadding;
    const gap = CONFIG.Screen.buttonGap;
    const y = CONFIG.Input.bottomButtonY;
    const h = CONFIG.Input.bottomButtonHeight;
    const w = (CONFIG.Screen.width - pad * 2 - gap * 3) / 4;
    const labels = [
      { text: '←', action: () => { this.moveLane(-1); this.advanceTutorial('move'); } },
      { text: '蹲', action: () => { this.crouch(true); this.advanceTutorial('crouch'); } },
      { text: '跳', action: () => { this.jump(); this.advanceTutorial('jump'); } },
      { text: '→', action: () => { this.moveLane(1); this.advanceTutorial('move'); } }
    ];
    labels.forEach((item, index) => {
      const x = pad + index * (w + gap);
      this.drawButton(item.text, x, y, w, h, { kind: 'control' }, item.action);
    });
  },

  drawInteractionButton() {
    if (this.state !== 'playing') return;
    const step = this.tutorial && this.tutorial.active ? CONFIG.Tutorial[this.tutorial.index] : null;
    const fakeTutorialButton = step && step.id === 'interact';
    if (!this.currentInteraction && !fakeTutorialButton) return;
    const x = 48;
    const y = 582;
    const w = 264;
    const h = 48;
    let label = '点击互动';
    let progress = 1;
    if (this.currentInteraction) {
      if (this.currentInteraction.type === 'printer') label = `狂点修打印机 ${this.currentInteraction.clicks}/${this.currentInteraction.required}`;
      if (this.currentInteraction.type === 'gate') label = '绿色窗口！点击过闸机';
      progress = this.currentInteraction.timeLeft / (this.currentInteraction.type === 'printer' ? CONFIG.Action.printerWindow : CONFIG.Action.gateWindow);
    } else {
      label = '练习点击互动';
    }
    Utils.fillRoundRect(this.ctx, x, y, w, h, 16, 'rgba(7,17,31,0.88)');
    Utils.fillRoundRect(this.ctx, x + 5, y + h - 9, (w - 10) * Utils.clamp(progress, 0, 1), 5, 4, CONFIG.UI.colors.green);
    this.drawButton(label, x, y, w, h, { kind: 'interact' }, () => {
      if (this.currentInteraction) this.handleInteract();
      this.advanceTutorial('interact');
    });
  },

  drawWorldEntities() {
    const farEntities = this.entities.concat(this.items).filter((entity) => entity.depth < CONFIG.Perspective.playerLayerDepth);
    const nearEntities = this.entities.concat(this.items).filter((entity) => entity.depth >= CONFIG.Perspective.playerLayerDepth);
    farEntities.sort((a, b) => a.depth - b.depth).forEach((entity) => this.drawProjectedEntity(entity));
    this.drawPlayer();
    nearEntities.sort((a, b) => a.depth - b.depth).forEach((entity) => this.drawProjectedEntity(entity));
  },

  drawProjectedEntity(entity) {
    if (entity.kind === 'item') {
      this.drawItem(entity);
      return;
    }
    if (entity.warningTime > 0) this.drawWarning(entity);
    if (entity.type === 'delay') {
      this.drawDelayEvent(entity);
    } else {
      this.drawObstacle(entity);
    }
  },

  drawEntities() {
    this.drawWorldEntities();
  },

  drawWarning(entity) {
    const ctx = this.ctx;
    const p = CONFIG.Perspective;
    ctx.save();
    ctx.globalAlpha = 0.22 + Math.sin(this.run.elapsed * 12) * 0.10;
    ctx.fillStyle = CONFIG.UI.colors.red;
    entity.lanes.forEach((lane) => {
      const far = this.project(lane, 0.16);
      const near = this.project(lane, Math.max(0.82, entity.depth));
      const farGap = far.laneGap * 0.46;
      const nearGap = near.laneGap * 0.46;
      ctx.beginPath();
      ctx.moveTo(far.x - farGap, Math.max(p.horizonY, far.y));
      ctx.lineTo(far.x + farGap, Math.max(p.horizonY, far.y));
      ctx.lineTo(near.x + nearGap, near.y);
      ctx.lineTo(near.x - nearGap, near.y);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  },

  drawObstacle(entity) {
    const ctx = this.ctx;
    const image = Loader.getImage(`obstacles.${entity.type}`);
    const projection = this.getEntityProjection(entity);
    const scale = projection.scale;
    const drawW = entity.width * scale;
    const drawH = entity.height * scale;
    const x = projection.x - drawW / 2;
    const y = projection.y - drawH;
    ctx.save();
    if (entity.hit) ctx.globalAlpha = 0.55;
    this.drawEntityShadow(projection.x, projection.y, drawW, drawH, CONFIG.Shadow.alpha * Utils.clamp(entity.depth, 0.25, 1));
    if (entity.type === 'bossSight') this.drawBossSightBeam(entity, projection);
    if (image) {
      Utils.drawImageContain(ctx, image, x, y, drawW, drawH);
    } else {
      this.drawFallbackObstacle(entity, x, y, drawW, drawH);
    }
    if (entity.type === 'gate') this.drawGateGlow(entity, projection, drawW, drawH);
    if (entity.interactive) this.drawInteractiveOutline(x, y, drawW, drawH);
    ctx.restore();
  },

  drawBossSightBeam(entity, projection) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = CONFIG.UI.colors.red;
    const width = projection.laneGap * Math.max(1.3, entity.lanes.length);
    ctx.beginPath();
    ctx.moveTo(projection.x, Math.max(CONFIG.Perspective.horizonY, projection.y - 110 * projection.scale));
    ctx.lineTo(projection.x - width * 0.58, projection.y + 18 * projection.scale);
    ctx.lineTo(projection.x + width * 0.58, projection.y + 18 * projection.scale);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  drawGateGlow(entity, projection, drawW, drawH) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = entity.interactive ? 0.72 : 0.28;
    ctx.strokeStyle = CONFIG.UI.colors.green;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(projection.x, projection.y - drawH * 0.45, drawW * 0.38, drawH * 0.20, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  },

  drawInteractiveOutline(x, y, w, h) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = CONFIG.UI.colors.green;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    Utils.roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 12);
    ctx.stroke();
    ctx.restore();
  },

  drawFallbackObstacle(entity, x, y, w = entity.width, h = entity.height) {
    const ctx = this.ctx;
    if (entity.type === 'fileBox') {
      Utils.fillRoundRect(ctx, x, y + h * 0.18, w, h * 0.82, 8, '#c58a52');
      ctx.fillStyle = '#fff6df';
      ctx.fillRect(x + w * 0.18, y + h * 0.48, w * 0.64, Math.max(2, h * 0.07));
    } else if (entity.type === 'chair') {
      Utils.fillRoundRect(ctx, x + w * 0.1, y + h * 0.24, w * 0.8, h * 0.58, 10, '#6aa3c8');
      ctx.fillStyle = '#1d344a';
      ctx.fillRect(x + w * 0.22, y + h * 0.76, w * 0.1, h * 0.28);
      ctx.fillRect(x + w * 0.68, y + h * 0.76, w * 0.1, h * 0.28);
    } else if (entity.type === 'sign') {
      Utils.fillRoundRect(ctx, x, y, w, h, 10, '#ff8a3d');
      Utils.drawText(ctx, '加班', x + w / 2, y + h * 0.32, {
        font: `${Math.max(10, Math.round(14 * (entity.scale || 1)))}px Trebuchet MS, Microsoft YaHei, sans-serif`,
        color: '#ffffff',
        align: 'center'
      });
    } else {
      Utils.fillRoundRect(ctx, x, y, w, h, 12, '#ff4d4f');
      Utils.drawText(ctx, entity.label.slice(0, 2), x + w / 2, y + h / 2 - 8, {
        font: CONFIG.UI.fonts.body,
        color: '#ffffff',
        align: 'center'
      });
    }
  },

  drawDelayEvent(entity) {
    const ctx = this.ctx;
    const image = Loader.getImage('obstacles.delay');
    const projection = this.getEntityProjection(entity);
    const w = 210 * projection.scale;
    const h = 54 * projection.scale;
    ctx.save();
    this.drawEntityShadow(projection.x, projection.y, w, h, 0.18);
    Utils.fillRoundRect(ctx, projection.x - w / 2, projection.y - h, w, h, 16 * projection.scale, 'rgba(255, 138, 61, 0.88)');
    if (image) Utils.drawImageContain(ctx, image, projection.x - w / 2 + 8 * projection.scale, projection.y - h + 6 * projection.scale, 42 * projection.scale, 42 * projection.scale);
    Utils.drawText(ctx, '地铁晚点公告', projection.x + 28 * projection.scale, projection.y - h * 0.58, {
      font: `${Math.max(10, Math.round(14 * projection.scale))}px Trebuchet MS, Microsoft YaHei, sans-serif`,
      color: '#ffffff',
      align: 'center'
    });
    ctx.restore();
  },

  drawItems() {
    this.items.forEach((item) => this.drawItem(item));
  },

  drawItem(item) {
    const ctx = this.ctx;
    const image = Loader.getImage(`items.${item.type}`);
    const projection = this.getEntityProjection(item);
    const pulse = 1 + Math.sin(this.run.elapsed * 6 + item.lane) * 0.06;
    const size = item.width * projection.scale * pulse;
    const x = projection.x - size / 2;
    const y = projection.y - size * 0.95;
    ctx.save();
    this.drawEntityShadow(projection.x, projection.y, size, size, CONFIG.Shadow.itemAlpha);
    ctx.shadowColor = 'rgba(242, 201, 76, 0.65)';
    ctx.shadowBlur = 14 * projection.scale;
    if (image) {
      Utils.drawImageContain(ctx, image, x, y, size, size);
    } else {
      Utils.fillRoundRect(ctx, x, y, size, size, 12 * projection.scale, CONFIG.UI.colors.yellow);
      Utils.drawText(ctx, item.label.slice(0, 1), projection.x, projection.y - size * 0.55, {
        font: CONFIG.UI.fonts.subtitle,
        color: CONFIG.UI.colors.dark,
        align: 'center'
      });
    }
    ctx.restore();
  },

  drawEntityShadow(x, y, w, h, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#020711';
    ctx.beginPath();
    ctx.ellipse(x, y + 3, Math.max(8, w * CONFIG.Shadow.entityWidthRate), Math.max(3, h * CONFIG.Shadow.entityHeightRate), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  drawPlayer() {
    const ctx = this.ctx;
    const jumpOffset = this.getJumpOffset();
    const x = this.player.x;
    const groundY = CONFIG.Perspective.playerGroundY + this.effects.knockback * 0.35;
    const action = this.getPlayerAction();
    const frames = CONFIG.Assets.images.playerActions[action] || CONFIG.Assets.images.playerActions.run;
    const fps = this.getPlayerActionFps(action);
    const frameIndex = this.getPlayerFrameIndex(action, frames.length, fps);
    const image = Loader.getImage(`playerActions.${action}.${frameIndex}`);
    const pose = this.getPlayerPose(action, jumpOffset);
    const drawW = CONFIG.Player.drawWidth * pose.scaleX;
    const drawH = CONFIG.Player.drawHeight * pose.scaleY;
    const y = groundY - jumpOffset + pose.offsetY;
    const lean = this.getPlayerLean() + pose.rotation;
    const shadowScale = jumpOffset > 0 ? Utils.lerp(1, CONFIG.Shadow.jumpMinScale, jumpOffset / CONFIG.Player.jumpHeight) : 1;

    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = '#020711';
    ctx.beginPath();
    ctx.ellipse(x, groundY + 4, CONFIG.Shadow.playerWidth * shadowScale, CONFIG.Shadow.playerHeight * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this.drawPlayerMotionTrails(action, image, x, y, drawW, drawH, lean);

    ctx.save();
    if (this.player.invincibleTimer > 0 && Math.floor(this.player.invincibleTimer * 18) % 2 === 0) ctx.globalAlpha = 0.52;
    this.drawPlayerImage(ctx, image, x, y, drawW, drawH, lean, true);
    ctx.restore();

    if (this.effects.shield > 0) {
      ctx.save();
      ctx.globalAlpha = 0.5 + Math.sin(this.run.elapsed * 8) * 0.18;
      ctx.strokeStyle = CONFIG.UI.colors.cyan;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - drawH * 0.42, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  },

  getPlayerAction() {
    if (this.player.jumpTimer > 0) return 'jump';
    if (this.player.crouching || this.player.crouchExitTimer > 0) return 'crouch';
    if (this.player.laneMoveTimer > 0) return 'laneShift';
    return 'run';
  },

  getPlayerActionFps(action) {
    if (action === 'run') {
      const speedLift = this.level ? (this.getCurrentSpeed() - this.level.baseSpeed) * 0.028 : 0;
      return CONFIG.Player.animationFps + speedLift;
    }
    if (action === 'laneShift') return CONFIG.Player.laneShiftFps;
    if (action === 'jump') return 13;
    if (action === 'crouch') return 14;
    return CONFIG.Player.animationFps;
  },

  getPlayerFrameIndex(action, frameCount, fps) {
    if (!frameCount) return 0;
    if (action === 'jump' && this.player.jumpTimer > 0) {
      return Math.min(frameCount - 1, Math.floor(this.getJumpProgress() * frameCount));
    }
    if (action === 'crouch') {
      const holdRate = this.player.crouching
        ? Utils.clamp(this.player.crouchElapsed / Math.max(0.1, CONFIG.Player.crouchDuration), 0, 1)
        : Utils.clamp(this.player.crouchExitTimer / CONFIG.Player.crouchExitTime, 0, 1);
      return Math.min(frameCount - 1, Math.floor(holdRate * frameCount));
    }
    if (action === 'laneShift' && this.player.laneMoveTimer > 0) {
      const progress = 1 - this.player.laneMoveTimer / CONFIG.Player.laneMoveTime;
      return Math.min(frameCount - 1, Math.floor(progress * frameCount));
    }
    return Math.floor(this.player.animationTimer * Math.max(6, fps)) % frameCount;
  },

  getPlayerPose(action, jumpOffset) {
    const runFps = this.getPlayerActionFps('run');
    const runCycle = Math.sin(this.player.animationTimer * Math.PI * 2 * (runFps / 9));
    const crouchRate = this.getCrouchVisualRate();
    const landingRate = this.getLandingSquashRate();
    let scaleX = 1;
    let scaleY = Utils.lerp(1, CONFIG.Player.crouchVisualScale, crouchRate);
    let offsetY = action === 'run' ? runCycle * CONFIG.Player.runBobPixels : 0;
    let rotation = action === 'run' ? runCycle * CONFIG.Player.runShoulderTiltDeg * Math.PI / 180 : 0;
    if (action === 'jump') {
      const progress = this.getJumpProgress();
      const stretch = Math.sin(progress * Math.PI) * CONFIG.Player.jumpStretch;
      const takeoff = Math.max(0, 1 - progress * 5) * CONFIG.Player.jumpSquash;
      scaleX += takeoff - stretch * 0.35;
      scaleY += stretch - takeoff;
      rotation += Math.sin(progress * Math.PI * 2) * 4 * Math.PI / 180;
    }
    if (landingRate > 0) {
      scaleX += landingRate * 0.08;
      scaleY -= landingRate * 0.06;
      offsetY += landingRate * 3;
    }
    if (crouchRate > 0) {
      scaleX += crouchRate * 0.08;
      offsetY += crouchRate * 18;
      rotation += Math.sin(this.player.animationTimer * Math.PI * 8) * crouchRate * 1.5 * Math.PI / 180;
    }
    if (this.effects.coffee > 0 || this.effects.bike > 0 || this.effects.comboBoost > 0) {
      offsetY += Math.sin(this.player.animationTimer * Math.PI * 2 * 3.4) * 1.5;
    }
    return { scaleX, scaleY, offsetY, rotation, jumpOffset };
  },

  drawPlayerMotionTrails(action, image, x, y, drawW, drawH, lean) {
    const boosted = this.effects.coffee > 0 || this.effects.bike > 0 || this.effects.comboBoost > 0;
    const shifting = action === 'laneShift' && this.player.laneMoveDir !== 0;
    if (!boosted && !shifting) return;
    const ctx = this.ctx;
    const count = shifting ? CONFIG.Player.laneAfterImageCount : 1;
    for (let i = count; i >= 1; i -= 1) {
      const offsetX = shifting ? -this.player.laneMoveDir * i * 12 : 0;
      const offsetY = boosted ? i * 8 : 0;
      ctx.save();
      ctx.globalAlpha = shifting ? CONFIG.Player.laneAfterImageAlpha / i : CONFIG.Player.motionTrailAlpha;
      ctx.filter = 'brightness(1.25) saturate(1.2)';
      this.drawPlayerImage(ctx, image, x + offsetX, y + offsetY, drawW, drawH, lean * 0.7, false);
      ctx.restore();
    }
  },

  drawPlayerImage(ctx, image, x, y, drawW, drawH, lean, withDetails) {
    ctx.save();
    ctx.translate(x, y - drawH / 2);
    ctx.rotate(lean);
    if (image) {
      Utils.drawImageContain(ctx, image, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      Utils.fillRoundRect(ctx, -21, -30 * (drawH / CONFIG.Player.drawHeight), 42, 56 * (drawH / CONFIG.Player.drawHeight), 14, CONFIG.UI.colors.cyan);
      Utils.fillRoundRect(ctx, -14, -42 * (drawH / CONFIG.Player.drawHeight), 28, 20 * (drawH / CONFIG.Player.drawHeight), 10, '#fff6df');
    }
    if (withDetails) this.drawMaterialWobble(ctx, drawW, drawH);
    ctx.restore();
  },

  getPlayerLean() {
    if (this.player.laneMoveTimer <= 0) return 0;
    const t = 1 - this.player.laneMoveTimer / CONFIG.Player.laneMoveTime;
    const degrees = Math.sin(t * Math.PI) * CONFIG.Player.maxLeanDeg * this.player.laneMoveDir;
    return degrees * Math.PI / 180;
  },

  drawMaterialWobble(ctx, drawW, drawH) {
    if (!this.player.materialWobbleTimer || this.player.materialWobbleTimer <= 0) return;
    const progress = 1 - this.player.materialWobbleTimer / CONFIG.Player.materialWobbleTime;
    const wobble = Math.sin(progress * Math.PI * 4) * CONFIG.Player.materialWobblePixels * (1 - progress);
    ctx.save();
    ctx.globalAlpha = 0.78;
    const bagX = drawW * 0.02 + wobble;
    const bagY = -drawH * 0.12;
    Utils.fillRoundRect(ctx, bagX, bagY, 18, 22, 5, CONFIG.UI.colors.paper);
    ctx.fillStyle = 'rgba(242,201,76,0.88)';
    ctx.fillRect(bagX + 3, bagY + 4, 12, 3);
    ctx.strokeStyle = 'rgba(19,36,63,0.35)';
    ctx.strokeRect(bagX + 4, bagY + 12, 10, 2);
    ctx.restore();
  },

  drawSpeedLines() {
    if (!this.effects) return;
    const boosted = this.effects.coffee > 0 || this.effects.bike > 0 || this.effects.comboBoost > 0;
    const speedRate = this.level ? this.getCurrentSpeed() / this.level.baseSpeed : 1;
    if (!boosted && speedRate < 1.12) return;
    const ctx = this.ctx;
    const image = Loader.getImage('speedLines');
    const alpha = Utils.clamp((speedRate - 1) * 0.55, CONFIG.Road.speedLineMinAlpha, CONFIG.Road.speedLineMaxAlpha);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (image) {
      Utils.drawImageCover(ctx, image, 0, 0, CONFIG.Screen.width, CONFIG.Screen.height);
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 18; i += 1) {
        const x = (i * 37 + this.backgroundOffset * 0.8) % CONFIG.Screen.width;
        ctx.beginPath();
        ctx.moveTo(x, CONFIG.Perspective.horizonY + 40);
        ctx.lineTo(x - 34, CONFIG.Screen.height);
        ctx.stroke();
      }
    }
    ctx.restore();
  },

  drawParticles() {
    const ctx = this.ctx;
    this.particles.forEach((particle) => {
      const alpha = Utils.clamp(particle.life / particle.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  },

  drawFloatingTexts() {
    const ctx = this.ctx;
    this.floatingTexts.forEach((text) => {
      const progress = 1 - text.life / text.maxLife;
      const y = text.y - progress * text.rise;
      const alpha = Utils.clamp(text.life / text.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${text.size}px Trebuchet MS, Microsoft YaHei, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(7,17,31,0.82)';
      ctx.strokeText(text.text, text.x, y);
      ctx.fillStyle = text.color;
      ctx.fillText(text.text, text.x, y);
      ctx.restore();
    });
  },

  drawPopups() {
    const ctx = this.ctx;
    this.popups.slice(-2).forEach((popup, index) => {
      const progress = 1 - popup.life / popup.maxLife;
      const y = 104 + index * 44 - Math.min(progress * 12, 12);
      const alpha = Utils.clamp(popup.life / popup.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      Utils.fillRoundRect(ctx, 26, y, 308, 36, 16, 'rgba(7,17,31,0.78)');
      Utils.strokeRoundRect(ctx, 26, y, 308, 36, 16, popup.color, 1);
      Utils.drawText(ctx, popup.text, CONFIG.Screen.width / 2, y + 9, {
        font: CONFIG.UI.fonts.body,
        color: popup.color,
        align: 'center'
      });
      ctx.restore();
    });
  },

  drawRouteTip() {
    const sceneTipActive = this.sceneFlow && this.sceneFlow.tipTimer > 0;
    if (this.routeTipTimer <= 0 && !sceneTipActive) return;
    const ctx = this.ctx;
    const duration = sceneTipActive ? CONFIG.Road.sceneTipTime : CONFIG.Feedback.routeTipDuration;
    const timer = sceneTipActive ? this.sceneFlow.tipTimer : this.routeTipTimer;
    const text = sceneTipActive ? this.sceneFlow.tip : this.routeTip;
    const alpha = Utils.clamp(timer / duration, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha + 0.18);
    Utils.fillRoundRect(ctx, 28, CONFIG.UI.routeTipY, 304, CONFIG.UI.routeTipH, 16, 'rgba(13,25,43,0.78)');
    Utils.drawWrappedText(ctx, text, 48, CONFIG.UI.routeTipY + 10, 264, 17, {
      font: CONFIG.UI.fonts.small,
      color: CONFIG.UI.colors.ink,
      align: 'center'
    });
    ctx.restore();
  },

  drawTutorialOverlay() {
    if (!this.tutorial || !this.tutorial.active) return;
    const step = CONFIG.Tutorial[this.tutorial.index];
    if (!step) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 17, 31, 0.42)';
    ctx.fillRect(0, CONFIG.Screen.hudHeight, CONFIG.Screen.width, CONFIG.Screen.height - CONFIG.Screen.hudHeight);
    Utils.fillRoundRect(ctx, 26, 222, 308, 118, 22, 'rgba(13,25,43,0.88)');
    Utils.strokeRoundRect(ctx, 26, 222, 308, 118, 22, 'rgba(242,201,76,0.45)', 1);
    Utils.drawText(ctx, `新手提示 ${this.tutorial.index + 1}/${CONFIG.Tutorial.length}`, CONFIG.Screen.width / 2, 240, {
      font: CONFIG.UI.fonts.subtitle,
      color: CONFIG.UI.colors.yellow,
      align: 'center'
    });
    Utils.drawWrappedText(ctx, step.text, 50, 274, 260, 22, {
      font: CONFIG.UI.fonts.body,
      color: CONFIG.UI.colors.ink,
      align: 'center'
    });
    const waitRate = Utils.clamp(this.tutorial.stepTime / step.minTime, 0, 1);
    this.drawProgressBar(72, 318, 216, 5, waitRate);
    ctx.restore();
  },

  drawScreenFlash() {
    if (!this.effects || this.effects.flash <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = CONFIG.Feedback.screenFlashAlpha * (this.effects.flash / CONFIG.Feedback.bossFlashDuration);
    ctx.fillStyle = this.effects.flashColor;
    ctx.fillRect(0, 0, CONFIG.Screen.width, CONFIG.Screen.height);
    ctx.restore();
  },

  drawPauseOverlay() {
    const ctx = this.ctx;
    ctx.fillStyle = `rgba(7, 17, 31, ${CONFIG.UI.overlayAlpha})`;
    ctx.fillRect(0, 0, CONFIG.Screen.width, CONFIG.Screen.height);
    Utils.fillRoundRect(ctx, 36, 170, 288, 360, 24, 'rgba(13,25,43,0.92)');
    Utils.drawText(ctx, '暂停中', CONFIG.Screen.width / 2, 202, {
      font: '900 34px Trebuchet MS, Microsoft YaHei, sans-serif',
      color: CONFIG.UI.colors.yellow,
      align: 'center'
    });
    this.drawButton('继续', 74, 270, 212, 48, { kind: 'primary' }, () => this.resumeWithCountdown());
    this.drawButton('重新开始', 74, 332, 212, 48, { kind: 'secondary' }, () => this.startLevel(this.level.id));
    this.drawButton('关卡选择', 74, 394, 212, 48, { kind: 'secondary' }, () => { this.state = 'levelSelect'; });
    this.drawButton(this.audioEnabled ? '音效：开' : '音效：关', 74, 456, 212, 48, { kind: 'secondary' }, () => this.toggleSound());
  },

  drawCountdownOverlay() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(7, 17, 31, 0.46)';
    ctx.fillRect(0, 0, CONFIG.Screen.width, CONFIG.Screen.height);
    const scale = 1 + (CONFIG.Input.resumeCountSeconds - this.countdown.timer) * 0.2;
    ctx.save();
    ctx.translate(CONFIG.Screen.width / 2, CONFIG.Screen.height / 2);
    ctx.scale(scale, scale);
    ctx.font = '900 88px Trebuchet MS, Microsoft YaHei, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(7,17,31,0.8)';
    ctx.strokeText(String(this.countdown.value), 0, 0);
    ctx.fillStyle = CONFIG.UI.colors.yellow;
    ctx.fillText(String(this.countdown.value), 0, 0);
    ctx.restore();
  },

  drawResultOverlay() {
    if (!this.result) return;
    const ctx = this.ctx;
    ctx.fillStyle = `rgba(7, 17, 31, ${CONFIG.UI.overlayAlpha})`;
    ctx.fillRect(0, 0, CONFIG.Screen.width, CONFIG.Screen.height);
    Utils.fillRoundRect(ctx, 24, 72, 312, 590, 24, 'rgba(13,25,43,0.94)');
    Utils.strokeRoundRect(ctx, 24, 72, 312, 590, 24, this.result.victory ? 'rgba(242,201,76,0.42)' : 'rgba(255,77,79,0.42)', 1);

    Utils.drawText(ctx, this.result.victory ? '准点成功！' : '逃亡失败', CONFIG.Screen.width / 2, 98, {
      font: '900 32px Trebuchet MS, Microsoft YaHei, sans-serif',
      color: this.result.victory ? CONFIG.UI.colors.yellow : CONFIG.UI.colors.red,
      align: 'center'
    });
    if (this.result.stars === 3) {
      Utils.drawText(ctx, '准点传说', CONFIG.Screen.width / 2, 138, {
        font: CONFIG.UI.fonts.subtitle,
        color: CONFIG.UI.colors.cyan,
        align: 'center'
      });
    }
    this.drawStars(CONFIG.Screen.width / 2 - 42, 164, this.result.stars, 24, CONFIG.UI.colors.yellow);
    Utils.drawWrappedText(ctx, this.result.reason, 54, 204, 252, 21, {
      font: CONFIG.UI.fonts.body,
      color: CONFIG.UI.colors.ink,
      align: 'center'
    });

    const rows = [
      ['总分', this.result.totalScore],
      ['剩余时间', `${Math.ceil(this.result.timeLeft)} 秒`],
      ['材料完整度', `${this.result.material}%`],
      ['碰撞次数', this.result.collisions],
      ['收集道具', this.result.itemsCollected],
      ['最高连击', `x${this.result.bestCombo}`]
    ];
    rows.forEach((row, index) => {
      const y = 268 + index * 34;
      Utils.drawText(ctx, row[0], 70, y, {
        font: CONFIG.UI.fonts.body,
        color: CONFIG.UI.colors.muted
      });
      Utils.drawText(ctx, String(row[1]), 290, y, {
        font: CONFIG.UI.fonts.body,
        color: CONFIG.UI.colors.ink,
        align: 'right'
      });
    });

    const nextAvailable = this.result.victory && this.level.id < CONFIG.Storage.maxLevel;
    this.drawButton(nextAvailable ? '下一关' : '再来一局', 64, 504, 232, 46, { kind: 'primary' }, () => {
      if (nextAvailable) this.startLevel(this.level.id + 1);
      else this.startLevel(this.level.id);
    });
    this.drawButton('重新挑战', 64, 560, 110, 42, { kind: 'secondary' }, () => this.startLevel(this.level.id));
    this.drawButton('关卡选择', 186, 560, 110, 42, { kind: 'secondary' }, () => { this.state = 'levelSelect'; });
    this.drawButton('返回首页', 94, 612, 172, 38, { kind: 'ghost' }, () => this.showStartScreen());
  },

  drawButton(label, x, y, w, h, options, onClick) {
    const ctx = this.ctx;
    const kind = options && options.kind ? options.kind : 'secondary';
    const disabled = options && options.disabled;
    let fill = 'rgba(255,255,255,0.12)';
    let stroke = 'rgba(255,255,255,0.18)';
    let color = CONFIG.UI.colors.ink;
    if (kind === 'primary') {
      const gradient = ctx.createLinearGradient(x, y, x + w, y + h);
      gradient.addColorStop(0, '#ffe48a');
      gradient.addColorStop(0.55, '#ff9f43');
      gradient.addColorStop(1, '#68e0cf');
      fill = gradient;
      stroke = 'rgba(255,255,255,0.28)';
      color = CONFIG.UI.colors.dark;
    } else if (kind === 'control') {
      fill = 'rgba(13,25,43,0.54)';
      stroke = 'rgba(255,255,255,0.16)';
      color = CONFIG.UI.colors.ink;
    } else if (kind === 'interact') {
      fill = 'rgba(112,214,107,0.82)';
      stroke = 'rgba(255,255,255,0.28)';
      color = CONFIG.UI.colors.dark;
    } else if (kind === 'icon') {
      fill = 'rgba(13,25,43,0.66)';
      stroke = 'rgba(255,255,255,0.24)';
      color = CONFIG.UI.colors.yellow;
    } else if (kind === 'ghost') {
      fill = 'rgba(255,255,255,0.06)';
      stroke = 'rgba(255,255,255,0.12)';
      color = CONFIG.UI.colors.muted;
    }
    ctx.save();
    ctx.globalAlpha = disabled ? 0.45 : 1;
    Utils.fillRoundRect(ctx, x, y, w, h, CONFIG.UI.buttonRadius, fill);
    Utils.strokeRoundRect(ctx, x, y, w, h, CONFIG.UI.buttonRadius, stroke, 1);
    ctx.font = kind === 'control' || kind === 'icon' ? '900 22px Trebuchet MS, Microsoft YaHei, sans-serif' : CONFIG.UI.fonts.subtitle;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(label, x + w / 2, y + h / 2);
    ctx.restore();
    this.buttons.push({ x, y, w, h, disabled: !!disabled, onClick });
  },

  drawStars(x, y, count, size, color) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = `900 ${size}px Trebuchet MS, Microsoft YaHei, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < count ? color : 'rgba(255,255,255,0.22)';
      ctx.fillText('★', x + i * size * 1.18, y);
    }
    ctx.restore();
  }
};
