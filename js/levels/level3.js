/* ==========================================================================
   Fairy Rescue - Level 3 Configuration: Forbidden Fairy Kingdom (Final Level)
   Single-screen 16 x 9 royal fantasy maze in dark purple, royal blue, and
   radiant gold with a magical castle backdrop, ancient trees, glowing portals,
   crystal decorations, enchanted pathways, 2 interactive Rune Switches,
   3 magical barriers, moving rune stones, temporary barriers, and 4 fairies.
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});
  FairyRescue.levelDefinitions = FairyRescue.levelDefinitions || [];

  // Tile Legend:
  // 0 = Enchanted golden-trimmed royal pathway
  // 1 = Ancient kingdom tree / violet-gold canopy wall
  // 2 = Royal blue & gold rune pillar / magical castle stone
  // 3 = Radiant golden-amethyst crystal cluster
  // 4 = Exit Seal Barrier (opens automatically when ALL 4 fairies are rescued)
  // 5 = Sapphire Crystal Barrier (opens with Sapphire Switch [1,1])
  // 6 = Royal Amethyst Barrier (opens with Amethyst Switch [7,1])
  const mazeGrid = [
    [1, 1, 3, 1, 1, 1, 2, 1, 1, 3, 1, 1, 1, 2, 1, 1],
    [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1],
    [1, 0, 1, 3, 1, 0, 2, 0, 2, 0, 3, 0, 1, 4, 2, 1],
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
  const offsetY = 56;

  function cellCenter(col, row) {
    return {
      x: offsetX + col * tileSize + tileSize / 2,
      y: offsetY + row * tileSize + tileSize / 2
    };
  }

  FairyRescue.levelDefinitions.push({
    id: 3,
    name: "Forbidden Fairy Kingdom",
    subtitle: "Unlock the royal seals and rescue all 4 kingdom fairies before time runs out",
    fairyTarget: 4,
    timeLimit: 80, // 1:20 final-level countdown timer
    energyConfig: {
      maxEnergy: 90,
      switchCost: 45
    },
    scoreConfig: {
      fairyPoints: 200,
      switchPoints: 100,
      clearBonus: 500,
      timeBonusPerSecond: 8
    },
    theme: {
      skyTop: "#090418",
      skyMid: "#1e0f42",
      skyHorizon: "#3b1b6b",
      skyGlow: "rgba(251, 191, 36, 0.28)",
      moon: { x: 0.5, y: 0.14, radius: 42, core: "#fff7db", halo: "rgba(251, 191, 36, 0.36)" },
      farMountains: "#1a0e3a",
      midMountains: "#15123b",
      nearHills: "#120d2e",
      groundTop: "#241954",
      groundBottom: "#0b071e",
      grassHighlight: "#facc15",
      mistColor: "rgba(232, 190, 255, 0.16)",
      fireflyColors: ["#fde68a", "#93c5fd", "#f0abfc"],
      accentGlow: "#fbbf24",
      landmark: "castle",
      treeColor: "#140d33",
      floraColors: ["#fde68a", "#93c5fd", "#f0abfc"]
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
      id: "blue",
      col: 1,
      row: 1,
      ...cellCenter(1, 1),
      color: "#60a5fa",
      requiresInteract: true,
      targetBarrier: { col: 5, row: 3, ...cellCenter(5, 3) },
      activated: false
    },
    runeSwitches: [
      {
        id: "blue",
        col: 1,
        row: 1,
        ...cellCenter(1, 1),
        color: "#60a5fa",
        label: "SAPPHIRE",
        requiresInteract: true,
        targetBarrier: { col: 5, row: 3, ...cellCenter(5, 3) },
        activated: false
      },
      {
        id: "amethyst",
        col: 7,
        row: 1,
        ...cellCenter(7, 1),
        color: "#fbbf24",
        label: "ROYAL",
        requiresInteract: true,
        targetBarrier: { col: 10, row: 4, ...cellCenter(10, 4) },
        activated: false
      }
    ],
    barriers: {
      runeGate: { tile: 5, col: 5, row: 3, ...cellCenter(5, 3), color: "#60a5fa" },
      amethystGate: { tile: 6, col: 10, row: 4, ...cellCenter(10, 4), color: "#fbbf24" },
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
      speed: 172,
      color: "#fde68a",
      wingColor: "#e0e7ff",
      palette: {
        glow: "#fde68a",
        wingOuter: "#c084fc",
        wingInner: "#ffffff",
        dress: "#4f46e5",
        dressTrim: "#fef08a",
        hair: "#fde047",
        skin: "#ffebd9"
      }
    },
    fairies: [
      {
        id: 1,
        name: "Celeste",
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
          dressTrim: "#fef08a",
          hair: "#93c5fd",
          skin: "#ffebd9"
        }
      },
      {
        id: 2,
        name: "Aurelia",
        col: 7,
        row: 7,
        ...cellCenter(7, 7),
        color: "#fbbf24",
        wingColor: "#fef3c7",
        state: "trapped",
        rescued: false,
        palette: {
          glow: "#fbbf24",
          wingOuter: "#fde68a",
          wingInner: "#fffbeb",
          dress: "#d97706",
          dressTrim: "#fef9c3",
          hair: "#fde047",
          skin: "#ffebd9"
        }
      },
      {
        id: 3,
        name: "Nyx",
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
          dress: "#a21caf",
          dressTrim: "#fde68a",
          hair: "#f0abfc",
          skin: "#ffebd9"
        }
      },
      {
        id: 4,
        name: "Solana",
        col: 13,
        row: 7,
        ...cellCenter(13, 7),
        color: "#38bdf8",
        wingColor: "#e0f2fe",
        state: "trapped",
        rescued: false,
        palette: {
          glow: "#38bdf8",
          wingOuter: "#fde68a",
          wingInner: "#f0f9ff",
          dress: "#4338ca",
          dressTrim: "#fde68a",
          hair: "#7dd3fc",
          skin: "#ffebd9"
        }
      }
    ],
    platforms: [],
    movingStones: [
      {
        id: "kstone1",
        fromX: cellCenter(1, 5).x,
        fromY: cellCenter(1, 5).y,
        toX: cellCenter(5, 5).x,
        toY: cellCenter(5, 5).y,
        speed: 0.44,
        radius: 14,
        phase: 0.2,
        color: "#fbbf24"
      },
      {
        id: "kstone2",
        fromX: cellCenter(6, 3).x,
        fromY: cellCenter(6, 3).y,
        toX: cellCenter(9, 3).x,
        toY: cellCenter(9, 3).y,
        speed: 0.48,
        radius: 14,
        phase: 1.8,
        color: "#c084fc"
      }
    ],
    tempBarriers: [
      {
        id: "ktemp1",
        col: 3,
        row: 5,
        ...cellCenter(3, 5),
        openDuration: 2.3,
        closedDuration: 1.9,
        phase: 0.0,
        color: "#fbbf24"
      },
      {
        id: "ktemp2",
        col: 11,
        row: 3,
        ...cellCenter(11, 3),
        openDuration: 2.3,
        closedDuration: 1.9,
        phase: 1.6,
        color: "#818cf8"
      }
    ],
    obstacles: []
  });
})(window);
