/* ==========================================================================
   Fairy Rescue - Level 2 Configuration: Crystal Cave (Challenging Puzzle Maze)
   Single-screen 16 x 9 underground crystal cave maze with multiple paths,
   dead ends, blocked sections, and THREE magical barriers:
     - Blue Crystal Barrier (tile 5 at [5,3]) -> unlocked by Blue Switch [1,1]
     - Amethyst Barrier     (tile 6 at [10,4]) -> unlocked by Amethyst Switch [7,1]
     - Exit Seal Barrier    (tile 4 at [13,2]) -> unlocked when ALL 3 fairies rescued
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});
  FairyRescue.levelDefinitions = FairyRescue.levelDefinitions || [];

  // Tile Legend:
  // 0 = Walkable underground crystal path
  // 1 = Deep violet/indigo cave wall rock formation
  // 2 = Carved magical glowing rune stone (solid blocker)
  // 3 = Radiant blue/purple/violet crystal cluster (solid blocker)
  // 4 = Exit Seal Barrier (opens automatically when ALL 3 fairies are rescued)
  // 5 = Blue Crystal Barrier (opens when Blue Rune Switch [1,1] is activated)
  // 6 = Amethyst Crystal Barrier (opens when Amethyst Rune Switch [7,1] is activated)
  const mazeGrid = [
    [1, 1, 3, 1, 1, 1, 2, 1, 1, 3, 1, 1, 1, 2, 1, 1],
    [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1],
    [1, 0, 1, 2, 1, 0, 3, 0, 2, 0, 3, 0, 1, 4, 2, 1],
    [3, 0, 0, 0, 0, 5, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1],
    [1, 2, 1, 0, 1, 1, 1, 2, 3, 0, 6, 0, 0, 0, 3, 1],
    [1, 0, 0, 0, 0, 0, 2, 0, 1, 1, 1, 0, 1, 0, 0, 1],
    [1, 0, 1, 2, 1, 0, 3, 0, 0, 0, 2, 0, 2, 1, 0, 1],
    [1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 1, 3, 0, 0, 1],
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
    subtitle: "Activate both rune switches to unlock the barriers and rescue all 4 cavern fairies",
    fairyTarget: 4,
    timeLimit: 75, // 1:15 countdown timer (tighter & more challenging than Level 1's 1:30)
    energyConfig: {
      maxEnergy: 90,
      switchCost: 45 // Exact 2-switch budget: 45 + 45 = 90
    },
    scoreConfig: {
      fairyPoints: 150,
      switchPoints: 75,
      clearBonus: 400,
      timeBonusPerSecond: 6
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
    // Primary switch (kept for backwards compatibility)
    runeSwitch: {
      id: "blue",
      col: 1,
      row: 1,
      ...cellCenter(1, 1),
      color: "#60a5fa",
      targetBarrier: { col: 5, row: 3, ...cellCenter(5, 3) },
      activated: false
    },
    // Multi-switch puzzle array for Level 2
    runeSwitches: [
      {
        id: "blue",
        col: 1,
        row: 1,
        ...cellCenter(1, 1),
        color: "#60a5fa",
        label: "BLUE",
        requiresInteract: true,
        targetBarrier: { col: 5, row: 3, ...cellCenter(5, 3) },
        activated: false
      },
      {
        id: "amethyst",
        col: 7,
        row: 1,
        ...cellCenter(7, 1),
        color: "#e879f9",
        label: "VIOLET",
        requiresInteract: true,
        targetBarrier: { col: 10, row: 4, ...cellCenter(10, 4) },
        activated: false
      }
    ],
    barriers: {
      runeGate: { tile: 5, col: 5, row: 3, ...cellCenter(5, 3), color: "#60a5fa" },
      amethystGate: { tile: 6, col: 10, row: 4, ...cellCenter(10, 4), color: "#e879f9" },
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
        col: 5,
        row: 1,
        ...cellCenter(5, 1),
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
      },
      {
        id: 4,
        name: "Aurora",
        col: 13,
        row: 7,
        ...cellCenter(13, 7),
        color: "#38bdf8",
        wingColor: "#e0f2fe",
        state: "trapped",
        rescued: false,
        palette: {
          glow: "#38bdf8",
          wingOuter: "#a5f3fc",
          wingInner: "#f0f9ff",
          dress: "#0284c7",
          dressTrim: "#bae6fd",
          hair: "#67e8f9",
          skin: "#ffebd9"
        }
      }
    ],
    platforms: [],
    // Dynamic Crystal Cave obstacles (fair timing, clear visual rhythm)
    movingStones: [
      {
        id: "stone1",
        fromX: cellCenter(1, 5).x,
        fromY: cellCenter(1, 5).y,
        toX: cellCenter(5, 5).x,
        toY: cellCenter(5, 5).y,
        speed: 0.36, // calm cycle speed
        radius: 14,
        phase: 0.0,
        color: "#818cf8"
      },
      {
        id: "stone2",
        fromX: cellCenter(6, 3).x,
        fromY: cellCenter(6, 3).y,
        toX: cellCenter(9, 3).x,
        toY: cellCenter(9, 3).y,
        speed: 0.42,
        radius: 14,
        phase: 1.5,
        color: "#e879f9"
      }
    ],
    tempBarriers: [
      {
        id: "temp1",
        col: 3,
        row: 5,
        ...cellCenter(3, 5),
        openDuration: 2.6,
        closedDuration: 1.9,
        phase: 0.0,
        color: "#38bdf8"
      },
      {
        id: "temp2",
        col: 11,
        row: 3,
        ...cellCenter(11, 3),
        openDuration: 2.6,
        closedDuration: 1.9,
        phase: 1.8,
        color: "#c084fc"
      }
    ],
    obstacles: []
  });
})(window);
