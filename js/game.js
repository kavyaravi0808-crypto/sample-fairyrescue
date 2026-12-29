/* ==========================================================================
   Fairy Rescue - Core Game Controller
   Manages the animation loop, state transitions, main menu interactions
   (Play, Instructions, Sound), level loading, canvas DPR scaling, and HUD.
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});

  class Game {
    constructor(options) {
      this.canvas = options.canvas;
      this.ui = options.ui;
      this.config = FairyRescue.CONFIG;
      this.states = FairyRescue.STATES;
      this.levelManager = FairyRescue.LevelManager;
      this.renderer = new FairyRescue.FantasyRenderer(this.canvas);
      this.audio = new FairyRescue.AudioManager();

      this.state = this.states.TITLE;
      this.isInstructionsOpen = false;
      this.currentLevel = this.levelManager.getById(1);
      this.score = 0;
      this.fairiesRescued = 0;
      this.timeLimit = 90;
      this.timeRemaining = 90;
      this.lastTickSecond = 90;
      this.timeBonusEarned = 0;
      this.maxEnergy = 0;
      this.energy = 0;
      this.switchEnergyCost = 0;
      this.victoryPending = false;
      this.victoryTimerId = null;
      this.scorePulseTimerId = null;

      // Runtime puzzle, collision feedback & fairy character state
      this.keysDown = new Set();
      this.player = null;
      this.activeGrid = null;
      this.activeFairies = [];
      this.runeSwitch = null;
      this.runeSwitches = [];
      this.movingStones = [];
      this.tempBarriers = [];
      this.exitBarrierOpened = false;
      this.rescuedOrder = [];
      this.heroHistory = [];
      this.barrierEffects = {
        ripples: [],       // Expanding impact rings at exact barrier contact point
        tileGlow: {},      // { "col,row": 0..1 } shimmer/flare intensity on touched barrier tile
        lastBumpAt: 0      // Cooldown timer for audio/spark throttling
      };
      this.rescueAnimations = []; // Bubble-pop rings, shards & floating "RESCUED!" toasts
      this.barrierUnlockEffects = []; // Traveling energy beams & "UNLOCKED!" shockwaves
      this.transitionAlpha = 0; // Smooth magical fade-in overlay on level enter
      this.hudPulseTimerId = null;
      this.dustTrail = FairyRescue.FairySprite && FairyRescue.FairySprite.Trail
        ? new FairyRescue.FairySprite.Trail(84)
        : null;
      this.dustEmitTimer = 0;

      this.elapsedTime = 0;
      this.lastTimestamp = 0;
      this.rafId = null;
      this.bannerTimerId = null;

      this._onResize = this._handleResize.bind(this);
      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onKeyUp = this._handleKeyUp.bind(this);
      this._onBlur = this._clearInputs.bind(this);
      this._onVisibilityChange = () => {
        if (document.hidden) this._clearInputs();
      };
      this._loop = this._loop.bind(this);
    }

    init() {
      this._handleResize();
      this._bindEvents();
      this._syncSoundUi();
      this._syncHud();
      this._setStatus("Main Menu · Click Play to enter Level 1");
      this.startLoop();
    }

    _bindEvents() {
      window.addEventListener("resize", this._onResize);
      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);
      window.addEventListener("blur", this._onBlur);
      document.addEventListener("visibilitychange", this._onVisibilityChange);

      // Play button -> always start and display Level 1
      if (this.ui.btnPlay) {
        this.ui.btnPlay.addEventListener("click", () => {
          this.startGame(1);
        });
      }

      // Instructions button -> open guide modal
      if (this.ui.btnInstructions) {
        this.ui.btnInstructions.addEventListener("click", () => {
          this.audio.playClick();
          this.openInstructions();
        });
      }

      // Close Instructions button
      if (this.ui.btnCloseInstructions) {
        this.ui.btnCloseInstructions.addEventListener("click", () => {
          this.audio.playClick();
          this.closeInstructions();
        });
      }

      // Level Complete / Victory actions
      if (this.ui.btnNextLevel) {
        this.ui.btnNextLevel.addEventListener("click", () => {
          this.audio.playClick();
          this.goToNextLevel();
        });
      }
      if (this.ui.btnPlayAgain) {
        this.ui.btnPlayAgain.addEventListener("click", () => {
          this.audio.playClick();
          this.startGame(this.currentLevel.id);
        });
      }
      if (this.ui.btnCompleteMenu) {
        this.ui.btnCompleteMenu.addEventListener("click", () => {
          this.audio.playClick();
          this.returnToTitle();
        });
      }

      // Time's Up / Game Over actions
      if (this.ui.btnRetry) {
        this.ui.btnRetry.addEventListener("click", () => {
          this.audio.playClick();
          this.startGame(this.currentLevel.id);
        });
      }
      if (this.ui.btnGameOverMenu) {
        this.ui.btnGameOverMenu.addEventListener("click", () => {
          this.audio.playClick();
          this.returnToTitle();
        });
      }

      // Clicking backdrop outside instructions card closes modal
      if (this.ui.instructionsOverlay) {
        this.ui.instructionsOverlay.addEventListener("click", (event) => {
          if (event.target === this.ui.instructionsOverlay) {
            this.audio.playClick();
            this.closeInstructions();
          }
        });
      }

      // Sound toggle buttons (Main Menu + In-Game HUD)
      if (this.ui.btnSound) {
        this.ui.btnSound.addEventListener("click", () => this.toggleSound());
      }
      if (this.ui.btnHudSound) {
        this.ui.btnHudSound.addEventListener("click", () => this.toggleSound());
      }

      // Return to Main Menu button
      if (this.ui.btnMenu) {
        this.ui.btnMenu.addEventListener("click", () => {
          this.audio.playClick();
          this.returnToTitle();
        });
      }

      // Soft magical hover chime for menu and end-screen buttons
      const hoverTargets = [
        this.ui.btnPlay,
        this.ui.btnInstructions,
        this.ui.btnSound,
        this.ui.btnCloseInstructions,
        this.ui.btnNextLevel,
        this.ui.btnPlayAgain,
        this.ui.btnCompleteMenu,
        this.ui.btnRetry,
        this.ui.btnGameOverMenu
      ].filter(Boolean);

      hoverTargets.forEach((btn) => {
        btn.addEventListener("mouseenter", () => {
          this.audio.playHover();
        });
      });
    }

    _handleResize() {
      // Keep logical coordinate space fixed at 960x540 with crisp DPR scaling
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.renderer.resize(this.config.CANVAS_WIDTH, this.config.CANVAS_HEIGHT, dpr);
    }

    _handleKeyDown(event) {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) {
        if (this.state === this.states.PLAYING) {
          event.preventDefault();
        }
        this.keysDown.add(key);
        this._syncActiveKeyIndicators();
        return;
      }

      if (event.key === "Escape") {
        if (this.isInstructionsOpen) {
          this.audio.playClick();
          this.closeInstructions();
        } else if (
          this.state === this.states.PLAYING ||
          this.state === this.states.LEVEL_COMPLETE ||
          this.state === this.states.GAME_OVER
        ) {
          this.audio.playClick();
          this.returnToTitle();
        }
        return;
      }

      if (this.state === this.states.LEVEL_COMPLETE && event.key === "Enter") {
        const nextLevel = this.levelManager.getNext(this.currentLevel.id);
        if (nextLevel) {
          this.goToNextLevel();
        } else {
          this.startGame(this.currentLevel.id);
        }
        return;
      }

      if (this.state === this.states.GAME_OVER && event.key === "Enter") {
        this.startGame(this.currentLevel.id);
        return;
      }

      if (this.state === this.states.PLAYING && (key === "e" || event.code === "Space")) {
        event.preventDefault();
        this._tryInteractNearbySwitch();
        return;
      }

      if (this.state === this.states.PLAYING && key === "r") {
        this.audio.playClick();
        this.startGame(this.currentLevel.id);
        return;
      }

      if (this.state === this.states.TITLE && !this.isInstructionsOpen) {
        if (event.key === "Enter") {
          this.startGame(1);
        }
        return;
      }

      if (this.state === this.states.PLAYING && (event.key === "1" || event.key === "2" || event.key === "3")) {
        this.selectLevel(Number(event.key), true);
      }
    }

    _handleKeyUp(event) {
      this.keysDown.delete(event.key.toLowerCase());
      this._syncActiveKeyIndicators();
    }

    _clearInputs() {
      this.keysDown.clear();
      this._syncActiveKeyIndicators();
    }

    _getInputVector() {
      const up = this.keysDown.has("arrowup") || this.keysDown.has("w");
      const down = this.keysDown.has("arrowdown") || this.keysDown.has("s");
      const left = this.keysDown.has("arrowleft") || this.keysDown.has("a");
      const right = this.keysDown.has("arrowright") || this.keysDown.has("d");

      let ix = (right ? 1 : 0) - (left ? 1 : 0);
      let iy = (down ? 1 : 0) - (up ? 1 : 0);

      if (ix !== 0 && iy !== 0) {
        const inv = 1 / Math.SQRT2;
        ix *= inv;
        iy *= inv;
      }

      return { ix, iy, up, down, left, right };
    }

    _syncActiveKeyIndicators() {
      if (!this.ui.directionPills || !this.ui.directionPills.length) return;
      const { up, down, left, right } = this._getInputVector();
      const active = { up, down, left, right };
      this.ui.directionPills.forEach((pill) => {
        const dir = pill.getAttribute("data-dir");
        pill.classList.toggle("is-pressed", Boolean(active[dir]));
      });
    }

    openInstructions() {
      this.isInstructionsOpen = true;
      if (this.ui.instructionsOverlay) {
        this.ui.instructionsOverlay.classList.remove("is-hidden");
      }
      if (this.ui.btnCloseInstructions) {
        this.ui.btnCloseInstructions.focus();
      }
      this._setStatus("Instructions · Press Esc or Back to Menu to return");
    }

    closeInstructions() {
      this.isInstructionsOpen = false;
      if (this.ui.instructionsOverlay) {
        this.ui.instructionsOverlay.classList.add("is-hidden");
      }
      if (this.ui.btnInstructions) {
        this.ui.btnInstructions.focus();
      }
      this._setStatus("Main Menu · Click Play to enter Level 1");
    }

    toggleSound() {
      const enabled = this.audio.toggle();
      this._syncSoundUi();
      const label = enabled ? "Sound turned On" : "Sound turned Off";
      this._setStatus(
        this.state === this.states.TITLE
          ? `${label} · Click Play to enter Level 1`
          : `${label} · Level ${this.currentLevel.id}: ${this.currentLevel.name}`
      );
    }

    _syncSoundUi() {
      const enabled = this.audio.isEnabled();
      const icon = enabled ? "🔊" : "🔇";

      if (this.ui.btnSound) {
        this.ui.btnSound.setAttribute("aria-pressed", String(enabled));
        this.ui.btnSound.classList.toggle("is-muted", !enabled);
      }
      if (this.ui.soundIcon) {
        this.ui.soundIcon.textContent = icon;
      }
      if (this.ui.soundLabel) {
        this.ui.soundLabel.textContent = enabled ? "Sound: On" : "Sound: Off";
      }

      if (this.ui.btnHudSound) {
        this.ui.btnHudSound.setAttribute("aria-pressed", String(enabled));
        this.ui.btnHudSound.classList.toggle("is-muted", !enabled);
      }
      if (this.ui.hudSoundIcon) {
        this.ui.hudSoundIcon.textContent = icon;
      }
      if (this.ui.hudSoundLabel) {
        this.ui.hudSoundLabel.textContent = enabled ? "On" : "Off";
      }
    }

    selectLevel(levelId, showBanner) {
      const level = this.levelManager.getById(levelId);
      if (!level) return;

      this._clearVictoryTimer();
      this.currentLevel = level;
      this.fairiesRescued = 0;
      this.exitBarrierOpened = false;
      this.victoryPending = false;
      this.timeBonusEarned = 0;
      this.timeLimit = typeof level.timeLimit === "number" ? level.timeLimit : 0;
      this.timeRemaining = this.timeLimit;
      this.lastTickSecond = Math.ceil(this.timeRemaining);
      if (level.energyConfig) {
        this.maxEnergy = level.energyConfig.maxEnergy || 100;
        this.energy = this.maxEnergy;
        this.switchEnergyCost = level.energyConfig.switchCost || 40;
      } else {
        this.maxEnergy = 0;
        this.energy = 0;
        this.switchEnergyCost = 0;
      }
      this.rescuedOrder = [];
      this.heroHistory = [];
      this.barrierEffects = {
        ripples: [],
        tileGlow: {},
        lastBumpAt: 0
      };
      this.rescueAnimations = [];
      this.barrierUnlockEffects = [];
      this.transitionAlpha = 0.72; // Smooth magical fade-in when entering any level
      this._clearInputs();
      this._initLevelRuntime(level);
      if (this.dustTrail) {
        this.dustTrail.clear();
      }
      if (this.audio && this.state === this.states.PLAYING) {
        this.audio.startAmbient(level.id === 2 ? "cave" : "forest");
      }

      this._syncHud();

      if (showBanner) {
        this._showLevelBanner(level);
      }

      if (level.id === 1 && level.runeSwitch) {
        this._setStatus(`Unlock the Rune Switch & rescue all ${level.fairyTarget} fairies before ${this._formatTime(this.timeLimit)} runs out!`);
      } else if (!level.maze) {
        this._setStatus(`Level ${level.id}: ${level.name} preview — Press 1 or Menu to replay Level 1`);
      } else {
        this._setStatus(`Level ${level.id} of ${this.levelManager.getCount()} · ${level.name}`);
      }
    }

    goToNextLevel() {
      const next = this.levelManager.getNext(this.currentLevel.id);
      if (!next) {
        this.returnToTitle();
        return;
      }
      this.state = this.states.PLAYING;
      if (this.ui.completeOverlay) {
        this.ui.completeOverlay.classList.add("is-hidden");
      }
      if (this.ui.gameOverOverlay) {
        this.ui.gameOverOverlay.classList.add("is-hidden");
      }
      if (this.ui.titleOverlay) {
        this.ui.titleOverlay.classList.add("is-hidden");
      }
      if (this.ui.gameHud) {
        this.ui.gameHud.classList.remove("is-hidden");
      }
      if (this.ui.controlsHud) {
        this.ui.controlsHud.classList.toggle("is-hidden", !next.maze);
      }
      this.audio.playStartGame();
      this.selectLevel(next.id, true);
      this.canvas.focus();
    }

    _clearVictoryTimer() {
      if (this.victoryTimerId) {
        clearTimeout(this.victoryTimerId);
        this.victoryTimerId = null;
      }
    }

    _formatTime(seconds) {
      const clamped = Math.max(0, Math.ceil(seconds));
      const mins = Math.floor(clamped / 60);
      const secs = clamped % 60;
      return `${mins}:${String(secs).padStart(2, "0")}`;
    }

    _addScore(points) {
      if (!points) return;
      this.score += points;
      this._syncHud();
      const pill = this.ui.hudScorePill;
      if (pill) {
        pill.classList.remove("is-updated");
        void pill.offsetWidth;
        pill.classList.add("is-updated");
        if (this.scorePulseTimerId) {
          clearTimeout(this.scorePulseTimerId);
        }
        this.scorePulseTimerId = window.setTimeout(() => {
          pill.classList.remove("is-updated");
          this.scorePulseTimerId = null;
        }, 400);
      }
    }

    _updateTimer(dt) {
      if (this.victoryPending || this.state !== this.states.PLAYING) return;
      if (!this.currentLevel || !this.currentLevel.timeLimit) return;

      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      const wholeSec = Math.ceil(this.timeRemaining);

      if (wholeSec !== this.lastTickSecond) {
        this.lastTickSecond = wholeSec;
        if (wholeSec <= 5 && wholeSec > 0) {
          this.audio.playTimerTick(wholeSec <= 3);
        }
        this._syncTimerHud();
      }

      if (this.timeRemaining <= 0) {
        this.triggerTimeUp();
      }
    }

    _syncTimerHud() {
      const hasTimer = this.timeLimit > 0;
      const wholeSec = Math.ceil(this.timeRemaining);
      if (this.ui.hudTimer) {
        this.ui.hudTimer.textContent = hasTimer ? this._formatTime(wholeSec) : "—";
      }
      if (this.ui.hudTimerPill) {
        this.ui.hudTimerPill.classList.toggle("is-warning", hasTimer && wholeSec > 10 && wholeSec <= 25);
        this.ui.hudTimerPill.classList.toggle("is-danger", hasTimer && wholeSec > 0 && wholeSec <= 10);
      }
    }

    triggerTimeUp() {
      if (this.state !== this.states.PLAYING || this.victoryPending) return;
      this._clearVictoryTimer();
      this.timeRemaining = 0;
      this.state = this.states.GAME_OVER;
      this._clearInputs();
      this._syncHud();
      this.audio.playTimeUp();

      if (this.ui.gameOverFairies) {
        this.ui.gameOverFairies.textContent = `${this.fairiesRescued} / ${this.activeFairies.length}`;
      }
      if (this.ui.gameOverScore) {
        this.ui.gameOverScore.textContent = String(this.score);
      }
      if (this.ui.gameOverOverlay) {
        this.ui.gameOverOverlay.classList.remove("is-hidden");
      }
      this._setStatus(`Time's Up on Level ${this.currentLevel.id}! Rescued ${this.fairiesRescued} / ${this.activeFairies.length} fairies — press Restart to retry!`);
    }

    _initLevelRuntime(level) {
      // Deep-clone grid so unlocking barriers never mutates base level data
      this.activeGrid = level.maze
        ? level.maze.grid.map((row) => row.slice())
        : null;

      this.activeFairies = (level.fairies || []).map((f) => ({
        ...f,
        palette: f.palette ? { ...f.palette } : null,
        rescued: false,
        state: "trapped",
        rescuePop: 0,
        rescuedAt: null,
        vx: 0,
        vy: 0
      }));

      if (level.runeSwitches && level.runeSwitches.length) {
        this.runeSwitches = level.runeSwitches.map((sw) => ({
          ...sw,
          targetBarrier: sw.targetBarrier ? { ...sw.targetBarrier } : null,
          activated: false
        }));
        this.runeSwitch = this.runeSwitches[0];
      } else if (level.runeSwitch) {
        this.runeSwitch = {
          ...level.runeSwitch,
          targetBarrier: level.runeSwitch.targetBarrier
            ? { ...level.runeSwitch.targetBarrier }
            : null,
          activated: false
        };
        this.runeSwitches = [this.runeSwitch];
      } else {
        this.runeSwitch = null;
        this.runeSwitches = [];
      }

      if (level.playerStart) {
        this.player = {
          ...level.playerStart,
          palette: { ...level.playerStart.palette },
          vx: 0,
          vy: 0,
          bumpGlow: 0,
          bumpColor: "#67e8f9"
        };
        this.heroHistory = [{ x: this.player.x, y: this.player.y }];
      } else {
        this.player = null;
      }

      this.movingStones = (level.movingStones || []).map((st) => ({
        ...st,
        x: st.fromX,
        y: st.fromY
      }));
      this.tempBarriers = (level.tempBarriers || []).map((tb) => ({
        ...tb,
        active: false,
        warning: false,
        progress: 0
      }));
    }

    /**
     * Precise circle-vs-AABB collision inspection against maze tiles & outer boundaries.
     * Distinguishes magical barriers (tile 4 = Exit Seal, tile 5 = Rune Gate) and
     * computes exact contact point + surface normal for visual feedback.
     */
    _updateDynamicObstacles() {
      const t = this.elapsedTime;

      // 1. Move patrolling magical stones smoothly back and forth
      for (let i = 0; i < this.movingStones.length; i++) {
        const st = this.movingStones[i];
        const s = 0.5 + 0.5 * Math.sin(t * st.speed * Math.PI + (st.phase || 0));
        st.x = st.fromX + (st.toX - st.fromX) * s;
        st.y = st.fromY + (st.toY - st.fromY) * s;
      }

      // 2. Cycle temporary barriers between OPEN (passable) and ACTIVE (blocked)
      for (let i = 0; i < this.tempBarriers.length; i++) {
        const tb = this.tempBarriers[i];
        const cycle = tb.openDuration + tb.closedDuration;
        const pos = (t + (tb.phase || 0)) % cycle;
        tb.active = pos >= tb.openDuration;
        if (tb.active) {
          tb.progress = (pos - tb.openDuration) / tb.closedDuration;
          tb.warning = tb.closedDuration - (pos - tb.openDuration) < 0.65;
        } else {
          tb.progress = pos / tb.openDuration;
          tb.warning = tb.openDuration - pos < 0.65;
        }
      }
    }

    _checkDynamicObstacleCollisions() {
      if (!this.player) return;
      const pr = this.player.radius || 12;

      // Check Moving Magical Stones -> gentle safe knockback + glow
      for (let i = 0; i < this.movingStones.length; i++) {
        const st = this.movingStones[i];
        const dx = this.player.x - st.x;
        const dy = this.player.y - st.y;
        const dist = Math.hypot(dx, dy);
        const minDist = pr + st.radius;
        if (dist < minDist) {
          const nx = dist > 0.001 ? dx / dist : 1;
          const ny = dist > 0.001 ? dy / dist : 0;
          const push = (minDist - dist) + 2;
          const maze = this.currentLevel && this.currentLevel.maze;
          if (!this._inspectCollision(maze, this.player.x + nx * push, this.player.y + ny * push, pr).blocked) {
            this.player.x += nx * push;
            this.player.y += ny * push;
          }
          this.player.vx *= -0.35;
          this.player.vy *= -0.35;
          this.player.bumpGlow = 1.0;
          this.player.bumpColor = st.color || "#818cf8";
          if (this.elapsedTime - this.barrierEffects.lastBumpAt >= 0.28) {
            this.barrierEffects.lastBumpAt = this.elapsedTime;
            this.barrierEffects.ripples.push({
              x: st.x + nx * st.radius,
              y: st.y + ny * st.radius,
              radius: 5,
              maxRadius: 30,
              life: 0.36,
              maxLife: 0.36,
              color: st.color || "#818cf8"
            });
            this.audio.playBarrierBump(false);
            this._setStatus("Watch the moving magical stone and glide past safely!");
          }
        }
      }
    }

    _inspectCollision(maze, x, y, radius) {
      if (!maze) {
        const out =
          x - radius < 0 ||
          x + radius > this.config.CANVAS_WIDTH ||
          y - radius < 0 ||
          y + radius > this.config.CANVAS_HEIGHT;
        return { blocked: out, isBarrier: false, tile: out ? 1 : 0 };
      }

      const grid = this.activeGrid || maze.grid;
      const ts = maze.tileSize;
      const minX = maze.offsetX + radius;
      const maxX = maze.offsetX + maze.cols * ts - radius;
      const minY = maze.offsetY + radius;
      const maxY = maze.offsetY + maze.rows * ts - radius;

      if (x < minX || x > maxX || y < minY || y > maxY) {
        return { blocked: true, isBarrier: false, tile: 1 };
      }

      const minCol = Math.max(0, Math.floor((x - radius - maze.offsetX) / ts));
      const maxCol = Math.min(maze.cols - 1, Math.floor((x + radius - maze.offsetX) / ts));
      const minRow = Math.max(0, Math.floor((y - radius - maze.offsetY) / ts));
      const maxRow = Math.min(maze.rows - 1, Math.floor((y + radius - maze.offsetY) / ts));

      let solidHit = null;

      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          const tile = grid[r][c];
          if (tile === 0) continue;

          const rx = maze.offsetX + c * ts;
          const ry = maze.offsetY + r * ts;
          const closestX = Math.max(rx, Math.min(x, rx + ts));
          const closestY = Math.max(ry, Math.min(y, ry + ts));
          const dx = x - closestX;
          const dy = y - closestY;
          const distSq = dx * dx + dy * dy;

          if (distSq < radius * radius) {
            const dist = Math.sqrt(distSq) || 0.001;
            const info = {
              blocked: true,
              tile,
              col: c,
              row: r,
              isBarrier: tile === 4 || tile === 5 || tile === 6,
              contactX: closestX,
              contactY: closestY,
              nx: dx / dist,
              ny: dy / dist
            };
            // Prioritize reporting magical barrier contact for responsive visual feedback
            if (info.isBarrier) {
              return info;
            }
            if (!solidHit) {
              solidHit = info;
            }
          }
        }
      }

      // Check active Temporary Barriers (tile-sized energy gates)
      const halfTs = ts * 0.44;
      for (let i = 0; i < this.tempBarriers.length; i++) {
        const tb = this.tempBarriers[i];
        if (!tb.active) continue;
        const rx = tb.x - halfTs;
        const ry = tb.y - halfTs;
        const closestX = Math.max(rx, Math.min(x, rx + halfTs * 2));
        const closestY = Math.max(ry, Math.min(y, ry + halfTs * 2));
        const dx = x - closestX;
        const dy = y - closestY;
        const distSq = dx * dx + dy * dy;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq) || 0.001;
          return {
            blocked: true,
            tile: 7,
            col: tb.col,
            row: tb.row,
            isBarrier: true,
            contactX: closestX,
            contactY: closestY,
            nx: dx / dist,
            ny: dy / dist
          };
        }
      }

      return solidHit || { blocked: false, isBarrier: false, tile: 0 };
    }

    _isPositionWalkable(maze, x, y, radius) {
      return !this._inspectCollision(maze, x, y, radius).blocked;
    }

    _triggerBarrierFeedback(hit) {
      if (!hit || !hit.isBarrier) return;
      const isExitSeal = hit.tile === 4;
      const isAmethyst = hit.tile === 6;
      const color = isExitSeal ? "#f0abfc" : isAmethyst ? "#e879f9" : "#67e8f9";
      const key = `${hit.col},${hit.row}`;

      // Keep the barrier shield flaring while touched
      this.barrierEffects.tileGlow[key] = 1.0;

      // Highlight the Hero Fairy with a matching magical rim glow
      if (this.player) {
        this.player.bumpGlow = 1.0;
        this.player.bumpColor = color;
      }

      // Throttle ripple waves, spark bursts, chime & status message so holding a key feels smooth
      const now = this.elapsedTime;
      if (now - this.barrierEffects.lastBumpAt < 0.24) return;
      this.barrierEffects.lastBumpAt = now;

      this.barrierEffects.ripples.push({
        x: hit.contactX,
        y: hit.contactY,
        radius: 5,
        maxRadius: 34,
        life: 0.42,
        maxLife: 0.42,
        color
      });

      if (this.dustTrail) {
        this.dustTrail.emit(hit.contactX, hit.contactY, color, 6);
      }

      this.audio.playBarrierBump(isExitSeal);

      if (isExitSeal) {
        const remaining = Math.max(0, this.activeFairies.length - this.fairiesRescued);
        this._setStatus(`Exit Seal Blocked — Rescue ${remaining} more ${remaining === 1 ? "fairy" : "fairies"} to break the seal!`);
      } else {
        this._setStatus("Crystal Barrier Blocked — Step on the glowing Rune Switch to unlock it!");
      }
    }

    _updateBarrierEffects(dt) {
      // Smoothly decay tile glow intensity
      const keys = Object.keys(this.barrierEffects.tileGlow);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        this.barrierEffects.tileGlow[k] = Math.max(0, this.barrierEffects.tileGlow[k] - dt * 2.8);
        if (this.barrierEffects.tileGlow[k] <= 0.01) {
          delete this.barrierEffects.tileGlow[k];
        }
      }

      // Expand & fade contact ripple rings
      for (let i = this.barrierEffects.ripples.length - 1; i >= 0; i--) {
        const rip = this.barrierEffects.ripples[i];
        rip.life -= dt;
        if (rip.life <= 0) {
          this.barrierEffects.ripples.splice(i, 1);
          continue;
        }
        const progress = 1 - rip.life / rip.maxLife;
        rip.radius = 5 + (rip.maxRadius - 5) * progress;
      }

      // Fade Hero Fairy barrier-touch glow
      if (this.player && this.player.bumpGlow > 0) {
        this.player.bumpGlow = Math.max(0, this.player.bumpGlow - dt * 3.0);
      }

      if (this.transitionAlpha > 0) {
        this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 1.4);
      }

      // Decay switch-to-barrier unlock beam & shockwave animations
      for (let i = this.barrierUnlockEffects.length - 1; i >= 0; i--) {
        const eff = this.barrierUnlockEffects[i];
        eff.life -= dt;
        if (eff.life <= 0) {
          this.barrierUnlockEffects.splice(i, 1);
        }
      }
    }

    _clampToBounds(maze, x, y, radius) {
      const minX = (maze ? maze.offsetX : 0) + radius;
      const maxX = (maze ? maze.offsetX + maze.cols * maze.tileSize : this.config.CANVAS_WIDTH) - radius;
      const minY = (maze ? maze.offsetY : 0) + radius;
      const maxY = (maze ? maze.offsetY + maze.rows * maze.tileSize : this.config.CANVAS_HEIGHT) - radius;
      return {
        x: Math.max(minX, Math.min(maxX, x)),
        y: Math.max(minY, Math.min(maxY, y))
      };
    }

    _tryCornerSlide(maze, axis, step, radius) {
      // Gently nudge perpendicular toward the closest open corridor when turning tight corners
      const maxNudge = 8;
      const increments = [2, 4, 6, maxNudge];
      for (let i = 0; i < increments.length; i++) {
        const n = increments[i];
        if (axis === "x") {
          if (this._isPositionWalkable(maze, this.player.x + step, this.player.y - n, radius)) {
            this.player.y -= Math.min(n, Math.abs(step) * 0.9 + 0.6);
            return true;
          }
          if (this._isPositionWalkable(maze, this.player.x + step, this.player.y + n, radius)) {
            this.player.y += Math.min(n, Math.abs(step) * 0.9 + 0.6);
            return true;
          }
        } else {
          if (this._isPositionWalkable(maze, this.player.x - n, this.player.y + step, radius)) {
            this.player.x -= Math.min(n, Math.abs(step) * 0.9 + 0.6);
            return true;
          }
          if (this._isPositionWalkable(maze, this.player.x + n, this.player.y + step, radius)) {
            this.player.x += Math.min(n, Math.abs(step) * 0.9 + 0.6);
            return true;
          }
        }
      }
      return false;
    }

    _updatePlayer(dt) {
      if (!this.player || !this.currentLevel || !this.currentLevel.maze) return;

      const { ix, iy } = this._getInputVector();
      const speed = this.player.speed || 162;
      const targetVx = ix * speed;
      const targetVy = iy * speed;

      // Crisp acceleration when steering, silky glide stop when keys release
      const hasInput = ix !== 0 || iy !== 0;
      const blend = Math.min(1, dt * (hasInput ? 18 : 15));
      this.player.vx += (targetVx - this.player.vx) * blend;
      this.player.vy += (targetVy - this.player.vy) * blend;
      if (!hasInput && Math.hypot(this.player.vx, this.player.vy) < 1.5) {
        this.player.vx = 0;
        this.player.vy = 0;
      }

      const maze = this.currentLevel.maze;
      const r = this.player.radius || 12;

      // Sub-step movement so fast frames never tunnel past maze walls
      const steps = Math.max(1, Math.ceil((Math.max(Math.abs(this.player.vx), Math.abs(this.player.vy)) * dt) / 4));
      const stepDt = dt / steps;

      for (let s = 0; s < steps; s++) {
        const dx = this.player.vx * stepDt;
        const dy = this.player.vy * stepDt;

        if (dx !== 0) {
          const hitX = this._inspectCollision(maze, this.player.x + dx, this.player.y, r);
          if (!hitX.blocked) {
            this.player.x += dx;
          } else if (hitX.isBarrier) {
            // Stop cleanly flush against the magical barrier face + glow feedback
            this.player.vx = 0;
            this._triggerBarrierFeedback(hitX);
          } else if (Math.abs(iy) < 0.1 && this._tryCornerSlide(maze, "x", dx, r)) {
            if (!this._inspectCollision(maze, this.player.x + dx, this.player.y, r).blocked) {
              this.player.x += dx;
            }
          } else {
            this.player.vx = 0;
          }
        }

        if (dy !== 0) {
          const hitY = this._inspectCollision(maze, this.player.x, this.player.y + dy, r);
          if (!hitY.blocked) {
            this.player.y += dy;
          } else if (hitY.isBarrier) {
            // Stop cleanly flush against the magical barrier face + glow feedback
            this.player.vy = 0;
            this._triggerBarrierFeedback(hitY);
          } else if (Math.abs(ix) < 0.1 && this._tryCornerSlide(maze, "y", dy, r)) {
            if (!this._inspectCollision(maze, this.player.x, this.player.y + dy, r).blocked) {
              this.player.y += dy;
            }
          } else {
            this.player.vy = 0;
          }
        }
      }

      // Final strict boundary clamp guarantee
      const clamped = this._clampToBounds(maze, this.player.x, this.player.y, r);
      this.player.x = clamped.x;
      this.player.y = clamped.y;

      // Record breadcrumb history for smooth fairy follow chain
      if (this.heroHistory.length === 0) {
        this.heroHistory.push({ x: this.player.x, y: this.player.y });
      } else {
        const head = this.heroHistory[0];
        if (Math.hypot(this.player.x - head.x, this.player.y - head.y) >= 4) {
          this.heroHistory.unshift({ x: this.player.x, y: this.player.y });
          if (this.heroHistory.length > 90) {
            this.heroHistory.pop();
          }
        }
      }

      // Check puzzle interactions & moving stone collisions
      this._checkDynamicObstacleCollisions();
      this._checkPuzzleInteractions(dt);

      // Emit glowing fairy-dust trail while gliding (and soft idle sparkles)
      if (this.dustTrail) {
        const moving = Math.hypot(this.player.vx, this.player.vy) > 12;
        this.dustEmitTimer += dt;
        const interval = moving ? 0.042 : 0.22;
        if (this.dustEmitTimer >= interval) {
          this.dustEmitTimer = 0;
          const color = moving ? "#ffe680" : "#8ef9ff";
          this.dustTrail.emit(this.player.x, this.player.y + 4, color, moving ? 2 : 1);
        }
        this.dustTrail.update(dt);
      }
    }

    _checkPuzzleInteractions(dt) {
      if (!this.player || !this.currentLevel) return;

      // 1. Rune Pressure Switches -> auto-activate (Level 1) or press E/Space (Level 2)
      for (let i = 0; i < this.runeSwitches.length; i++) {
        const sw = this.runeSwitches[i];
        if (!sw || sw.activated) continue;
        const dist = Math.hypot(this.player.x - sw.x, this.player.y - sw.y);
        if (sw.requiresInteract) {
          const wasInRange = Boolean(sw.inRange);
          sw.inRange = dist <= 40;
          if (sw.inRange && !wasInRange) {
            const label = sw.id === "amethyst" ? "Amethyst Switch" : "Blue Switch";
            this._setStatus(`Near ${label} — Press [E] or [Space] to activate!`);
          }
        } else if (dist <= 24) {
          this._activateSwitch(sw);
        }
      }

      // 2. Rescue trapped fairies on contact
      for (let i = 0; i < this.activeFairies.length; i++) {
        const fairy = this.activeFairies[i];
        if (fairy.rescued || fairy.state !== "trapped") continue;
        const dist = Math.hypot(this.player.x - fairy.x, this.player.y - fairy.y);
        if (dist <= 30) {
          this._rescueFairy(fairy);
        }
      }

      // 3. Smoothly glide rescued fairies in a magical chain behind the Hero Fairy
      this.rescuedOrder.forEach((fairy, idx) => {
        const historyIdx = Math.min(this.heroHistory.length - 1, (idx + 1) * 7);
        const target = this.heroHistory[historyIdx] || { x: this.player.x, y: this.player.y };
        const prevX = fairy.x;
        const prevY = fairy.y;
        const followRate = Math.min(1, dt * 8.5);
        fairy.x += (target.x - fairy.x) * followRate;
        fairy.y += (target.y - fairy.y) * followRate;
        fairy.vx = (fairy.x - prevX) / Math.max(dt, 0.001);
        fairy.vy = (fairy.y - prevY) / Math.max(dt, 0.001);
      });

      // 4. Exit Rescue Portal completion once all fairies are rescued
      const goal = this.currentLevel.goal;
      if (this.exitBarrierOpened && goal) {
        const distToGoal = Math.hypot(this.player.x - goal.x, this.player.y - goal.y);
        if (distToGoal <= 28) {
          this.completeLevel();
        }
      }
    }

    _tryInteractNearbySwitch() {
      if (!this.player || !this.runeSwitches.length) return false;
      for (let i = 0; i < this.runeSwitches.length; i++) {
        const sw = this.runeSwitches[i];
        if (!sw || sw.activated) continue;
        const dist = Math.hypot(this.player.x - sw.x, this.player.y - sw.y);
        if (dist <= 40) {
          this.audio.playInteraction();
          this._activateSwitch(sw);
          return true;
        }
      }
      return false;
    }

    _activateSwitch(sw) {
      if (!sw || sw.activated) return false;

      // Enforce limited magical energy resource when configured on the level
      if (this.maxEnergy > 0 && this.switchEnergyCost > 0) {
        if (this.energy < this.switchEnergyCost) {
          this.audio.playBarrierBump(true);
          this._setStatus(`Not enough Magical Energy (${this.energy}/${this.switchEnergyCost} needed)! Press [R] to restart.`);
          return false;
        }
        this.energy = Math.max(0, this.energy - this.switchEnergyCost);
        this._syncEnergyHud();
      }

      sw.activated = true;
      sw.inRange = false;
      const swPoints = (this.currentLevel.scoreConfig && this.currentLevel.scoreConfig.switchPoints) || 50;
      this._addScore(swPoints);
      const tb = sw.targetBarrier;
      const burstColor = sw.color || "#67e8f9";
      if (tb && this.activeGrid) {
        this.activeGrid[tb.row][tb.col] = 0;
        if (this.dustTrail) {
          this.dustTrail.emit(tb.x, tb.y, burstColor, 18);
        }
        this.barrierUnlockEffects.push({
          fromX: sw.x,
          fromY: sw.y,
          toX: tb.x,
          toY: tb.y,
          color: burstColor,
          label: sw.id === "amethyst" ? "AMETHYST UNLOCKED!" : "BARRIER UNLOCKED!",
          life: 1.35,
          maxLife: 1.35
        });
      }
      if (this.dustTrail) {
        this.dustTrail.emit(sw.x, sw.y, "#6ee7b7", 12);
      }
      this.audio.playSwitchUnlock();
      const label = sw.id === "amethyst" ? "Amethyst Barrier" : "Crystal Barrier";
      this._setStatus(`${label} Unlocked! (+${swPoints}) Explore the new passage!`);
      return true;
    }

    _rescueFairy(fairy) {
      // Double-count guard: only transition trapped fairies once
      if (!fairy || fairy.rescued || fairy.state !== "trapped") return false;

      const total = this.activeFairies.length;
      fairy.rescued = true;
      fairy.state = "rescued";
      fairy.rescuePop = 1.0;
      fairy.rescuedAt = this.elapsedTime;

      if (!this.rescuedOrder.some((f) => f.id === fairy.id)) {
        this.rescuedOrder.push(fairy);
      }

      // Compute exact count from unique rescued fairy states
      const fairyPoints = (this.currentLevel.scoreConfig && this.currentLevel.scoreConfig.fairyPoints) || 100;
      this.fairiesRescued = this.activeFairies.filter((f) => f.rescued).length;
      this._addScore(fairyPoints);

      // Build crystal-bubble shard vectors for the rescue burst animation
      const shards = [];
      const shardCount = 10;
      for (let i = 0; i < shardCount; i++) {
        const angle = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        shards.push({
          angle,
          speed: 36 + Math.random() * 26,
          size: 2.8 + Math.random() * 2.2
        });
      }

      this.rescueAnimations.push({
        x: fairy.x,
        y: fairy.y,
        color: fairy.color || "#ffe680",
        label: `${fairy.name} Rescued!`,
        points: `+${fairyPoints}`,
        life: 1.15,
        maxLife: 1.15,
        shards
      });

      if (this.dustTrail) {
        this.dustTrail.emit(fairy.x, fairy.y, fairy.color || "#ffe680", 20);
      }

      this.audio.playFairyRescue();
      this._pulseFairiesHud();

      if (this.fairiesRescued >= total && !this.victoryPending) {
        // Freeze countdown immediately once all required fairies are rescued in time!
        this.victoryPending = true;
        this._openExitSealBarrier();
        this._setStatus(`All ${total} fairies rescued with ${this._formatTime(this.timeRemaining)} left! Level Complete!`);
        this._clearVictoryTimer();
        this.victoryTimerId = window.setTimeout(() => {
          this.completeLevel();
        }, 850);
      } else {
        this._setStatus(`Rescued ${fairy.name}! (+${fairyPoints}) · ${this.fairiesRescued}/${total} fairies saved!`);
      }
      return true;
    }

    _updateRescueEffects(dt) {
      for (let i = this.rescueAnimations.length - 1; i >= 0; i--) {
        const anim = this.rescueAnimations[i];
        anim.life -= dt;
        if (anim.life <= 0) {
          this.rescueAnimations.splice(i, 1);
        }
      }

      for (let i = 0; i < this.activeFairies.length; i++) {
        const f = this.activeFairies[i];
        if (f.rescuePop > 0) {
          f.rescuePop = Math.max(0, f.rescuePop - dt * 2.4);
        }
      }
    }

    _pulseFairiesHud() {
      const pill = this.ui.hudFairiesPill;
      if (!pill) return;
      pill.classList.remove("is-updated");
      // Trigger reflow so rapid rescues replay the bounce cleanly
      void pill.offsetWidth;
      pill.classList.add("is-updated");
      if (this.hudPulseTimerId) {
        clearTimeout(this.hudPulseTimerId);
      }
      this.hudPulseTimerId = window.setTimeout(() => {
        pill.classList.remove("is-updated");
        this.hudPulseTimerId = null;
      }, 420);
    }

    _openExitSealBarrier() {
      if (this.exitBarrierOpened) return;
      this.exitBarrierOpened = true;
      const seal = this.currentLevel.barriers && this.currentLevel.barriers.exitSeal;
      if (seal && this.activeGrid) {
        this.activeGrid[seal.row][seal.col] = 0;
        if (this.dustTrail) {
          this.dustTrail.emit(seal.x, seal.y, "#f0abfc", 20);
        }
      }
      this.audio.playBarrierOpen();
      this._setStatus("Exit Seal Broken! Guide all 3 fairies into the glowing Exit Portal!");
    }

    completeLevel() {
      if (this.state === this.states.LEVEL_COMPLETE) return;
      this._clearVictoryTimer();
      this.victoryPending = false;
      this.state = this.states.LEVEL_COMPLETE;

      const sc = this.currentLevel.scoreConfig || {};
      const clearBonus = sc.clearBonus || 250;
      const secsLeft = Math.max(0, Math.ceil(this.timeRemaining));
      const timeBonus = secsLeft * (sc.timeBonusPerSecond || 5);
      this.timeBonusEarned = timeBonus;
      this._addScore(clearBonus + timeBonus);

      this._clearInputs();

      if (this.currentLevel.goal && this.dustTrail) {
        this.dustTrail.emit(this.currentLevel.goal.x, this.currentLevel.goal.y, "#ffe680", 24);
      }
      this.audio.playLevelComplete();

      if (this.ui.completeEyebrow) {
        this.ui.completeEyebrow.textContent = `${this.currentLevel.name} Saved`;
      }
      if (this.ui.completeTitle) {
        this.ui.completeTitle.textContent = `Level ${this.currentLevel.id} Complete!`;
      }
      if (this.ui.completeScore) {
        this.ui.completeScore.textContent = String(this.score);
      }
      if (this.ui.completeFairies) {
        this.ui.completeFairies.textContent = `${this.fairiesRescued} / ${this.activeFairies.length}`;
      }
      if (this.ui.completeTimeLeft) {
        this.ui.completeTimeLeft.textContent = this._formatTime(secsLeft);
      }
      if (this.ui.completeTimeBonus) {
        this.ui.completeTimeBonus.textContent = `+${timeBonus}`;
      }
      if (this.ui.btnNextLevel) {
        const nextLevel = this.levelManager.getNext(this.currentLevel.id);
        this.ui.btnNextLevel.classList.toggle("is-hidden", !nextLevel);
      }
      if (this.ui.completeOverlay) {
        this.ui.completeOverlay.classList.remove("is-hidden");
      }
      this._setStatus(`Victory! Level ${this.currentLevel.id} Complete · Final Score: ${this.score} (+${timeBonus} time bonus)`);
    }

    startGame(levelId) {
      const startLevelId = levelId || 1;
      this._clearVictoryTimer();
      this.isInstructionsOpen = false;
      this.state = this.states.PLAYING;
      this.score = 0;

      // Unlock audio and play magical Level 1 start chime
      this.audio.playStartGame();
      this.audio.startAmbient();

      if (this.ui.instructionsOverlay) {
        this.ui.instructionsOverlay.classList.add("is-hidden");
      }
      if (this.ui.completeOverlay) {
        this.ui.completeOverlay.classList.add("is-hidden");
      }
      if (this.ui.gameOverOverlay) {
        this.ui.gameOverOverlay.classList.add("is-hidden");
      }
      if (this.ui.titleOverlay) {
        this.ui.titleOverlay.classList.add("is-hidden");
      }
      if (this.ui.gameHud) {
        this.ui.gameHud.classList.remove("is-hidden");
      }
      if (this.ui.controlsHud) {
        this.ui.controlsHud.classList.remove("is-hidden");
      }

      this.selectLevel(startLevelId, true);
      this.canvas.focus();
    }

    returnToTitle() {
      this._clearVictoryTimer();
      this.victoryPending = false;
      this.state = this.states.TITLE;
      this.isInstructionsOpen = false;
      this._clearInputs();
      this._hideLevelBanner();

      if (this.ui.instructionsOverlay) {
        this.ui.instructionsOverlay.classList.add("is-hidden");
      }
      if (this.ui.completeOverlay) {
        this.ui.completeOverlay.classList.add("is-hidden");
      }
      if (this.ui.gameOverOverlay) {
        this.ui.gameOverOverlay.classList.add("is-hidden");
      }
      if (this.ui.titleOverlay) {
        this.ui.titleOverlay.classList.remove("is-hidden");
      }
      if (this.ui.gameHud) {
        this.ui.gameHud.classList.add("is-hidden");
      }
      if (this.ui.controlsHud) {
        this.ui.controlsHud.classList.add("is-hidden");
      }

      this._setStatus("Main Menu · Click Play to enter Level 1");
    }

    _syncHud() {
      if (!this.currentLevel) return;
      const total = this.levelManager.getCount();
      const fairyTotal = this.activeFairies.length || this.currentLevel.fairyTarget || 3;
      const exactRescued = this.activeFairies.length
        ? this.activeFairies.filter((f) => f.rescued).length
        : this.fairiesRescued;
      this.fairiesRescued = exactRescued;

      if (this.ui.hudLevel) {
        this.ui.hudLevel.textContent = `${this.currentLevel.id} / ${total}`;
      }
      if (this.ui.hudLevelName) {
        this.ui.hudLevelName.textContent = this.currentLevel.name;
      }
      if (this.ui.hudFairies) {
        this.ui.hudFairies.textContent = `${exactRescued} / ${fairyTotal}`;
      }
      if (this.ui.hudFairyGems && this.ui.hudFairyGems.length) {
        this.ui.hudFairyGems.forEach((gem) => {
          const id = Number(gem.getAttribute("data-fairy-id"));
          const match = this.activeFairies.find((f) => f.id === id);
          gem.classList.toggle("is-hidden", !match);
          gem.classList.toggle("is-rescued", Boolean(match && match.rescued));
        });
      }
      if (this.ui.hudScore) {
        this.ui.hudScore.textContent = String(this.score);
      }
      this._syncTimerHud();
      this._syncEnergyHud();
    }

    _syncEnergyHud() {
      const hasEnergy = this.maxEnergy > 0;
      if (this.ui.hudEnergyPill) {
        this.ui.hudEnergyPill.classList.toggle("is-hidden", !hasEnergy);
        if (hasEnergy) {
          this.ui.hudEnergyPill.classList.toggle("is-low", this.energy >= this.switchEnergyCost && this.energy <= this.maxEnergy * 0.4);
          this.ui.hudEnergyPill.classList.toggle("is-empty", this.energy < this.switchEnergyCost);
        }
      }
      if (this.ui.hudEnergy && hasEnergy) {
        this.ui.hudEnergy.textContent = String(this.energy);
      }
      if (this.ui.hudEnergyFill && hasEnergy) {
        const pct = Math.max(0, Math.min(100, (this.energy / this.maxEnergy) * 100));
        this.ui.hudEnergyFill.style.width = `${pct}%`;
      }
    }

    _showLevelBanner(level) {
      if (!this.ui.levelBanner) return;

      if (this.bannerTimerId) {
        clearTimeout(this.bannerTimerId);
      }

      if (this.ui.bannerTag) {
        this.ui.bannerTag.textContent = `Level ${level.id}`;
      }
      if (this.ui.bannerTitle) {
        this.ui.bannerTitle.textContent = level.name;
      }

      this.ui.levelBanner.classList.remove("is-hidden");
      this.bannerTimerId = window.setTimeout(() => {
        this._hideLevelBanner();
      }, this.config.BANNER_DURATION_MS);
    }

    _hideLevelBanner() {
      if (this.bannerTimerId) {
        clearTimeout(this.bannerTimerId);
        this.bannerTimerId = null;
      }
      if (this.ui.levelBanner) {
        this.ui.levelBanner.classList.add("is-hidden");
      }
    }

    _setStatus(message) {
      if (this.ui.statusText) {
        this.ui.statusText.textContent = message;
      }
    }

    startLoop() {
      if (this.rafId !== null) return;
      this.lastTimestamp = performance.now();
      this.rafId = window.requestAnimationFrame(this._loop);
    }

    stopLoop() {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _loop(timestamp) {
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      const dt = Math.min(Math.max(rawDt, 0), this.config.MAX_FRAME_DT);
      this.lastTimestamp = timestamp;
      this.elapsedTime += dt;

      this.update(dt);
      this.render();

      this.rafId = window.requestAnimationFrame(this._loop);
    }

    update(dt) {
      this.renderer.update(dt);
      this._updateBarrierEffects(dt);
      this._updateRescueEffects(dt);

      if (this.state === this.states.PLAYING) {
        this._updateTimer(dt);
        this._updateDynamicObstacles();
        this._updatePlayer(dt);
      } else if (
        (this.state === this.states.LEVEL_COMPLETE || this.state === this.states.GAME_OVER) &&
        this.dustTrail
      ) {
        this.dustTrail.update(dt);
      }
    }

    render() {
      if (this.state === this.states.TITLE) {
        this.renderer.renderMenuBackdrop(this.elapsedTime);
        return;
      }

      this.renderer.render(this.currentLevel, this.elapsedTime, {
        player: this.player,
        dustTrail: this.dustTrail,
        grid: this.activeGrid,
        fairies: this.activeFairies,
        runeSwitch: this.runeSwitch,
        runeSwitches: this.runeSwitches,
        barrierEffects: this.barrierEffects,
        barrierUnlockEffects: this.barrierUnlockEffects,
        movingStones: this.movingStones,
        tempBarriers: this.tempBarriers,
        transitionAlpha: this.transitionAlpha,
        rescueAnimations: this.rescueAnimations
      });
    }
  }

  FairyRescue.Game = Game;
})(window);
