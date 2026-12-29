/* ==========================================================================
   Fairy Rescue - Core Game Controller
   Manages the animation loop, state transitions, level loading, canvas
   DPR scaling, HUD synchronization, and keyboard/UI interactions.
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

      this.state = this.states.TITLE;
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
      this._syncLevelPicker();
      this._syncHud();
      this._setStatus("Ready · Select a realm or begin your journey");
      this.startLoop();
    }

    _bindEvents() {
      window.addEventListener("resize", this._onResize);
      window.addEventListener("keydown", this._onKeyDown);

      if (this.ui.btnStart) {
        this.ui.btnStart.addEventListener("click", () => {
          this.startGame(this.currentLevel.id);
        });
      }

      if (this.ui.btnMenu) {
        this.ui.btnMenu.addEventListener("click", () => {
          this.returnToTitle();
        });
      }

      if (this.ui.levelChips && this.ui.levelChips.length) {
        this.ui.levelChips.forEach((chip) => {
          chip.addEventListener("click", () => {
            const levelId = Number(chip.getAttribute("data-level-id"));
            this.selectLevel(levelId, false);
          });
        });
      }
    }

    _handleResize() {
      // Keep logical coordinate space fixed at 960x540 with crisp DPR scaling
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.renderer.resize(this.config.CANVAS_WIDTH, this.config.CANVAS_HEIGHT, dpr);
    }

    _handleKeyDown(event) {
      if (event.key === "1" || event.key === "2" || event.key === "3") {
        const levelId = Number(event.key);
        const showBanner = this.state === this.states.PLAYING;
        this.selectLevel(levelId, showBanner);
        return;
      }

      if (event.key === "Escape" && this.state === this.states.PLAYING) {
        this.returnToTitle();
        return;
      }

      if (event.key === "Enter" && this.state === this.states.TITLE) {
        this.startGame(this.currentLevel.id);
      }
    }

    selectLevel(levelId, showBanner) {
      const level = this.levelManager.getById(levelId);
      if (!level) return;

      this.currentLevel = level;
      this.fairiesRescued = 0;

      this._syncLevelPicker();
      this._syncHud();

      if (showBanner) {
        this._showLevelBanner(level);
      }

      if (this.state === this.states.TITLE) {
        this._setStatus(`Previewing Level ${level.id}: ${level.name}`);
      } else {
        this._setStatus(`Level ${level.id} of ${this.levelManager.getCount()} · ${level.name}`);
      }
    }

    startGame(levelId) {
      this.state = this.states.PLAYING;
      this.score = 0;
      this.selectLevel(levelId || this.currentLevel.id, true);

      if (this.ui.titleOverlay) {
        this.ui.titleOverlay.classList.add("is-hidden");
      }
      if (this.ui.gameHud) {
        this.ui.gameHud.classList.remove("is-hidden");
      }

      this.canvas.focus();
    }

    returnToTitle() {
      this.state = this.states.TITLE;
      this._hideLevelBanner();

      if (this.ui.titleOverlay) {
        this.ui.titleOverlay.classList.remove("is-hidden");
      }
      if (this.ui.gameHud) {
        this.ui.gameHud.classList.add("is-hidden");
      }

      this._setStatus("Ready · Select a realm or begin your journey");
    }

    _syncLevelPicker() {
      if (!this.ui.levelChips) return;
      this.ui.levelChips.forEach((chip) => {
        const chipId = Number(chip.getAttribute("data-level-id"));
        chip.classList.toggle("is-active", chipId === this.currentLevel.id);
      });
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
      this.renderer.render(this.currentLevel, this.elapsedTime);

      // Gameplay entity render hooks will layer above the fantasy background
      if (this.state === this.states.PLAYING) {
        // Placeholder: draw platforms, fairies, player, obstacles, goal portal
      }
    }
  }

  FairyRescue.Game = Game;
})(window);
