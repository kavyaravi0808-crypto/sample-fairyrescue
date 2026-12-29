/* ==========================================================================
   Fairy Rescue - Level 1 Configuration: Enchanted Forest Puzzle Maze
   Single-screen 16 x 9 puzzle maze featuring branching paths, turns,
   dead ends, enchanted walls, mossy rune stones, glowing plants, a
   Rune Switch + Crystal Barrier puzzle, and an Exit Seal Barrier that
   opens once all 3 trapped fairies are rescued and guided to the portal.
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});
  FairyRescue.levelDefinitions = FairyRescue.levelDefinitions || [];

  // Tile Legend:
  // 0 = Walkable mossy path / corridor
  // 1 = Colorful enchanted tree / leafy wall
  // 2 = Ancient mossy rune stone (solid blocker)
  // 3 = Magical flowering plant cluster (solid blocker)
  // 4 = Exit Seal Barrier (opens automatically when ALL 3 fairies are rescued)
  // 5 = Rune Crystal Barrier (opens when the player activates the Rune Switch)
  const mazeGrid = [
    [1, 1, 3, 1, 1, 2, 1, 1, 1, 3, 1, 1, 1, 2, 1, 1],
    [1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1],
    [3, 0, 1, 0, 1, 0, 2, 0, 3, 0, 1, 2, 1, 4, 2, 1],
    [1, 0, 2, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    [1, 0, 1, 3, 1, 2, 3, 0, 2, 1, 3, 0, 5, 0, 1, 1],
    [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 1],
    [1, 3, 1, 0, 2, 1, 0, 1, 2, 0, 3, 0, 1, 2, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1],
    [1, 2, 1, 1, 1, 3, 1, 1, 1, 2, 1, 1, 1, 1, 3, 1]
  ];

  const tileSize = 50;
  const cols = mazeGrid[0].length;
  const rows = mazeGrid.length;
  const offsetX = Math.round((960 - cols * tileSize) / 2); // 80px
  const offsetY = 56; // Leaves clean top margin for HUD & bottom margin for on-screen controls

  function cellCenter(col, row) {
    return {
      x: offsetX + col * tileSize + tileSize / 2,
      y: offsetY + row * tileSize + tileSize / 2
    };
  }

  FairyRescue.levelDefinitions.push({
    id: 1,
    name: "Enchanted Forest",
    subtitle: "Unlock the rune gate and rescue all 3 fairies before time runs out",
    fairyTarget: 3,
    timeLimit: 90, // Countdown timer in seconds for Level 1
    scoreConfig: {
      fairyPoints: 100,
      switchPoints: 50,
      clearBonus: 250,
      timeBonusPerSecond: 5
    },
    theme: {
      skyTop: "#0a1c2e",
      skyMid: "#133545",
      skyHorizon: "#23544e",
      skyGlow: "rgba(116, 247, 206, 0.24)",
      moon: { x: 0.82, y: 0.14, radius: 34, core: "#fff7db", halo: "rgba(255, 232, 163, 0.34)" },
      farMountains: "#122f3c",
      midMountains: "#103a3c",
      nearHills: "#0e312e",
      groundTop: "#1f5f46",
      groundBottom: "#0c2c24",
      grassHighlight: "#67f0b6",
      mistColor: "rgba(164, 248, 224, 0.14)",
      fireflyColors: ["#ffe58f", "#7ef9ff", "#f9a8d4"],
      accentGlow: "#6ee7b7",
      landmark: "forest",
      treeColor: "#0c2a26",
      floraColors: ["#ffd166", "#ff8fab", "#7ef9ff", "#c084fc"]
    },
    maze: {
      cols,
      rows,
      tileSize,
      offsetX,
      offsetY,
      grid: mazeGrid
    },
    // Interactive puzzle elements
    runeSwitch: {
      col: 1,
      row: 1,
      ...cellCenter(1, 1),
      color: "#67e8f9",
      targetBarrier: { col: 12, row: 4, ...cellCenter(12, 4) },
      activated: false
    },
    barriers: {
      runeGate: { tile: 5, col: 12, row: 4, ...cellCenter(12, 4), color: "#67e8f9" },
      exitSeal: { tile: 4, col: 13, row: 2, ...cellCenter(13, 2), color: "#e879f9" }
    },
    spawnCell: { col: 1, row: 7 },
    goalCell: { col: 14, row: 1 },
    spawn: cellCenter(1, 7),
    goal: cellCenter(14, 1),
    playerStart: {
      id: 0,
      name: "Lyra",
      ...cellCenter(1, 7),
      radius: 12,
      speed: 162,
      color: "#67f0b6",
      wingColor: "#e6fff7",
      palette: {
        glow: "#ffe680",
        wingOuter: "#8ef9ff",
        wingInner: "#ffffff",
        dress: "#34d399",
        dressTrim: "#fff5b8",
        hair: "#fcd34d",
        skin: "#ffebd9"
      }
    },
    fairies: [
      {
        id: 1,
        name: "Sunbeam",
        col: 3,
        row: 1,
        ...cellCenter(3, 1),
        color: "#ffd166",
        wingColor: "#fff3b0",
        state: "trapped",
        rescued: false,
        palette: {
          glow: "#ffd166",
          wingOuter: "#ffe599",
          wingInner: "#fffdf0",
          dress: "#f59e0b",
          dressTrim: "#fef08a",
          hair: "#fbbf24",
          skin: "#ffebd9"
        }
      },
      {
        id: 2,
        name: "Dewdrop",
        col: 10,
        row: 7,
        ...cellCenter(10, 7),
        color: "#67e8f9",
        wingColor: "#e0f2fe",
        state: "trapped",
        rescued: false,
        palette: {
          glow: "#67e8f9",
          wingOuter: "#93c5fd",
          wingInner: "#f0f9ff",
          dress: "#06b6d4",
          dressTrim: "#cffafe",
          hair: "#38bdf8",
          skin: "#ffebd9"
        }
      },
      {
        id: 3,
        name: "Blossom",
        col: 14,
        row: 6,
        ...cellCenter(14, 6),
        color: "#f472b6",
        wingColor: "#fce7f3",
        state: "trapped",
        rescued: false,
        palette: {
          glow: "#f472b6",
          wingOuter: "#e879f9",
          wingInner: "#fdf2f8",
          dress: "#ec4899",
          dressTrim: "#fbcfe8",
          hair: "#f472b6",
          skin: "#ffebd9"
        }
      }
    ],
    platforms: [],
    obstacles: []
  });
})(window);
