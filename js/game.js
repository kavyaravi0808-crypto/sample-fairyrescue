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

      // Runtime fairy character state & movement input
      this.keysDown = new Set();
      this.player = null;
      this.dustTrail = FairyRescue.FairySprite && FairyRescue.FairySprite.Trail
        ? new FairyRescue.FairySprite.Trail(48)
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

      // Soft magical hover chime for main menu buttons
      const hoverTargets = [
        this.ui.btnPlay,
        this.ui.btnInstructions,
        this.ui.btnSound,
        this.ui.btnCloseInstructions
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
        } else if (this.state === this.states.PLAYING) {
          this.audio.playClick();
          this.returnToTitle();
        }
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

      this.currentLevel = level;
      this.fairiesRescued = 0;
      this._clearInputs();
      this._initPlayerForLevel(level);
      if (this.dustTrail) {
        this.dustTrail.clear();
      }

      this._syncHud();

      if (showBanner) {
        this._showLevelBanner(level);
      }

      this._setStatus(`Level ${level.id} of ${this.levelManager.getCount()} · ${level.name}`);
    }

    _initPlayerForLevel(level) {
      if (level.playerStart) {
        this.player = {
          ...level.playerStart,
          palette: { ...level.playerStart.palette },
          vx: 0,
          vy: 0
        };
      } else {
        this.player = null;
      }
    }

    _isPositionWalkable(maze, x, y, radius) {
      if (!maze) {
        return (
          x - radius >= 0 &&
          x + radius <= this.config.CANVAS_WIDTH &&
          y - radius >= 0 &&
          y + radius <= this.config.CANVAS_HEIGHT
        );
      }

      const ts = maze.tileSize;
      const minX = maze.offsetX + radius;
      const maxX = maze.offsetX + maze.cols * ts - radius;
      const minY = maze.offsetY + radius;
      const maxY = maze.offsetY + maze.rows * ts - radius;

      // Hard outer game boundary protection
      if (x < minX || x > maxX || y < minY || y > maxY) {
        return false;
      }

      const checks = [
        [x - radius, y - radius],
        [x + radius, y - radius],
        [x - radius, y + radius],
        [x + radius, y + radius]
      ];
      for (let i = 0; i < checks.length; i++) {
        const col = Math.floor((checks[i][0] - maze.offsetX) / ts);
        const row = Math.floor((checks[i][1] - maze.offsetY) / ts);
        if (row < 0 || row >= maze.rows || col < 0 || col >= maze.cols) {
          return false;
        }
        if (maze.grid[row][col] !== 0) {
          return false;
        }
      }
      return true;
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
          if (this._isPositionWalkable(maze, this.player.x + dx, this.player.y, r)) {
            this.player.x += dx;
          } else if (Math.abs(iy) < 0.1 && this._tryCornerSlide(maze, "x", dx, r)) {
            if (this._isPositionWalkable(maze, this.player.x + dx, this.player.y, r)) {
              this.player.x += dx;
            }
          } else {
            this.player.vx = 0;
          }
        }

        if (dy !== 0) {
          if (this._isPositionWalkable(maze, this.player.x, this.player.y + dy, r)) {
            this.player.y += dy;
          } else if (Math.abs(ix) < 0.1 && this._tryCornerSlide(maze, "y", dy, r)) {
            if (this._isPositionWalkable(maze, this.player.x, this.player.y + dy, r)) {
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

    startGame(levelId) {
      const startLevelId = levelId || 1;
      this.isInstructionsOpen = false;
      this.state = this.states.PLAYING;
      this.score = 0;

      // Unlock audio and play magical Level 1 start chime
      this.audio.playStartGame();
      this.audio.startAmbient();

      if (this.ui.instructionsOverlay) {
        this.ui.instructionsOverlay.classList.add("is-hidden");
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
      this.state = this.states.TITLE;
      this.isInstructionsOpen = false;
      this._clearInputs();
      this._hideLevelBanner();

      if (this.ui.instructionsOverlay) {
        this.ui.instructionsOverlay.classList.add("is-hidden");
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

      if (this.ui.hudLevel) {
        this.ui.hudLevel.textContent = `${this.currentLevel.id} / ${total}`;
      }
      if (this.ui.hudLevelName) {
        this.ui.hudLevelName.textContent = this.currentLevel.name;
      }
      if (this.ui.hudFairies) {
        this.ui.hudFairies.textContent = `${this.fairiesRescued} / ${this.currentLevel.fairyTarget}`;
      }
      if (this.ui.hudScore) {
        this.ui.hudScore.textContent = String(this.score);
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

      if (this.state === this.states.PLAYING) {
        this._updatePlayer(dt);
      }
    }

    render() {
      if (this.state === this.states.TITLE) {
        this.renderer.renderMenuBackdrop(this.elapsedTime);
        return;
      }

      this.renderer.render(this.currentLevel, this.elapsedTime, {
        player: this.player,
        dustTrail: this.dustTrail
      });
    }
  }

  FairyRescue.Game = Game;
})(window);
