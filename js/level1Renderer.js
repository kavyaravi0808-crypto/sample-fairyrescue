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
        const y = 64 + i * 54;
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
          y: i % 2 === 0 ? 54 : 508,
          dir: i % 2 === 0 ? -1 : 1,
          height: 14 + (i % 3) * 5,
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

    render(ctx, level, elapsedTime, runtime) {
      const maze = level.maze;
      if (!maze) return;

      const activeGrid = (runtime && runtime.grid) || maze.grid;
      const fairies = (runtime && runtime.fairies) || level.fairies || [];
      const rescuedCount = fairies.filter((f) => f.rescued).length;
      const totalFairies = fairies.length || level.fairyTarget || 3;
      const runeSwitch = (runtime && runtime.runeSwitch) || level.runeSwitch;
      const barrierEffects = (runtime && runtime.barrierEffects) || null;
      const rescueAnimations = (runtime && runtime.rescueAnimations) || [];
      const exitOpen = rescuedCount >= totalFairies;
      const gateOpen = runeSwitch ? runeSwitch.activated : true;

      ctx.clearRect(0, 0, this.width, this.height);

      // 1. Enchanted forest fantasy atmosphere backdrop
      this._drawBackdrop(ctx, elapsedTime);

      // 2. Soft sunlit/moonlit beams diagonally crossing the clearing
      this._drawLightRays(ctx, elapsedTime);

      // 3. Outer framing forest border & clearing rim
      this._drawClearingFrame(ctx, maze);

      // 4. Walkable mossy forest floor & grass details (uses activeGrid so unlocked tiles glow open!)
      this._drawFloor(ctx, maze, activeGrid, elapsedTime);

      // 5. Subtle puzzle link between Rune Switch & Crystal Barrier (only while locked)
      if (runeSwitch && !gateOpen) {
        this._drawSwitchLink(ctx, runeSwitch, elapsedTime);
      }

      // 6. Rune Pressure Switch floor medallion
      if (runeSwitch) {
        this._drawRuneSwitch(ctx, runeSwitch, elapsedTime);
      }

      // 7. Start clearing pedestal & Exit Rescue Portal (reacts to rescuedCount!)
      this._drawStartMarker(ctx, level.spawn, elapsedTime);
      this._drawGoalPortal(ctx, level.goal, elapsedTime, exitOpen, rescuedCount, totalFairies);

      // 8. Ground-level drop shadows for solid walls/stones/plants
      this._drawWallShadows(ctx, maze, activeGrid);

      // 9. Maze obstacles & magical barriers (trees, rune stones, plants, forcefield gates)
      this._drawMazeObjects(ctx, maze, activeGrid, elapsedTime, rescuedCount, totalFairies, barrierEffects);

      // 9b. Expanding arcane collision ripple rings on touched barriers
      if (barrierEffects && barrierEffects.ripples && barrierEffects.ripples.length) {
        this._drawBarrierRipples(ctx, barrierEffects.ripples);
      }

      // 10. Hero Fairy dust trail & burst sparkles
      if (runtime && runtime.dustTrail) {
        runtime.dustTrail.render(ctx);
      }

      // 11. Trapped & rescued/following fairies
      this._drawFairies(ctx, fairies, elapsedTime);

      // 11b. Bubble-pop rescue burst & floating "RESCUED! +100" animations
      if (rescueAnimations.length) {
        this._drawRescueAnimations(ctx, rescueAnimations);
      }

      // 12. Animated Hero Fairy character (+ brief barrier-touch glow aura)
      const hero = (runtime && runtime.player) || level.playerStart;
      if (hero && hero.bumpGlow > 0.02) {
        this._drawHeroBumpGlow(ctx, hero);
      }
      if (hero && FairyRescue.FairySprite) {
        FairyRescue.FairySprite.draw(ctx, hero, elapsedTime, {
          role: "hero",
          vx: hero.vx || 0,
          vy: hero.vy || 0,
          scale: 1.06,
          label: "HERO"
        });
      }

      // 13. Colorful outer framing trees & animated growing vines
      this._drawBorderDecor(ctx, elapsedTime);

      // 14. Atmospheric drifting mist, floating fireflies & edge vignette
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

    _drawFloor(ctx, maze, activeGrid, elapsedTime) {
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

      // Subtle tile variation so the puzzle corridors pop clearly
      for (let r = 0; r < maze.rows; r++) {
        for (let c = 0; c < maze.cols; c++) {
          const tx = ox + c * ts;
          const ty = oy + r * ts;
          const tile = activeGrid[r][c];
          const n = this._hash(c, r);

          if (tile === 0) {
            // Soft sunlit walkable moss floor tile
            ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(74, 186, 134, 0.25)" : "rgba(54, 158, 120, 0.16)";
            this._roundRect(ctx, tx + 2, ty + 2, ts - 4, ts - 4, 8);
            ctx.fill();

            // Subtle warm stepping stones
            if (n > 0.36 && n < 0.86) {
              ctx.fillStyle = "rgba(222, 228, 214, 0.22)";
              ctx.beginPath();
              ctx.ellipse(tx + ts * 0.5 + (n - 0.6) * 10, ty + ts * 0.52, 10, 7, (n - 0.5) * 0.6, 0, Math.PI * 2);
              ctx.fill();
            }

            // Tiny colorful petal / clover speck on walkable tile corners
            if (n > 0.74) {
              const fc = ["#ffe680", "#f9a8d4", "#8ef9ff", "#c4b5fd"][Math.floor(n * 17) % 4];
              ctx.fillStyle = fc;
              ctx.globalAlpha = 0.72;
              ctx.beginPath();
              ctx.arc(tx + 9, ty + 11, 2.2, 0, Math.PI * 2);
              ctx.arc(tx + 14, ty + 8, 1.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;
            }
          } else if (tile === 4 || tile === 5) {
            // Luminous threshold floor beneath active magical barrier
            ctx.fillStyle = tile === 5 ? "rgba(103, 232, 249, 0.16)" : "rgba(232, 121, 249, 0.16)";
            this._roundRect(ctx, tx + 2, ty + 2, ts - 4, ts - 4, 8);
            ctx.fill();
          } else {
            // Deeper mossy shade beneath solid obstacle cells
            ctx.fillStyle = "rgba(8, 30, 28, 0.42)";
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
        if (activeGrid[r] && activeGrid[r][c] === 0) {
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

    _drawSwitchLink(ctx, runeSwitch, elapsedTime) {
      const t = runeSwitch.targetBarrier;
      if (!t) return;

      ctx.save();
      ctx.setLineDash([4, 12]);
      ctx.lineDashOffset = -elapsedTime * 22;
      ctx.strokeStyle = "rgba(103, 232, 249, 0.24)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(runeSwitch.x, runeSwitch.y);
      ctx.quadraticCurveTo(
        (runeSwitch.x + t.x) * 0.5,
        Math.min(runeSwitch.y, t.y) + 28,
        t.x,
        t.y
      );
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawRuneSwitch(ctx, sw, elapsedTime) {
      const active = sw.activated;
      const color = active ? "#6ee7b7" : sw.color || "#67e8f9";
      const pulse = 0.72 + 0.28 * Math.sin(elapsedTime * (active ? 1.8 : 3.6));

      ctx.save();
      ctx.translate(sw.x, sw.y);

      // Soft floor radiance
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      glow.addColorStop(0, active ? "rgba(110, 231, 183, 0.45)" : "rgba(103, 232, 249, 0.52)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      // Octagonal carved stone pad
      ctx.fillStyle = active ? "#1b433a" : "#15364a";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating inner rune diamond
      ctx.save();
      ctx.rotate(active ? elapsedTime * 0.4 : elapsedTime * 1.6);
      ctx.strokeStyle = color;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // Core gem dot
      ctx.fillStyle = active ? "#a7f3d0" : "#e0fbff";
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Tiny clear puzzle hint label
      ctx.font = "700 7.5px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = active ? "#a7f3d0" : "#cffafe";
      ctx.fillText(active ? "OPEN" : "RUNE", 0, 23);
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

    _drawWallShadows(ctx, maze, activeGrid) {
      const ts = maze.tileSize;
      ctx.save();
      ctx.fillStyle = "rgba(4, 16, 20, 0.34)";
      for (let r = 0; r < maze.rows; r++) {
        for (let c = 0; c < maze.cols; c++) {
          const t = activeGrid[r][c];
          if (t === 0 || t === 4 || t === 5) continue;
          const cx = maze.offsetX + c * ts + ts / 2;
          const cy = maze.offsetY + r * ts + ts / 2 + 5;
          ctx.beginPath();
          ctx.ellipse(cx, cy, ts * 0.46, ts * 0.4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawMazeObjects(ctx, maze, activeGrid, elapsedTime, rescuedCount, totalFairies, barrierEffects) {
      const ts = maze.tileSize;
      const tileGlow = (barrierEffects && barrierEffects.tileGlow) || {};
      for (let r = 0; r < maze.rows; r++) {
        for (let c = 0; c < maze.cols; c++) {
          const tile = activeGrid[r][c];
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
          } else if (tile === 4) {
            const flare = tileGlow[`${c},${r}`] || 0;
            this._drawExitBarrier(ctx, cx, cy, ts, elapsedTime, rescuedCount, totalFairies, flare);
          } else if (tile === 5) {
            const flare = tileGlow[`${c},${r}`] || 0;
            this._drawRuneBarrier(ctx, cx, cy, ts, elapsedTime, flare);
          }
        }
      }
    }

    _drawBarrierRipples(ctx, ripples) {
      ctx.save();
      for (let i = 0; i < ripples.length; i++) {
        const rip = ripples[i];
        const alpha = Math.max(0, rip.life / rip.maxLife);
        ctx.strokeStyle = rip.color;
        ctx.shadowColor = rip.color;
        ctx.shadowBlur = 12;
        ctx.globalAlpha = alpha * 0.9;
        ctx.lineWidth = 2.6 * alpha + 0.8;
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Bright contact flash center during early frames
        if (alpha > 0.55) {
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = (alpha - 0.55) * 1.6;
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawHeroBumpGlow(ctx, hero) {
      const intensity = hero.bumpGlow || 0;
      const color = hero.bumpColor || "#67e8f9";
      const radius = 26 + (1 - intensity) * 10;
      ctx.save();
      const grad = ctx.createRadialGradient(hero.x, hero.y, 4, hero.x, hero.y, radius);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
      grad.addColorStop(0.5, color);
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.globalAlpha = intensity * 0.65;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hero.x, hero.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawRuneBarrier(ctx, cx, cy, ts, elapsedTime, flare) {
      const f = flare || 0;
      const pulse = 0.72 + 0.28 * Math.sin(elapsedTime * 4.2);
      const shake = f > 0 ? Math.sin(elapsedTime * 55) * f * 2.2 : 0;
      const half = ts * 0.46;

      ctx.save();
      ctx.translate(cx + shake, cy);

      // Extra outer shimmer aura when fairy touches the barrier
      if (f > 0.02) {
        const hitAura = ctx.createRadialGradient(0, 0, 6, 0, 0, half * 1.6);
        hitAura.addColorStop(0, `rgba(165, 243, 252, ${0.55 * f})`);
        hitAura.addColorStop(1, "rgba(103, 232, 249, 0)");
        ctx.fillStyle = hitAura;
        ctx.beginPath();
        ctx.arc(0, 0, half * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing cyan arcane forcefield backdrop
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, half * 1.15);
      grad.addColorStop(0, `rgba(103, 232, 249, ${Math.min(0.9, 0.42 * pulse + f * 0.4)})`);
      grad.addColorStop(1, "rgba(14, 116, 144, 0.16)");
      ctx.fillStyle = grad;
      this._roundRect(ctx, -half, -half, half * 2, half * 2, 10);
      ctx.fill();

      // Side crystal pylons
      ctx.fillStyle = "#164e63";
      ctx.strokeStyle = f > 0.1 ? "#ffffff" : "#67e8f9";
      ctx.lineWidth = 1.6 + f * 0.8;
      ctx.fillRect(-half + 1, -half + 3, 7, half * 2 - 6);
      ctx.strokeRect(-half + 1, -half + 3, 7, half * 2 - 6);
      ctx.fillRect(half - 8, -half + 3, 7, half * 2 - 6);
      ctx.strokeRect(half - 8, -half + 3, 7, half * 2 - 6);

      // Shimmering horizontal laser bars
      ctx.strokeStyle = f > 0.2 ? "#ffffff" : "#a5f3fc";
      ctx.shadowColor = "#67e8f9";
      ctx.shadowBlur = 10 + f * 14;
      ctx.lineWidth = 2.2 + f * 1.1;
      for (let i = -1; i <= 1; i++) {
        const y = i * 10 + Math.sin(elapsedTime * 5 + i) * 1.2;
        ctx.beginPath();
        ctx.moveTo(-half + 8, y);
        ctx.lineTo(half - 8, y);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      // Center diamond rune lock icon matching the Rune Switch
      ctx.fillStyle = "#0e2f44";
      ctx.strokeStyle = "#cffafe";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = f > 0.2 ? "#ffffff" : "#67e8f9";
      ctx.beginPath();
      ctx.arc(0, 0, 2.8 + f * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawExitBarrier(ctx, cx, cy, ts, elapsedTime, rescuedCount, totalFairies, flare) {
      const f = flare || 0;
      const pulse = 0.72 + 0.28 * Math.sin(elapsedTime * 3.8);
      const shake = f > 0 ? Math.sin(elapsedTime * 55) * f * 2.2 : 0;
      const half = ts * 0.46;

      ctx.save();
      ctx.translate(cx + shake, cy);

      // Extra outer violet-gold shield flare when touched
      if (f > 0.02) {
        const hitAura = ctx.createRadialGradient(0, 0, 6, 0, 0, half * 1.6);
        hitAura.addColorStop(0, `rgba(245, 208, 254, ${0.55 * f})`);
        hitAura.addColorStop(1, "rgba(232, 121, 249, 0)");
        ctx.fillStyle = hitAura;
        ctx.beginPath();
        ctx.arc(0, 0, half * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Violet-gold sealed portal shield
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, half * 1.15);
      grad.addColorStop(0, `rgba(232, 121, 249, ${Math.min(0.9, 0.42 * pulse + f * 0.42)})`);
      grad.addColorStop(1, "rgba(88, 28, 135, 0.2)");
      ctx.fillStyle = grad;
      this._roundRect(ctx, -half, -half, half * 2, half * 2, 10);
      ctx.fill();

      // Glowing seal border
      ctx.strokeStyle = f > 0.2 ? "#ffffff" : "#f0abfc";
      ctx.shadowColor = "#e879f9";
      ctx.shadowBlur = 10 + f * 14;
      ctx.lineWidth = 2 + f * 1.2;
      this._roundRect(ctx, -half + 2, -half + 2, half * 2 - 4, half * 2 - 4, 9);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Crossed arcane shimmer strands
      ctx.strokeStyle = f > 0.2 ? "rgba(255, 255, 255, 0.92)" : "rgba(255, 232, 163, 0.65)";
      ctx.lineWidth = 1.6 + f * 0.8;
      ctx.beginPath();
      ctx.moveTo(-half + 7, -half + 7);
      ctx.lineTo(half - 7, half - 7);
      ctx.moveTo(half - 7, -half + 7);
      ctx.lineTo(-half + 7, half - 7);
      ctx.stroke();

      // Three fairy lock gems showing progress directly on the gate!
      const gemColors = ["#ffd166", "#67e8f9", "#f472b6"];
      for (let i = 0; i < totalFairies; i++) {
        const gx = (i - (totalFairies - 1) / 2) * 11;
        const lit = i < rescuedCount;
        ctx.fillStyle = lit ? gemColors[i % gemColors.length] : "rgba(20, 14, 38, 0.85)";
        ctx.strokeStyle = lit ? "#ffffff" : "rgba(240, 171, 252, 0.65)";
        ctx.lineWidth = 1.3;
        if (lit) {
          ctx.shadowColor = gemColors[i % gemColors.length];
          ctx.shadowBlur = 8;
        }
        ctx.beginPath();
        ctx.arc(gx, 0, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Micro remaining label
      const remaining = Math.max(0, totalFairies - rescuedCount);
      ctx.font = "700 8px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fde68a";
      ctx.fillText(`${remaining} LEFT`, 0, 16);
      ctx.restore();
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

      // Subtle inner compass star marks the starting clearing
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
      ctx.restore();
    }

    _drawGoalPortal(ctx, goal, elapsedTime, isOpen, rescuedCount, totalFairies) {
      if (!goal) return;
      const open = isOpen !== false;

      ctx.save();
      ctx.translate(goal.x, goal.y);

      // Radiant multi-color portal bloom (brighter & pulsing when unlocked!)
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, open ? 36 : 26);
      if (open) {
        aura.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        aura.addColorStop(0.38, "rgba(110, 247, 198, 0.72)");
        aura.addColorStop(0.72, "rgba(255, 230, 128, 0.45)");
        aura.addColorStop(1, "rgba(192, 132, 252, 0)");
      } else {
        aura.addColorStop(0, "rgba(220, 200, 255, 0.45)");
        aura.addColorStop(0.55, "rgba(168, 85, 247, 0.28)");
        aura.addColorStop(1, "rgba(168, 85, 247, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, open ? 36 : 26, 0, Math.PI * 2);
      ctx.fill();

      // Spinning outer rune ring
      ctx.save();
      ctx.rotate(elapsedTime * (open ? 2.2 : 0.7));
      ctx.strokeStyle = open ? "#6ee7b7" : "#a78bfa";
      ctx.lineWidth = open ? 2.8 : 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Counter-spinning inner ring
      ctx.save();
      ctx.rotate(-elapsedTime * (open ? 3.0 : 1.0));
      ctx.strokeStyle = open ? "#ffe680" : "rgba(216, 180, 254, 0.65)";
      ctx.lineWidth = open ? 2.2 : 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Portal core
      ctx.fillStyle = open ? "#ffffff" : "#e9d5ff";
      ctx.shadowColor = open ? "#6ee7b7" : "#a78bfa";
      ctx.shadowBlur = open ? 14 : 6;
      ctx.beginPath();
      ctx.arc(0, 0, open ? 6.5 : 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Subtle micro label
      ctx.font = "700 8px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = open ? "#fef08a" : "#e9d5ff";
      ctx.fillText(open ? "EXIT!" : `${rescuedCount || 0}/${totalFairies || 3}`, 0, 25);
      ctx.restore();
    }

    _drawFairies(ctx, fairies, elapsedTime) {
      if (!FairyRescue.FairySprite) return;

      fairies.forEach((f) => {
        const role = f.rescued ? "rescued" : "trapped";
        const popBounce = f.rescuePop ? Math.sin(f.rescuePop * Math.PI) * 0.42 : 0;
        const baseScale = f.rescued ? 0.8 : 0.96;
        FairyRescue.FairySprite.draw(ctx, f, elapsedTime, {
          role,
          vx: f.vx || 0,
          vy: f.vy || 0,
          scale: baseScale + popBounce,
          showLabel: !f.rescued,
          label: f.name
        });
      });
    }

    _drawRescueAnimations(ctx, animations) {
      ctx.save();
      for (let i = 0; i < animations.length; i++) {
        const a = animations[i];
        const progress = 1 - Math.max(0, a.life / a.maxLife);
        const fade = Math.max(0, 1 - Math.pow(progress, 1.5));

        // 1. Expanding shattering crystal-bubble halo ring
        const ringR = 14 + progress * 48;
        ctx.save();
        ctx.globalAlpha = fade * 0.9;
        ctx.strokeStyle = a.color;
        ctx.shadowColor = a.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = Math.max(1, 3.6 * (1 - progress));
        ctx.beginPath();
        ctx.arc(a.x, a.y, ringR, 0, Math.PI * 2);
        ctx.stroke();

        // Inner white flash during the first 28% of the burst
        if (progress < 0.28) {
          const flashAlpha = (1 - progress / 0.28) * 0.72;
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = flashAlpha;
          ctx.beginPath();
          ctx.arc(a.x, a.y, 18 + progress * 40, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 2. Outward-flying glowing crystal bubble shards
        const shards = a.shards || [];
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = "#e6fbff";
        ctx.shadowColor = a.color;
        ctx.shadowBlur = 8;
        for (let s = 0; s < shards.length; s++) {
          const sh = shards[s];
          const dist = 10 + sh.speed * progress;
          const sx = a.x + Math.cos(sh.angle) * dist;
          const sy = a.y + Math.sin(sh.angle) * dist - progress * 8;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(sh.angle + progress * 3);
          ctx.beginPath();
          ctx.moveTo(0, -sh.size);
          ctx.lineTo(sh.size * 0.65, 0);
          ctx.lineTo(0, sh.size);
          ctx.lineTo(-sh.size * 0.65, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();

        // 3. Floating "Fairy Rescued! +100" toast rising cleanly above the spot
        const toastY = a.y - 26 - progress * 28;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.font = "700 11px 'Palatino Linotype', Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(6, 16, 30, 0.85)";
        ctx.fillText(a.label, a.x + 1, toastY + 1);
        ctx.fillStyle = "#fff9d6";
        ctx.shadowColor = a.color;
        ctx.shadowBlur = 10;
        ctx.fillText(a.label, a.x, toastY);

        ctx.font = "700 10px 'Segoe UI', sans-serif";
        ctx.fillStyle = a.color;
        ctx.fillText(a.points, a.x, toastY + 12);
        ctx.restore();
      }
      ctx.restore();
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
