/* ==========================================================================
   Fairy Rescue - Level 2 Configuration: Crystal Cave
   Single-screen 16 x 9 underground crystal cave puzzle maze using blue,
   purple, and violet tones with glowing crystals, carved magical stones,
   cave walls, a Rune Switch + Crystal Barrier, and an Exit Seal Barrier.
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});
  FairyRescue.levelDefinitions = FairyRescue.levelDefinitions || [];

  // Tile Legend (matches Level 1 engine for seamless gameplay):
  // 0 = Walkable underground crystal path
  // 1 = Deep violet/indigo cave wall rock formation
  // 2 = Carved magical glowing rune stone (solid blocker)
  // 3 = Radiant blue/purple/violet crystal cluster (solid blocker)
  // 4 = Exit Seal Barrier (opens automatically when ALL 3 fairies are rescued)
  // 5 = Rune Crystal Barrier (opens when the player activates the Rune Switch)
  const mazeGrid = [
    [1, 1, 3, 1, 1, 1, 2, 1, 1, 3, 1, 1, 1, 2, 1, 1],
    [1, 0, 0, 0, 0, 3, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1],
    [1, 0, 1, 2, 0, 1, 0, 2, 1, 0, 3, 0, 1, 4, 2, 1],
    [3, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1],
    [1, 2, 1, 3, 0, 1, 1, 0, 3, 0, 0, 0, 5, 0, 3, 1],
    [1, 0, 0, 0, 0, 0, 2, 0, 1, 2, 1, 0, 1, 0, 0, 1],
    [1, 0, 1, 2, 1, 0, 3, 0, 0, 0, 1, 0, 2, 1, 0, 1],
    [1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 1],
    [1, 3, 1, 1, 1, 2, 1, 1, 1, 3, 1, 1, 1, 1, 3, 1]
  ];

  const tileSize = 50;
  const cols = mazeGrid[0].length;
  const rows = mazeGrid.length;
  const offsetX = Math.round((960 - cols * tileSize) / 2); // 80px
  const offsetY = 56; // Matches Level 1 single-screen HUD & controls framing

  function cellCenter(col, row) {
    return {
      x: offsetX + col * tileSize + tileSize / 2,
      y: offsetY + row * tileSize + tileSize / 2
    };
  }

  FairyRescue.levelDefinitions.push({
    id: 2,
    name: "Crystal Cave",
    subtitle: "Unlock the glowing crystal gate and rescue the cavern fairies before time runs out",
    fairyTarget: 3,
    timeLimit: 100, // 1:40 countdown timer for Level 2
    scoreConfig: {
      fairyPoints: 120,
      switchPoints: 75,
      clearBonus: 300,
      timeBonusPerSecond: 5
    },
    theme: {
      skyTop: "#090822",
      skyMid: "#191247",
      skyHorizon: "#311b6b",
      skyGlow: "rgba(139, 92, 246, 0.28)",
      moon: { x: 0.24, y: 0.19, radius: 34, core: "#e9d5ff", halo: "rgba(129, 140, 248, 0.34)" },
      farMountains: "#17113b",
      midMountains: "#1e154d",
      nearHills: "#120f33",
      groundTop: "#272163",
      groundBottom: "#0c0a24",
      grassHighlight: "#818cf8",
      mistColor: "rgba(167, 139, 250, 0.16)",
      fireflyColors: ["#93c5fd", "#c084fc", "#f0abfc"],
      accentGlow: "#a78bfa",
      landmark: "cave",
      treeColor: "#14103a",
      floraColors: ["#60a5fa", "#a78bfa", "#e879f9"]
    },
    maze: {
      cols,
      rows,
      tileSize,
      offsetX,
      offsetY,
      grid: mazeGrid
    },
    runeSwitch: {
      col: 1,
      row: 1,
      ...cellCenter(1, 1),
      color: "#60a5fa",
      targetBarrier: { col: 12, row: 4, ...cellCenter(12, 4) },
      activated: false
    },
    barriers: {
      runeGate: { tile: 5, col: 12, row: 4, ...cellCenter(12, 4), color: "#60a5fa" },
      exitSeal: { tile: 4, col: 13, row: 2, ...cellCenter(13, 2), color: "#c084fc" }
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
      speed: 168,
      color: "#60a5fa",
      wingColor: "#e0e7ff",
      palette: {
        glow: "#93c5fd",
        wingOuter: "#c084fc",
        wingInner: "#ffffff",
        dress: "#6366f1",
        dressTrim: "#e0f2fe",
        hair: "#a5b4fc",
        skin: "#ffebd9"
      }
    },
    fairies: [
      {
        id: 1,
        name: "Sapphire",
        col: 6,
        row: 1,
        ...cellCenter(6, 1),
        color: "#60a5fa",
        wingColor: "#dbeafe",
        state: "trapped",
        rescued: false,
        palette: {
          glow: "#60a5fa",
          wingOuter: "#93c5fd",
          wingInner: "#eff6ff",
          dress: "#2563eb",
          dressTrim: "#bfdbfe",
          hair: "#38bdf8",
          skin: "#ffebd9"
        }
      },
      {
        id: 2,
        name: "Amethyst",
        col: 7,
        row: 7,
        ...cellCenter(7, 7),
        color: "#a78bfa",
        wingColor: "#ede9fe",
        state: "trapped",
        rescued: false,
        palette: {
          glow: "#a78bfa",
          wingOuter: "#c4b5fd",
          wingInner: "#f5f3ff",
          dress: "#7c3aed",
          dressTrim: "#ddd6fe",
          hair: "#c084fc",
          skin: "#ffebd9"
        }
      },
      {
        id: 3,
        name: "Lumina",
        col: 14,
        row: 5,
        ...cellCenter(14, 5),
        color: "#e879f9",
        wingColor: "#fae8ff",
        state: "trapped",
        rescued: false,
        palette: {
          glow: "#e879f9",
          wingOuter: "#f0abfc",
          wingInner: "#fdf4ff",
          dress: "#c026d3",
          dressTrim: "#f5d0fe",
          hair: "#f0abfc",
          skin: "#ffebd9"
        }
      }
    ],
    platforms: [],
    obstacles: []
  });
})(window);
