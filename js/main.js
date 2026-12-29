/* ==========================================================================
   Fairy Rescue - Entry Point
   Initializes the game screen once the DOM is ready.
   ========================================================================== */

(function (global) {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) {
      console.error("Fairy Rescue: #gameCanvas element not found.");
      return;
    }

    const ui = {
      titleOverlay: document.getElementById("titleOverlay"),
      gameHud: document.getElementById("gameHud"),
      hudLevel: document.getElementById("hudLevel"),
      hudLevelName: document.getElementById("hudLevelName"),
      hudFairies: document.getElementById("hudFairies"),
      hudScore: document.getElementById("hudScore"),
      btnStart: document.getElementById("btnStart"),
      btnMenu: document.getElementById("btnMenu"),
      levelChips: Array.from(document.querySelectorAll(".level-chip")),
      levelBanner: document.getElementById("levelBanner"),
      bannerTag: document.getElementById("bannerTag"),
      bannerTitle: document.getElementById("bannerTitle"),
      statusText: document.getElementById("statusText")
    };

    const game = new global.FairyRescue.Game({ canvas, ui });
    global.FairyRescue.instance = game;
    game.init();
  });
})(window);
