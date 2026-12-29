/* ==========================================================================
   Fairy Rescue - Level 1 Single-Screen Enchanted Forest Maze Renderer
   Draws a vibrant, readable top-down fantasy forest environment containing
   colorful trees, flowers, grass, mossy rune stones, magical glowing/growing
   plants, clear rescue path trail, trapped fairies, start marker, and portal.
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});

  class Level1ForestRenderer {
    constructor(width, height) {
      this.width = width;
      this.height = height;

      this.treePalettes = [
        // Emerald / Mint
        { shadow: "#0d3b32", base: "#1b7a5e", mid: "#2eb886", highlight: "#8cf5c8", blossom: "#ffe680" },
        // Enchanted Teal / Cyan
        { shadow: "#0c3542", base: "#176978", mid: "#28a9b3", highlight: "#8ef9ff", blossom: "#f9a8d4" },
        // Cherry Blossom / Rose
        { shadow: "#471e3f", base: "#993d75", mid: "#df6ca8", highlight: "#ffd1e8", blossom: "#fff4b8" },
        // Autumn Sun / Gold-Amber
        { shadow: "#4a2c14", base: "#a85c1e", mid: "#e69a2e", highlight: "#ffe28a", blossom: "#fff7dc" },
        // Mystic Lavender / Plum
        { shadow: "#2d1d4d", base: "#613e9e", mid: "#9d6de0", highlight: "#e0c3ff", blossom: "#8ef9ff" }
      ];

      this.borderTrees = this._createBorderTrees();
      this.growingVines = this._createGrowingVines();
      this.grassTufts = this._createGrassTufts();
      this.fireflies = this._createFireflies(28);
      this.mistWisps = [
        { x: 110, y: 495, rx: 165, ry: 48, speed: 0.45, color: "rgba(126, 249, 255, 0.08)" },
        { x: 840, y: 490, rx: 175, ry: 46, speed: -0.38, color: "rgba(249, 168, 212, 0.075)" },
        { x: 480, y: 78, rx: 240, ry: 36, speed: 0.28, color: "rgba(110, 247, 198, 0.065)" }
      ];
    }

    _hash(a, b) {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
      return s - Math.floor(s);
    }

    _createBorderTrees() {
      const trees = [];
      // Left & right lush framing trees outside the 80px margins
      for (let i = 0; i < 9; i++) {
        const y = 74 + i * 54;
        trees.push({
          x: 24 + (i % 2) * 14,
          y,
          r: 28 + (i % 3) * 6,
          paletteIndex: i % this.treePalettes.length,
          phase: i * 0.9
        });
        trees.push({
          x: this.width - 24 - ((i + 1) % 2) * 14,
          y,
          r: 28 + ((i + 1) % 3) * 6,
          paletteIndex: (i + 2) % this.treePalettes.length,
          phase: i * 1.1 + 1.2
        });
      }
      return trees;
    }

    _createGrowingVines() {
      const vines = [];
      // Decorative growing plants tucked along top/bottom framing edges
      for (let i = 0; i < 12; i++) {
        vines.push({
          x: 112 + i * 67,
          y: i % 2 === 0 ? 64 : 522,
          dir: i % 2 === 0 ? -1 : 1,
          height: 16 + (i % 3) * 7,
          color: ["#67f0b6", "#f472b6", "#ffd166", "#7ef9ff"][i % 4],
          phase: i * 0.75
        });
      }
      return vines;
    }

    _createGrassTufts() {
      const tufts = [];
      for (let i = 0; i < 56; i++) {
        tufts.push({
          rx: this._hash(i, 1.3),
          ry: this._hash(i, 2.7),
          h: 4 + (i % 3) * 2,
          phase: i * 0.65
        });
      }
      return tufts;
    }

    _createFireflies(count) {
      const list = [];
      const colors = ["#ffe58f", "#7ef9ff", "#f9a8d4", "#8cf5c8"];
      for (let i = 0; i < count; i++) {
        list.push({
          baseX: 60 + this._hash(i, 4.1) * (this.width - 120),
          baseY: 58 + this._hash(i, 8.9) * (this.height - 96),
          ampX: 16 + (i % 4) * 9,
          ampY: 12 + (i % 3) * 8,
          speed: 0.45 + this._hash(i, 3.3) * 0.65,
          phase: this._hash(i, 6.2) * Math.PI * 2,
          radius: 1.5 + (i % 3) * 0.9,
          color: colors[i % colors.length]
        });
      }
      return list;
    }

    render(ctx, level, elapsedTime) {
      const maze = level.maze;
      if (!maze) return;

      ctx.clearRect(0, 0, this.width, this.height);

      // 1. Enchanted forest fantasy atmosphere backdrop
      this._drawBackdrop(ctx, elapsedTime);

      // 2. Soft sunlit/moonlit beams diagonally crossing the clearing
      this._drawLightRays(ctx, elapsedTime);

      // 3. Outer framing forest border & clearing rim
      this._drawClearingFrame(ctx, maze);

      // 4. Walkable mossy forest floor & grass details
      this._drawFloor(ctx, maze, elapsedTime);

      // 5. Luminous fairy rescue path guiding the player clearly
      this._drawRescuePath(ctx, maze, elapsedTime);

      // 6. Start clearing pedestal & spinning rescue portal
      this._drawStartMarker(ctx, level.spawn, elapsedTime);
      this._drawGoalPortal(ctx, level.goal, elapsedTime);

      // 7. Ground-level drop shadows for maze walls (for crisp depth & readability)
      this._drawWallShadows(ctx, maze);

      // 8. Maze obstacles row-by-row: colorful trees, mossy rune stones, magical plants
      this._drawMazeObjects(ctx, maze, elapsedTime);

      // 9. Trapped fairies inside glowing crystal bubbles
      this._drawFairies(ctx, level.fairies || [], elapsedTime);

      // 10. Colorful outer framing trees & animated growing vines
      this._drawBorderDecor(ctx, elapsedTime);

      // 11. Atmospheric drifting mist, floating fireflies & edge vignette
      this._drawMistWisps(ctx, elapsedTime);
      this._drawFireflies(ctx, elapsedTime);
      this._drawVignette(ctx);
    }

    _drawBackdrop(ctx, elapsedTime) {
      // Rich enchanted twilight forest gradient
      const bg = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.48,
        60,
        this.width * 0.5,
        this.height * 0.52,
        this.width * 0.68
      );
      bg.addColorStop(0, "#1d5b4e");
      bg.addColorStop(0.55, "#103242");
      bg.addColorStop(1, "#09172a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.width, this.height);

      // Subtle glowing canopy aura accents in corners
      const pulse = 0.85 + 0.15 * Math.sin(elapsedTime * 0.9);
      const auras = [
        { x: 110, y: 110, r: 220, color: `rgba(110, 247, 198, ${0.14 * pulse})` },
        { x: 850, y: 110, r: 240, color: `rgba(192, 132, 252, ${0.16 * pulse})` },
        { x: 860, y: 470, r: 210, color: `rgba(249, 168, 212, ${0.12 * pulse})` },
        { x: 90, y: 470, r: 210, color: `rgba(255, 224, 130, ${0.11 * pulse})` }
      ];
      auras.forEach((a) => {
        const g = ctx.createRadialGradient(a.x, a.y, 12, a.x, a.y, a.r);
        g.addColorStop(0, a.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, this.width, this.height);
      });
    }

    _drawLightRays(ctx, elapsedTime) {
      const sway = Math.sin(elapsedTime * 0.4) * 18;
      ctx.save();
      ctx.globalCompositeOperation = "screen";

      const rays = [
        { x: 220, w: 120, alpha: 0.055 },
        { x: 520, w: 155, alpha: 0.065 },
        { x: 760, w: 110, alpha: 0.05 }
      ];

      rays.forEach((r) => {
        const grad = ctx.createLinearGradient(r.x, 0, r.x + 120, this.height);
        grad.addColorStop(0, `rgba(255, 244, 196, ${r.alpha})`);
        grad.addColorStop(0.55, `rgba(126, 249, 255, ${r.alpha * 0.55})`);
        grad.addColorStop(1, "rgba(126, 249, 255, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(r.x + sway, 0);
        ctx.lineTo(r.x + r.w + sway, 0);
        ctx.lineTo(r.x + r.w + 150 + sway, this.height);
        ctx.lineTo(r.x + 90 + sway, this.height);
        ctx.closePath();
        ctx.fill();
      });

      ctx.restore();
    }

    _drawClearingFrame(ctx, maze) {
      const x = maze.offsetX - 8;
      const y = maze.offsetY - 8;
      const w = maze.cols * maze.tileSize + 16;
      const h = maze.rows * maze.tileSize + 16;

      ctx.save();
      // Outer magical luminous rim
      ctx.shadowColor = "rgba(103, 240, 182, 0.35)";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#0e302c";
      this._roundRect(ctx, x, y, w, h, 20);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(130, 245, 205, 0.42)";
      this._roundRect(ctx, x, y, w, h, 20);
      ctx.stroke();
      ctx.restore();
    }

    _drawFloor(ctx, maze, elapsedTime) {
      const ts = maze.tileSize;
      const ox = maze.offsetX;
      const oy = maze.offsetY;

      ctx.save();
      this._roundRect(ctx, ox, oy, maze.cols * ts, maze.rows * ts, 14);
      ctx.clip();

      // Base lush enchanted meadow gradient
      const floorGrad = ctx.createLinearGradient(ox, oy, ox + maze.cols * ts, oy + maze.rows * ts);
      floorGrad.addColorStop(0, "#1d5b49");
      floorGrad.addColorStop(0.5, "#236b52");
      floorGrad.addColorStop(1, "#1c544b");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(ox, oy, maze.cols * ts, maze.rows * ts);

      // Subtle tile variation so the grid feels handcrafted & easy to read
      for (let r = 0; r < maze.rows; r++) {
        for (let c = 0; c < maze.cols; c++) {
          const tx = ox + c * ts;
          const ty = oy + r * ts;
          const tile = maze.grid[r][c];
          const n = this._hash(c, r);

          if (tile === 0) {
            // Soft sunlit walkable moss floor tile
            ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(74, 186, 134, 0.24)" : "rgba(54, 158, 120, 0.16)";
            this._roundRect(ctx, tx + 2, ty + 2, ts - 4, ts - 4, 8);
            ctx.fill();

            // Warm stepping stone on some open tiles
            if (n > 0.34 && n < 0.88) {
              ctx.fillStyle = "rgba(218, 224, 212, 0.22)";
              ctx.beginPath();
              ctx.ellipse(tx + ts * 0.5 + (n - 0.6) * 10, ty + ts * 0.52, 10, 7, (n - 0.5) * 0.6, 0, Math.PI * 2);
              ctx.fill();
            }

            // Tiny colorful petal / clover speck on walkable tile corners
            if (n > 0.72) {
              const fc = ["#ffe680", "#f9a8d4", "#8ef9ff", "#c4b5fd"][Math.floor(n * 17) % 4];
              ctx.fillStyle = fc;
              ctx.globalAlpha = 0.7;
              ctx.beginPath();
              ctx.arc(tx + 9, ty + 11, 2.2, 0, Math.PI * 2);
              ctx.arc(tx + 14, ty + 8, 1.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;
            }
          } else {
            // Deeper mossy shade beneath obstacle cells
            ctx.fillStyle = "rgba(8, 30, 28, 0.38)";
            ctx.fillRect(tx, ty, ts, ts);
          }
        }
      }

      // Gentle swaying grass blades across open spaces
      ctx.strokeStyle = "rgba(130, 245, 190, 0.42)";
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      this.grassTufts.forEach((g) => {
        const c = Math.floor(g.rx * maze.cols);
        const r = Math.floor(g.ry * maze.rows);
        if (maze.grid[r] && maze.grid[r][c] === 0) {
          const x = ox + g.rx * maze.cols * ts;
          const y = oy + g.ry * maze.rows * ts;
          const sway = Math.sin(elapsedTime * 1.9 + g.phase) * 2.2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + sway * 0.5, y - g.h, x + sway, y - g.h - 2);
          ctx.moveTo(x + 3, y + 1);
          ctx.quadraticCurveTo(x + 4 + sway * 0.4, y - g.h * 0.8, x + 5 + sway, y - g.h);
          ctx.stroke();
        }
      });

      ctx.restore();
    }

    _drawRescuePath(ctx, maze, elapsedTime) {
      const path = maze.rescuePath;
      if (!path || path.length < 2) return;

      const ts = maze.tileSize;
      const toPt = ([c, r]) => ({
        x: maze.offsetX + c * ts + ts / 2,
        y: maze.offsetY + r * ts + ts / 2
      });

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Soft warm earthy-gold path aura underneath
      ctx.beginPath();
      path.forEach((cell, idx) => {
        const p = toPt(cell);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = "rgba(255, 224, 130, 0.16)";
      ctx.lineWidth = 18;
      ctx.stroke();

      // Animated dashed glowing fairy-dust trail
      ctx.setLineDash([7, 13]);
      ctx.lineDashOffset = -elapsedTime * 28;
      ctx.strokeStyle = "rgba(255, 240, 168, 0.68)";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#ffe58f";
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;

      // Traveling luminous sparkle dot gliding along the rescue route
      const totalSegs = path.length - 1;
      const travel = (elapsedTime * 2.2) % totalSegs;
      const segIdx = Math.floor(travel);
      const frac = travel - segIdx;
      const p1 = toPt(path[segIdx]);
      const p2 = toPt(path[segIdx + 1]);
      const sx = p1.x + (p2.x - p1.x) * frac;
      const sy = p1.y + (p2.y - p1.y) * frac;

      const spark = ctx.createRadialGradient(sx, sy, 1, sx, sy, 14);
      spark.addColorStop(0, "#ffffff");
      spark.addColorStop(0.45, "rgba(126, 249, 255, 0.8)");
      spark.addColorStop(1, "rgba(126, 249, 255, 0)");
      ctx.fillStyle = spark;
      ctx.beginPath();
      ctx.arc(sx, sy, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawWallShadows(ctx, maze) {
      const ts = maze.tileSize;
      ctx.save();
      ctx.fillStyle = "rgba(4, 16, 20, 0.34)";
      for (let r = 0; r < maze.rows; r++) {
        for (let c = 0; c < maze.cols; c++) {
          if (maze.grid[r][c] === 0) continue;
          const cx = maze.offsetX + c * ts + ts / 2;
          const cy = maze.offsetY + r * ts + ts / 2 + 5;
          ctx.beginPath();
          ctx.ellipse(cx, cy, ts * 0.46, ts * 0.4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawMazeObjects(ctx, maze, elapsedTime) {
      const ts = maze.tileSize;
      for (let r = 0; r < maze.rows; r++) {
        for (let c = 0; c < maze.cols; c++) {
          const tile = maze.grid[r][c];
          if (tile === 0) continue;

          const cx = maze.offsetX + c * ts + ts / 2;
          const cy = maze.offsetY + r * ts + ts / 2;
          const seed = this._hash(c + 3, r + 7);

          if (tile === 1) {
            this._drawColorfulTree(ctx, cx, cy, ts * 0.48, c, r, elapsedTime);
          } else if (tile === 2) {
            this._drawMossyRuneStone(ctx, cx, cy, ts * 0.42, seed, elapsedTime);
          } else if (tile === 3) {
            this._drawMagicalPlant(ctx, cx, cy, ts * 0.42, seed, elapsedTime);
          }
        }
      }
    }

    _drawColorfulTree(ctx, cx, cy, radius, col, row, elapsedTime) {
      const palette = this.treePalettes[(col * 3 + row * 2) % this.treePalettes.length];
      const swayX = Math.sin(elapsedTime * 1.4 + col * 0.8 + row * 0.6) * 1.4;

      ctx.save();
      ctx.translate(cx + swayX, cy);

      // Base shadowed foliage puffs
      ctx.fillStyle = palette.shadow;
      ctx.beginPath();
      ctx.arc(0, 4, radius * 0.92, 0, Math.PI * 2);
      ctx.fill();

      // Main leafy canopy cluster
      ctx.fillStyle = palette.base;
      ctx.beginPath();
      ctx.arc(-radius * 0.36, 1, radius * 0.56, 0, Math.PI * 2);
      ctx.arc(radius * 0.36, 1, radius * 0.54, 0, Math.PI * 2);
      ctx.arc(0, -radius * 0.25, radius * 0.62, 0, Math.PI * 2);
      ctx.fill();

      // Bright mid-tone leaves
      ctx.fillStyle = palette.mid;
      ctx.beginPath();
      ctx.arc(-radius * 0.2, -radius * 0.16, radius * 0.44, 0, Math.PI * 2);
      ctx.arc(radius * 0.22, -radius * 0.1, radius * 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit canopy crown highlight
      ctx.fillStyle = palette.highlight;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(-radius * 0.14, -radius * 0.32, radius * 0.26, 0, Math.PI * 2);
      ctx.fill();

      // Tiny blooming blossoms / fairy berries on canopy
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = palette.blossom;
      const dots = [
        [-radius * 0.42, -radius * 0.05],
        [radius * 0.34, -radius * 0.24],
        [radius * 0.12, radius * 0.24]
      ];
      dots.forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    _drawMossyRuneStone(ctx, cx, cy, r, seed, elapsedTime) {
      ctx.save();
      ctx.translate(cx, cy);

      // Sculpted slate/lilac boulder shape
      const rockGrad = ctx.createLinearGradient(-r, -r, r, r);
      rockGrad.addColorStop(0, "#9aa8c4");
      rockGrad.addColorStop(0.55, "#67728f");
      rockGrad.addColorStop(1, "#3b4259");
      ctx.fillStyle = rockGrad;

      ctx.beginPath();
      ctx.moveTo(-r * 0.85, r * 0.3);
      ctx.quadraticCurveTo(-r * 0.95, -r * 0.72, -r * 0.12, -r * 0.86);
      ctx.quadraticCurveTo(r * 0.86, -r * 0.82, r * 0.92, r * 0.22);
      ctx.quadraticCurveTo(r * 0.65, r * 0.88, -r * 0.1, r * 0.82);
      ctx.quadraticCurveTo(-r * 0.75, r * 0.82, -r * 0.85, r * 0.3);
      ctx.closePath();
      ctx.fill();

      // Soft rim highlight
      ctx.strokeStyle = "rgba(220, 232, 255, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Velvety emerald moss cap
      ctx.fillStyle = "#48d19e";
      ctx.beginPath();
      ctx.ellipse(-r * 0.12, -r * 0.48, r * 0.54, r * 0.28, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8cf5c8";
      ctx.beginPath();
      ctx.ellipse(-r * 0.22, -r * 0.54, r * 0.26, r * 0.13, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Glowing ancient rune carving pulsing gently
      const runeColor = seed > 0.5 ? "#7ef9ff" : "#ffe680";
      const glow = 0.55 + 0.45 * Math.sin(elapsedTime * 2.1 + seed * 10);
      ctx.strokeStyle = runeColor;
      ctx.shadowColor = runeColor;
      ctx.shadowBlur = 10;
      ctx.globalAlpha = glow;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.1);
      ctx.lineTo(r * 0.22, r * 0.22);
      ctx.lineTo(0, r * 0.52);
      ctx.lineTo(-r * 0.22, r * 0.22);
      ctx.closePath();
      ctx.stroke();

      ctx.restore();
    }

    _drawMagicalPlant(ctx, cx, cy, r, seed, elapsedTime) {
      // Growing/breathing animation
      const bloom = 0.88 + 0.12 * Math.sin(elapsedTime * 2.0 + seed * 8);
      const sway = Math.sin(elapsedTime * 1.7 + seed * 6) * 2;
      const capColor = seed > 0.66 ? "#f472b6" : seed > 0.33 ? "#7ef9ff" : "#c084fc";
      const dotColor = seed > 0.66 ? "#fff3b0" : "#ffffff";

      ctx.save();
      ctx.translate(cx, cy + 4);

      // Base glowing fern leaves fanning outward
      ctx.fillStyle = "#1fa87b";
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.rotate(i * 0.42 + sway * 0.03);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.52, r * 0.2, r * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Soft bioluminescent aura behind flower/mushroom
      const aura = ctx.createRadialGradient(0, -r * 0.35, 2, 0, -r * 0.35, r * 1.25);
      aura.addColorStop(0, capColor);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.38 * bloom;
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -r * 0.35, r * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (seed > 0.48) {
        // Glowing Magical Mushroom Trio
        ctx.fillStyle = "#f2f7f5";
        ctx.fillRect(-3 + sway * 0.4, -r * 0.46, 6, r * 0.58);

        ctx.fillStyle = capColor;
        ctx.shadowColor = capColor;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(sway * 0.5, -r * 0.42, r * 0.58 * bloom, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(-5 + sway * 0.5, -r * 0.62, 2.2, 0, Math.PI * 2);
        ctx.arc(4 + sway * 0.5, -r * 0.66, 1.8, 0, Math.PI * 2);
        ctx.arc(1 + sway * 0.5, -r * 0.52, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Blooming Crystal Star-Flower
        ctx.save();
        ctx.translate(sway * 0.5, -r * 0.3);
        ctx.rotate(elapsedTime * 0.35 + seed * 4);
        ctx.fillStyle = capColor;
        ctx.shadowColor = capColor;
        ctx.shadowBlur = 10;
        for (let p = 0; p < 5; p++) {
          ctx.rotate((Math.PI * 2) / 5);
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.36 * bloom, r * 0.2, r * 0.38 * bloom, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#fff7c2";
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }

    _drawStartMarker(ctx, spawn, elapsedTime) {
      if (!spawn) return;
      const pulse = 0.8 + 0.2 * Math.sin(elapsedTime * 2.6);

      ctx.save();
      ctx.translate(spawn.x, spawn.y);

      // Soft warm golden clearing ring
      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 26 * pulse);
      glow.addColorStop(0, "rgba(255, 240, 150, 0.72)");
      glow.addColorStop(1, "rgba(255, 240, 150, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ffe680";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny inner compass star
      ctx.fillStyle = "#fffdf0";
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + elapsedTime * 0.4;
        const rad = i % 2 === 0 ? 8 : 3.2;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();

      // Crisp micro label
      ctx.font = "700 8px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff6cc";
      ctx.fillText("START", 0, 24);
      ctx.restore();
    }

    _drawGoalPortal(ctx, goal, elapsedTime) {
      if (!goal) return;

      ctx.save();
      ctx.translate(goal.x, goal.y);

      // Radiant multi-color portal bloom
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 32);
      aura.addColorStop(0, "rgba(255, 255, 255, 0.9)");
      aura.addColorStop(0.4, "rgba(126, 249, 255, 0.65)");
      aura.addColorStop(0.75, "rgba(192, 132, 252, 0.35)");
      aura.addColorStop(1, "rgba(192, 132, 252, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();

      // Spinning outer rune ring
      ctx.save();
      ctx.rotate(elapsedTime * 1.4);
      ctx.strokeStyle = "#7ef9ff";
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Counter-spinning inner ring
      ctx.save();
      ctx.rotate(-elapsedTime * 2.1);
      ctx.strokeStyle = "#ffe680";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Bright portal core
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#7ef9ff";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Subtle micro label
      ctx.font = "700 8px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#d9fbff";
      ctx.fillText("EXIT", 0, 26);
      ctx.restore();
    }

    _drawFairies(ctx, fairies, elapsedTime) {
      fairies.forEach((f, idx) => {
        if (f.rescued) return;
        const bob = Math.sin(elapsedTime * 2.8 + idx * 1.9) * 3.5;
        const flap = Math.sin(elapsedTime * 16 + idx * 1.3) * 0.35 + 0.78;
        const x = f.x;
        const y = f.y + bob;

        ctx.save();
        ctx.translate(x, y);

        // Luminous fairy aura
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        glow.addColorStop(0, f.color);
        glow.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();

        // Fluttering translucent wings
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = f.wingColor;

        ctx.save();
        ctx.rotate(-0.3 * flap);
        ctx.beginPath();
        ctx.ellipse(-8, -2, 8.5, 4.4 * flap, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.rotate(0.3 * flap);
        ctx.beginPath();
        ctx.ellipse(8, -2, 8.5, 4.4 * flap, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Fairy luminous body core
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = f.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Shimmering crystal bubble ring around trapped fairy
        ctx.strokeStyle = "rgba(235, 252, 255, 0.68)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.stroke();

        // Specular glint on bubble
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(-6, -6, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      });
    }

    _drawBorderDecor(ctx, elapsedTime) {
      // Colorful framing forest canopy trees outside the maze walls
      this.borderTrees.forEach((t) => {
        const pal = this.treePalettes[t.paletteIndex];
        const sway = Math.sin(elapsedTime * 1.1 + t.phase) * 1.8;

        ctx.save();
        ctx.translate(t.x + sway, t.y);

        ctx.fillStyle = pal.shadow;
        ctx.beginPath();
        ctx.arc(0, 3, t.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.base;
        ctx.beginPath();
        ctx.arc(-3, -2, t.r * 0.85, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.mid;
        ctx.beginPath();
        ctx.arc(-5, -5, t.r * 0.56, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.blossom;
        ctx.beginPath();
        ctx.arc(t.r * 0.25, -t.r * 0.2, 2.6, 0, Math.PI * 2);
        ctx.arc(-t.r * 0.35, t.r * 0.12, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Animated growing magical vines & sprouting flowers along top & bottom edges
      this.growingVines.forEach((v) => {
        const grow = 0.65 + 0.35 * Math.sin(elapsedTime * 1.3 + v.phase);
        const h = v.height * grow;
        const sway = Math.sin(elapsedTime * 1.8 + v.phase) * 4;

        ctx.save();
        ctx.translate(v.x, v.y);

        ctx.strokeStyle = "#5ef2c8";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(sway, v.dir * h * 0.5, sway * 0.8, v.dir * h);
        ctx.stroke();

        // Sprouting glowing bud
        ctx.fillStyle = v.color;
        ctx.shadowColor = v.color;
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.arc(sway * 0.8, v.dir * h, 3.6 * grow + 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    _drawMistWisps(ctx, elapsedTime) {
      ctx.save();
      this.mistWisps.forEach((m) => {
        const dx = Math.sin(elapsedTime * m.speed) * 28;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.ellipse(m.x + dx, m.y, m.rx, m.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    _drawFireflies(ctx, elapsedTime) {
      ctx.save();
      this.fireflies.forEach((f) => {
        const x = f.baseX + Math.sin(elapsedTime * f.speed + f.phase) * f.ampX;
        const y = f.baseY + Math.cos(elapsedTime * f.speed * 1.2 + f.phase) * f.ampY;
        const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(elapsedTime * 2.6 + f.phase));

        const g = ctx.createRadialGradient(x, y, 0.5, x, y, f.radius * 4.2);
        g.addColorStop(0, f.color);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = glow * 0.78;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, f.radius * 4.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = Math.min(1, glow + 0.15);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, f.radius * 0.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    _drawVignette(ctx) {
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.34,
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.65
      );
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(4, 10, 22, 0.44)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  FairyRescue.Level1ForestRenderer = Level1ForestRenderer;
})(window);
