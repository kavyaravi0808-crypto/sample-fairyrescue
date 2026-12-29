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

      this.elapsedTime = 0;
      this.lastTimestamp = 0;
      this.rafId = null;
      this.bannerTimerId = null;

      this._onResize = this._handleResize.bind(this);
      this._onKeyDown = this._handleKeyDown.bind(this);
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

      this._syncHud();

      if (showBanner) {
        this._showLevelBanner(level);
      }

      this._setStatus(`Level ${level.id} of ${this.levelManager.getCount()} · ${level.name}`);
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

      this.selectLevel(startLevelId, true);
      this.canvas.focus();
    }

    returnToTitle() {
      this.state = this.states.TITLE;
      this.isInstructionsOpen = false;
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

      // Gameplay update hooks for the active level will be invoked here
      if (this.state === this.states.PLAYING) {
        // Placeholder: player physics, fairy rescue checks, obstacle updates
      }
    }

    render() {
      if (this.state === this.states.TITLE) {
        this.renderer.renderMenuBackdrop(this.elapsedTime);
        return;
      }

      this.renderer.render(this.currentLevel, this.elapsedTime);

      // Gameplay entity render hooks will layer above the level background
      if (this.state === this.states.PLAYING) {
        // Placeholder: draw platforms, fairies, player, obstacles, goal portal
      }
    }
  }

  FairyRescue.Game = Game;
})(window);
