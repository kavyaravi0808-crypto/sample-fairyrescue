/* ==========================================================================
   Fairy Rescue - Entry Point
   Initializes the game screen and main menu once the DOM is ready.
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
      // Main menu & modal overlays
      titleOverlay: document.getElementById("titleOverlay"),
      instructionsOverlay: document.getElementById("instructionsOverlay"),
      btnPlay: document.getElementById("btnPlay"),
      btnInstructions: document.getElementById("btnInstructions"),
      btnCloseInstructions: document.getElementById("btnCloseInstructions"),
      btnSound: document.getElementById("btnSound"),
      soundIcon: document.getElementById("soundIcon"),
      soundLabel: document.getElementById("soundLabel"),

      // In-game HUD & controls strip
      gameHud: document.getElementById("gameHud"),
      controlsHud: document.getElementById("controlsHud"),
      directionPills: Array.from(document.querySelectorAll(".key-pill[data-dir]")),
      hudLevel: document.getElementById("hudLevel"),
      hudLevelName: document.getElementById("hudLevelName"),
      hudFairiesPill: document.getElementById("hudFairiesPill"),
      hudFairyGems: Array.from(document.querySelectorAll(".hud-gem[data-fairy-id]")),
      hudFairies: document.getElementById("hudFairies"),
      hudEnergyPill: document.getElementById("hudEnergyPill"),
      hudEnergyFill: document.getElementById("hudEnergyFill"),
      hudEnergy: document.getElementById("hudEnergy"),
      hudTimerPill: document.getElementById("hudTimerPill"),
      hudTimer: document.getElementById("hudTimer"),
      hudScorePill: document.getElementById("hudScorePill"),
      hudScore: document.getElementById("hudScore"),
      btnHudSound: document.getElementById("btnHudSound"),
      hudSoundIcon: document.getElementById("hudSoundIcon"),
      hudSoundLabel: document.getElementById("hudSoundLabel"),
      btnMenu: document.getElementById("btnMenu"),

      // Transient banner, end-screen modals & footer status
      completeOverlay: document.getElementById("completeOverlay"),
      completeEyebrow: document.getElementById("completeEyebrow"),
      completeTitle: document.getElementById("completeTitle"),
      completeFairies: document.getElementById("completeFairies"),
      completeTimeLeft: document.getElementById("completeTimeLeft"),
      completeTimeBonus: document.getElementById("completeTimeBonus"),
      completeScore: document.getElementById("completeScore"),
      btnNextLevel: document.getElementById("btnNextLevel"),
      btnPlayAgain: document.getElementById("btnPlayAgain"),
      btnCompleteMenu: document.getElementById("btnCompleteMenu"),
      gameOverOverlay: document.getElementById("gameOverOverlay"),
      gameOverFairies: document.getElementById("gameOverFairies"),
      gameOverScore: document.getElementById("gameOverScore"),
      btnRetry: document.getElementById("btnRetry"),
      btnGameOverMenu: document.getElementById("btnGameOverMenu"),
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
