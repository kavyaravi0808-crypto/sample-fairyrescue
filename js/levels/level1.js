/* ==========================================================================
   Fairy Rescue - Level 1 Configuration: Enchanted Meadow
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});
  FairyRescue.levelDefinitions = FairyRescue.levelDefinitions || [];

  FairyRescue.levelDefinitions.push({
    id: 1,
    name: "Enchanted Meadow",
    subtitle: "Where golden fireflies guide the way",
    fairyTarget: 3,
    theme: {
      skyTop: "#12133a",
      skyMid: "#2c2463",
      skyHorizon: "#5e4c8f",
      skyGlow: "rgba(255, 206, 138, 0.24)",
      moon: { x: 0.78, y: 0.21, radius: 42, core: "#fff7db", halo: "rgba(255, 232, 163, 0.34)" },
      farMountains: "#272357",
      midMountains: "#1e2c52",
      nearHills: "#163547",
      groundTop: "#1f5a4f",
      groundBottom: "#0e2929",
      grassHighlight: "#5fd3a4",
      mistColor: "rgba(182, 238, 224, 0.14)",
      fireflyColors: ["#ffe58f", "#a9fff0", "#ffd1dc"],
      accentGlow: "#6ee7b7",
      landmark: "meadow",
      treeColor: "#102833",
      floraColors: ["#ffd166", "#ff8fab", "#80ffdb"]
    },
    // Future gameplay entity hooks (ready to populate)
    spawn: { x: 110, y: 410 },
    platforms: [],
    fairies: [],
    obstacles: [],
    goal: { x: 860, y: 400 }
  });
})(window);
