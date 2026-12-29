/* ==========================================================================
   Fairy Rescue - Level 2 Configuration: Whispering Forest
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});
  FairyRescue.levelDefinitions = FairyRescue.levelDefinitions || [];

  FairyRescue.levelDefinitions.push({
    id: 2,
    name: "Whispering Forest",
    subtitle: "Ancient pines lit by cyan lantern light",
    fairyTarget: 4,
    theme: {
      skyTop: "#071828",
      skyMid: "#11324b",
      skyHorizon: "#23546c",
      skyGlow: "rgba(116, 235, 240, 0.22)",
      moon: { x: 0.24, y: 0.19, radius: 38, core: "#e6fbff", halo: "rgba(112, 236, 255, 0.30)" },
      farMountains: "#122b3f",
      midMountains: "#0f2f3c",
      nearHills: "#0d262f",
      groundTop: "#144844",
      groundBottom: "#091e22",
      grassHighlight: "#52e5d2",
      mistColor: "rgba(130, 235, 240, 0.16)",
      fireflyColors: ["#80f2ff", "#b8ffe0", "#c4b5fd"],
      accentGlow: "#67e8f9",
      landmark: "forest",
      treeColor: "#091b22",
      floraColors: ["#67e8f9", "#a78bfa", "#6ee7b7"]
    },
    // Future gameplay entity hooks (ready to populate)
    spawn: { x: 100, y: 410 },
    platforms: [],
    fairies: [],
    obstacles: [],
    goal: { x: 870, y: 390 }
  });
})(window);
