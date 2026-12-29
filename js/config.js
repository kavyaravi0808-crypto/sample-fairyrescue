/* ==========================================================================
   Fairy Rescue - Core Configuration & Shared Namespace
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});

  FairyRescue.CONFIG = {
    TITLE: "Fairy Rescue",
    CANVAS_WIDTH: 960,
    CANVAS_HEIGHT: 540,
    TOTAL_LEVELS: 3,
    MAX_FRAME_DT: 0.05, // Clamp delta time (seconds) for stable animation
    STAR_COUNT: 75,
    FIREFLY_COUNT: 34,
    BANNER_DURATION_MS: 2200
  };

  FairyRescue.STATES = {
    TITLE: "TITLE",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    GAME_OVER: "GAME_OVER"
  };

  // Registry container populated by js/levels/level*.js
  FairyRescue.levelDefinitions = [];
})(window);
