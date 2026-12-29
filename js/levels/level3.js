/* ==========================================================================
   Fairy Rescue - Level 3 Configuration: Starlight Castle
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});
  FairyRescue.levelDefinitions = FairyRescue.levelDefinitions || [];

  FairyRescue.levelDefinitions.push({
    id: 3,
    name: "Starlight Castle",
    subtitle: "The crystal citadel beyond the clouds",
    fairyTarget: 5,
    theme: {
      skyTop: "#09061e",
      skyMid: "#221349",
      skyHorizon: "#5a2a6e",
      skyGlow: "rgba(235, 168, 255, 0.28)",
      moon: { x: 0.5, y: 0.23, radius: 52, core: "#fff2ff", halo: "rgba(220, 170, 255, 0.34)" },
      farMountains: "#211442",
      midMountains: "#1b143b",
      nearHills: "#161637",
      groundTop: "#2b2961",
      groundBottom: "#12102b",
      grassHighlight: "#c4b5fd",
      mistColor: "rgba(226, 190, 255, 0.16)",
      fireflyColors: ["#fff1a8", "#f0abfc", "#93c5fd"],
      accentGlow: "#e879f9",
      landmark: "castle",
      treeColor: "#141133",
      floraColors: ["#f5d0fe", "#fde68a", "#a5f3fc"]
    },
    // Future gameplay entity hooks (ready to populate)
    spawn: { x: 100, y: 410 },
    platforms: [],
    fairies: [],
    obstacles: [],
    goal: { x: 870, y: 380 }
  });
})(window);
