/* ==========================================================================
   Fairy Rescue - Level 2 Single-Screen Crystal Cave Maze Renderer
   Completely distinct underground fantasy cave environment using blue,
   purple, and violet lighting, glowing crystal formations, rocky cave walls,
   carved magical stones, underground paths, Rune Switch, barriers, and portal.
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});

  class Level2CrystalCaveRenderer {
    constructor(width, height) {
      this.width = width;
      this.height = height;

      this.crystalPalettes = [
        { dark: "#1e3a8a", mid: "#3b82f6", bright: "#93c5fd", glow: "rgba(96, 165, 250, 0.55)" },
        { dark: "#4c1d95", mid: "#8b5cf6", bright: "#ddd6fe", glow: "rgba(167, 139, 250, 0.55)" },
        { dark: "#701a75", mid: "#d946ef", bright: "#f5d0fe", glow: "rgba(232, 121, 249, 0.55)" },
        { dark: "#164e63", mid: "#06b6d4", bright: "#a5f3fc", glow: "rgba(103, 232, 249, 0.55)" }
      ];

      this.borderCrystals = this._createBorderCrystals();
      this.sparkles = this._createSparkles(34);
      this.floorPebbles = this._createFloorPebbles(44);
      this.mistBands = [
        { x: 140, y: 492, rx: 190, ry: 48, speed: 0.36, color: "rgba(139, 92, 246, 0.11)" },
        { x: 820, y: 486, rx: 185, ry: 46, speed: -0.32, color: "rgba(59, 130, 246, 0.11)" },
        { x: 480, y: 74, rx: 250, ry: 34, speed: 0.24, color: "rgba(217, 70, 239, 0.08)" }
      ];
    }

    _hash(a, b) {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
      return s - Math.floor(s);
    }

    _createBorderCrystals() {
      const list = [];
      for (let i = 0; i < 8; i++) {
        const y = 78 + i * 58;
        list.push({
          x: 26 + (i % 2) * 14,
          y,
          scale: 0.8 + (i % 3) * 0.22,
          paletteIndex: i % this.crystalPalettes.length,
          angle: 0.28 + (i % 2) * 0.18,
          phase: i * 0.9
        });
        list.push({
          x: this.width - 26 - ((i + 1) % 2) * 14,
          y,
          scale: 0.8 + ((i + 1) % 3) * 0.22,
          paletteIndex: (i + 2) % this.crystalPalettes.length,
          angle: -0.28 - (i % 2) * 0.18,
          phase: i * 1.15 + 0.8
        });
      }
      return list;
    }

    _createSparkles(count) {
      const list = [];
      const colors = ["#93c5fd", "#c4b5fd", "#f5d0fe", "#67e8f9"];
      for (let i = 0; i < count; i++) {
        list.push({
          baseX: 48 + this._hash(i, 3.7) * (this.width - 96),
          baseY: 48 + this._hash(i, 7.9) * (this.height - 84),
          ampX: 12 + (i % 4) * 7,
          ampY: 10 + (i % 3) * 7,
          speed: 0.5 + this._hash(i, 2.1) * 0.7,
          phase: this._hash(i, 5.4) * Math.PI * 2,
          radius: 1.4 + (i % 3) * 0.8,
          color: colors[i % colors.length]
        });
      }
      return list;
    }

    _createFloorPebbles(count) {
      const list = [];
      for (let i = 0; i < count; i++) {
        list.push({
          rx: this._hash(i, 1.9),
          ry: this._hash(i, 4.3),
          size: 1.8 + (i % 3) * 1.1,
          color: ["#60a5fa", "#a78bfa", "#f0abfc"][i % 3],
          phase: i * 0.7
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
      const runeSwitches = (runtime && runtime.runeSwitches && runtime.runeSwitches.length)
        ? runtime.runeSwitches
        : (level.runeSwitches || (level.runeSwitch ? [level.runeSwitch] : []));
      const barrierEffects = (runtime && runtime.barrierEffects) || null;
      const barrierUnlockEffects = (runtime && runtime.barrierUnlockEffects) || [];
      const movingStones = (runtime && runtime.movingStones) || [];
      const tempBarriers = (runtime && runtime.tempBarriers) || [];
      const rescueAnimations = (runtime && runtime.rescueAnimations) || [];
      const transitionAlpha = (runtime && runtime.transitionAlpha) || 0;
      const exitOpen = rescuedCount >= totalFairies;

      ctx.clearRect(0, 0, this.width, this.height);

      // 1. Deep blue/purple/violet underground cavern backdrop
      this._drawBackdrop(ctx, elapsedTime);

      // 2. Colorful subterranean crystal light shafts
      this._drawLightShafts(ctx, elapsedTime);

      // 3. Carved cavern frame & glowing rim
      this._drawCavernFrame(ctx, maze);

      // 4. Underground slate/violet walkable paths & glowing pebbles
      this._drawFloor(ctx, maze, activeGrid, elapsedTime);

      // 5. Subtle puzzle links between Rune Switches & matching Barriers (while locked)
      runeSwitches.forEach((sw) => {
        if (sw && !sw.activated) {
          this._drawSwitchLink(ctx, sw, elapsedTime);
        }
      });

      // 6. Rune Pressure Switch medallions & unlocked barrier archway markers
      runeSwitches.forEach((sw) => {
        if (sw) {
          this._drawRuneSwitch(ctx, sw, elapsedTime);
          if (sw.activated && sw.targetBarrier) {
            this._drawUnlockedArchway(ctx, sw.targetBarrier, sw.color || "#60a5fa", elapsedTime);
          }
        }
      });

      // 7. Start cavern pedestal & Exit Starlight Portal
      this._drawStartMarker(ctx, level.spawn, elapsedTime);
      this._drawGoalPortal(ctx, level.goal, elapsedTime, exitOpen, rescuedCount, totalFairies);

      // 8. Ground shadows for solid cave walls/stones/crystals
      this._drawWallShadows(ctx, maze, activeGrid);

      // 9. Cave walls, magical stones, glowing crystals, and arcane barriers
      this._drawMazeObjects(ctx, maze, activeGrid, elapsedTime, rescuedCount, totalFairies, barrierEffects);

      // 9a. Temporary cycling energy barriers & moving magical stones
      if (tempBarriers.length) {
        this._drawTempBarriers(ctx, tempBarriers, elapsedTime);
      }
      if (movingStones.length) {
        this._drawMovingStones(ctx, movingStones, elapsedTime);
      }

      // 9b. Expanding ripple rings on touched magical barriers + unlock energy beams
      if (barrierEffects && barrierEffects.ripples && barrierEffects.ripples.length) {
        this._drawBarrierRipples(ctx, barrierEffects.ripples);
      }
      if (barrierUnlockEffects.length) {
        this._drawBarrierUnlockEffects(ctx, barrierUnlockEffects);
      }

      // 10. Hero Fairy dust trail
      if (runtime && runtime.dustTrail) {
        runtime.dustTrail.render(ctx);
      }

      // 11. Trapped & rescued/following fairies + bubble-pop rescue bursts
      this._drawFairies(ctx, fairies, elapsedTime);
      if (rescueAnimations.length) {
        this._drawRescueAnimations(ctx, rescueAnimations);
      }

      // 12. Hero Fairy (+ barrier-touch glow aura)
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

      // 13. Outer framing crystal clusters, rising sparkles & drifting mist
      this._drawBorderCrystals(ctx, elapsedTime);
      this._drawMist(ctx, elapsedTime);
      this._drawSparkles(ctx, elapsedTime);
      this._drawVignette(ctx);

      // 14. Smooth magical fade-in transition veil on level entry
      if (transitionAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = transitionAlpha;
        ctx.fillStyle = "#090624";
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      }
    }

    _drawBackdrop(ctx, elapsedTime) {
      const bg = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.48,
        60,
        this.width * 0.5,
        this.height * 0.52,
        this.width * 0.7
      );
      bg.addColorStop(0, "#241957");
      bg.addColorStop(0.5, "#13103b");
      bg.addColorStop(1, "#07061a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.width, this.height);

      // Colorful glowing cavern corner auras (blue, purple, violet)
      const pulse = 0.85 + 0.15 * Math.sin(elapsedTime * 0.9);
      const auras = [
        { x: 90, y: 110, r: 240, color: `rgba(59, 130, 246, ${0.18 * pulse})` },
        { x: 870, y: 110, r: 240, color: `rgba(192, 132, 252, ${0.19 * pulse})` },
        { x: 860, y: 470, r: 220, color: `rgba(217, 70, 239, ${0.15 * pulse})` },
        { x: 90, y: 470, r: 220, color: `rgba(99, 102, 241, ${0.16 * pulse})` }
      ];
      auras.forEach((a) => {
        const g = ctx.createRadialGradient(a.x, a.y, 12, a.x, a.y, a.r);
        g.addColorStop(0, a.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, this.width, this.height);
      });
    }

    _drawLightShafts(ctx, elapsedTime) {
      const sway = Math.sin(elapsedTime * 0.35) * 16;
      ctx.save();
      ctx.globalCompositeOperation = "screen";

      const shafts = [
        { x: 190, w: 120, color: "rgba(96, 165, 250, 0.06)" },
        { x: 470, w: 165, color: "rgba(167, 139, 250, 0.07)" },
        { x: 730, w: 120, color: "rgba(232, 121, 249, 0.055)" }
      ];
      shafts.forEach((s) => {
        const g = ctx.createLinearGradient(s.x, 0, s.x + 120, this.height);
        g.addColorStop(0, s.color);
        g.addColorStop(0.65, "rgba(139, 92, 246, 0.025)");
        g.addColorStop(1, "rgba(139, 92, 246, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(s.x + sway, 0);
        ctx.lineTo(s.x + s.w + sway, 0);
        ctx.lineTo(s.x + s.w + 130 + sway, this.height);
        ctx.lineTo(s.x + 70 + sway, this.height);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    }

    _drawCavernFrame(ctx, maze) {
      const x = maze.offsetX - 8;
      const y = maze.offsetY - 8;
      const w = maze.cols * maze.tileSize + 16;
      const h = maze.rows * maze.tileSize + 16;

      ctx.save();
      ctx.shadowColor = "rgba(139, 92, 246, 0.45)";
      ctx.shadowBlur = 20;
      ctx.fillStyle = "#100c2d";
      this._roundRect(ctx, x, y, w, h, 20);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(167, 139, 250, 0.52)";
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

      const floorGrad = ctx.createLinearGradient(ox, oy, ox + maze.cols * ts, oy + maze.rows * ts);
      floorGrad.addColorStop(0, "#1d1a4a");
      floorGrad.addColorStop(0.5, "#251e59");
      floorGrad.addColorStop(1, "#181845");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(ox, oy, maze.cols * ts, maze.rows * ts);

      for (let r = 0; r < maze.rows; r++) {
        for (let c = 0; c < maze.cols; c++) {
          const tx = ox + c * ts;
          const ty = oy + r * ts;
          const tile = activeGrid[r][c];
          const n = this._hash(c, r);

          if (tile === 0) {
            ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(99, 102, 241, 0.22)" : "rgba(139, 92, 246, 0.14)";
            this._roundRect(ctx, tx + 2, ty + 2, ts - 4, ts - 4, 8);
            ctx.fill();

            // Smooth underground flagstone tile
            if (n > 0.34 && n < 0.86) {
              ctx.fillStyle = "rgba(199, 210, 254, 0.12)";
              ctx.beginPath();
              ctx.ellipse(tx + ts * 0.5 + (n - 0.6) * 9, ty + ts * 0.52, 11, 7, (n - 0.5) * 0.5, 0, Math.PI * 2);
              ctx.fill();
            }

            // Tiny luminous crystal crumb
            if (n > 0.72) {
              ctx.fillStyle = ["#93c5fd", "#c4b5fd", "#f5d0fe"][Math.floor(n * 19) % 3];
              ctx.globalAlpha = 0.72;
              ctx.beginPath();
              ctx.arc(tx + 10, ty + 11, 2, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;
            }
          } else if (tile === 4 || tile === 5 || tile === 6) {
            ctx.fillStyle = tile === 5
              ? "rgba(96, 165, 250, 0.2)"
              : tile === 6
                ? "rgba(232, 121, 249, 0.2)"
                : "rgba(217, 70, 239, 0.2)";
            this._roundRect(ctx, tx + 2, ty + 2, ts - 4, ts - 4, 8);
            ctx.fill();
          } else {
            ctx.fillStyle = "rgba(8, 6, 28, 0.5)";
            ctx.fillRect(tx, ty, ts, ts);
          }
        }
      }

      // Gently shimmering floor pebbles
      this.floorPebbles.forEach((p) => {
        const c = Math.floor(p.rx * maze.cols);
        const r = Math.floor(p.ry * maze.rows);
        if (activeGrid[r] && activeGrid[r][c] === 0) {
          const x = ox + p.rx * maze.cols * ts;
          const y = oy + p.ry * maze.rows * ts;
          const alpha = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(elapsedTime * 2 + p.phase));
          ctx.fillStyle = p.color;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(x, y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    _drawSwitchLink(ctx, sw, elapsedTime) {
      const t = sw.targetBarrier;
      if (!t) return;
      ctx.save();
      ctx.setLineDash([4, 12]);
      ctx.lineDashOffset = -elapsedTime * 24;
      ctx.strokeStyle = "rgba(96, 165, 250, 0.3)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sw.x, sw.y);
      ctx.quadraticCurveTo((sw.x + t.x) * 0.5, Math.min(sw.y, t.y) + 28, t.x, t.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawRuneSwitch(ctx, sw, elapsedTime) {
      const active = sw.activated;
      const color = active ? "#a78bfa" : sw.color || "#60a5fa";
      const pulse = 0.72 + 0.28 * Math.sin(elapsedTime * (active ? 1.8 : 3.6));

      ctx.save();
      ctx.translate(sw.x, sw.y);

      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      glow.addColorStop(0, active ? "rgba(167, 139, 250, 0.48)" : "rgba(96, 165, 250, 0.56)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = active ? "#2e1f5e" : "#162a5c";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.rotate(active ? elapsedTime * 0.45 : elapsedTime * 1.6);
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

      ctx.fillStyle = "#e0f2fe";
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.font = "700 7.5px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = active ? "#ddd6fe" : "#dbeafe";
      ctx.fillText(active ? "OPEN" : "RUNE", 0, 23);

      // Interactive prompt badge when the Hero Fairy is close enough to press E/Space
      if (!active && sw.inRange) {
        const floatY = -25 + Math.sin(elapsedTime * 5) * 2.5;
        ctx.fillStyle = "rgba(10, 18, 40, 0.9)";
        ctx.strokeStyle = "#fde68a";
        ctx.lineWidth = 1.3;
        this._roundRect(ctx, -18, floatY - 8, 36, 15, 7);
        ctx.fill();
        ctx.stroke();

        ctx.font = "700 8px 'Segoe UI', sans-serif";
        ctx.fillStyle = "#fef08a";
        ctx.fillText("[E]", 0, floatY + 2.5);
      }
      ctx.restore();
    }

    _drawWallShadows(ctx, maze, activeGrid) {
      const ts = maze.tileSize;
      ctx.save();
      ctx.fillStyle = "rgba(5, 4, 18, 0.44)";
      for (let r = 0; r < maze.rows; r++) {
        for (let c = 0; c < maze.cols; c++) {
          const t = activeGrid[r][c];
          if (t === 0 || t === 4 || t === 5 || t === 6) continue;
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
          const seed = this._hash(c + 5, r + 9);

          if (tile === 1) {
            this._drawCaveWall(ctx, cx, cy, ts * 0.46, c, r);
          } else if (tile === 2) {
            this._drawMagicalStone(ctx, cx, cy, ts * 0.42, seed, elapsedTime);
          } else if (tile === 3) {
            this._drawCrystalCluster(ctx, cx, cy, ts * 0.42, (c + r) % this.crystalPalettes.length, elapsedTime, seed);
          } else if (tile === 4) {
            this._drawExitBarrier(ctx, cx, cy, ts, elapsedTime, rescuedCount, totalFairies, tileGlow[`${c},${r}`] || 0);
          } else if (tile === 5) {
            this._drawRuneBarrier(ctx, cx, cy, ts, elapsedTime, tileGlow[`${c},${r}`] || 0, "#60a5fa", "#bfdbfe", "#1e3a8a");
          } else if (tile === 6) {
            this._drawRuneBarrier(ctx, cx, cy, ts, elapsedTime, tileGlow[`${c},${r}`] || 0, "#e879f9", "#f5d0fe", "#4a044e");
          }
        }
      }
    }

    _drawCaveWall(ctx, cx, cy, r, col, row) {
      ctx.save();
      ctx.translate(cx, cy);

      // Deep layered indigo/violet carved rock wall
      const grad = ctx.createLinearGradient(-r, -r, r, r);
      grad.addColorStop(0, "#4f4685");
      grad.addColorStop(0.55, "#2f265d");
      grad.addColorStop(1, "#181238");
      ctx.fillStyle = grad;

      this._roundRect(ctx, -r, -r, r * 2, r * 2, 11);
      ctx.fill();

      // Faceted rock bevel highlight
      ctx.fillStyle = "rgba(165, 180, 252, 0.16)";
      ctx.beginPath();
      ctx.moveTo(-r + 4, -r + 5);
      ctx.lineTo(r - 6, -r + 5);
      ctx.lineTo(r - 12, 0);
      ctx.lineTo(-r + 6, -2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(167, 139, 250, 0.34)";
      ctx.lineWidth = 1.4;
      this._roundRect(ctx, -r, -r, r * 2, r * 2, 11);
      ctx.stroke();

      // Occasional tiny glowing ore vein speck on cave wall
      if ((col + row) % 3 === 0) {
        ctx.fillStyle = (col * 2 + row) % 2 === 0 ? "#60a5fa" : "#e879f9";
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(-5 + (col % 3) * 4, 4, 2.1, 0, Math.PI * 2);
        ctx.arc(6, -5, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMagicalStone(ctx, cx, cy, r, seed, elapsedTime) {
      const pulse = 0.58 + 0.42 * Math.sin(elapsedTime * 2.4 + seed * 9);
      const runeColor = seed > 0.5 ? "#93c5fd" : "#f0abfc";

      ctx.save();
      ctx.translate(cx, cy);

      const grad = ctx.createLinearGradient(-r, -r, r, r);
      grad.addColorStop(0, "#6366a8");
      grad.addColorStop(0.6, "#3b356e");
      grad.addColorStop(1, "#1e1a42");
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(-r * 0.85, r * 0.28);
      ctx.quadraticCurveTo(-r * 0.9, -r * 0.7, -r * 0.1, -r * 0.86);
      ctx.quadraticCurveTo(r * 0.86, -r * 0.8, r * 0.9, r * 0.24);
      ctx.quadraticCurveTo(r * 0.65, r * 0.88, -r * 0.08, r * 0.84);
      ctx.quadraticCurveTo(-r * 0.74, r * 0.8, -r * 0.85, r * 0.28);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(196, 181, 253, 0.42)";
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Glowing carved spiral/diamond rune
      ctx.strokeStyle = runeColor;
      ctx.shadowColor = runeColor;
      ctx.shadowBlur = 10;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.38);
      ctx.lineTo(r * 0.28, 0);
      ctx.lineTo(0, r * 0.38);
      ctx.lineTo(-r * 0.28, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    _drawCrystalCluster(ctx, cx, cy, r, palIdx, elapsedTime, seed) {
      const pal = this.crystalPalettes[palIdx % this.crystalPalettes.length];
      const glow = 0.72 + 0.28 * Math.sin(elapsedTime * 2.5 + seed * 10);

      ctx.save();
      ctx.translate(cx, cy + 4);

      // Soft luminous crystal halo
      const aura = ctx.createRadialGradient(0, -6, 2, 0, -6, r * 1.45);
      aura.addColorStop(0, pal.glow);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = glow * 0.65;
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -6, r * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      const shards = [
        { x: -8, h: 19, w: 6, rot: -0.35 },
        { x: 8, h: 17, w: 5.5, rot: 0.38 },
        { x: 0, h: 25, w: 7.5, rot: 0.04 }
      ];
      shards.forEach((s) => {
        ctx.save();
        ctx.translate(s.x, 6);
        ctx.rotate(s.rot);

        const g = ctx.createLinearGradient(-s.w, -s.h, s.w, 0);
        g.addColorStop(0, pal.bright);
        g.addColorStop(0.5, pal.mid);
        g.addColorStop(1, pal.dark);
        ctx.fillStyle = g;
        ctx.shadowColor = pal.mid;
        ctx.shadowBlur = 8 * glow;

        ctx.beginPath();
        ctx.moveTo(0, -s.h);
        ctx.lineTo(s.w, -s.h * 0.35);
        ctx.lineTo(s.w * 0.65, 2);
        ctx.lineTo(-s.w * 0.65, 2);
        ctx.lineTo(-s.w, -s.h * 0.35);
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
      });

      ctx.restore();
    }

    _drawTempBarriers(ctx, tempBarriers, elapsedTime) {
      tempBarriers.forEach((tb) => {
        const half = 20;
        ctx.save();
        ctx.translate(tb.x, tb.y);

        if (tb.active) {
          // Blocked pulsing translucent energy wall
          const flicker = tb.warning ? 0.5 + 0.5 * Math.sin(elapsedTime * 18) : 1;
          ctx.fillStyle = tb.color || "#38bdf8";
          ctx.globalAlpha = 0.28 * flicker;
          this._roundRect(ctx, -half, -half, half * 2, half * 2, 8);
          ctx.fill();

          ctx.strokeStyle = tb.warning ? "#fef08a" : (tb.color || "#38bdf8");
          ctx.shadowColor = tb.color || "#38bdf8";
          ctx.shadowBlur = 10;
          ctx.globalAlpha = 0.85 * flicker;
          ctx.lineWidth = 2.2;
          this._roundRect(ctx, -half + 1, -half + 1, half * 2 - 2, half * 2 - 2, 8);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(-half + 6, -6);
          ctx.lineTo(half - 6, -6);
          ctx.moveTo(-half + 6, 6);
          ctx.lineTo(half - 6, 6);
          ctx.stroke();
        } else {
          // Open safe passage outline with subtle warning pulse before closing
          ctx.strokeStyle = tb.warning ? "#fde68a" : (tb.color || "#38bdf8");
          ctx.globalAlpha = tb.warning ? 0.72 : 0.28;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          this._roundRect(ctx, -half, -half, half * 2, half * 2, 8);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      });
    }

    _drawMovingStones(ctx, stones, elapsedTime) {
      stones.forEach((st) => {
        // Draw subtle patrol path guide so players can read the route fairly
        ctx.save();
        ctx.strokeStyle = st.color || "#818cf8";
        ctx.globalAlpha = 0.2;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 8]);
        ctx.beginPath();
        ctx.moveTo(st.fromX, st.fromY);
        ctx.lineTo(st.toX, st.toY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Draw glowing moving magical stone
        const r = st.radius || 14;
        ctx.save();
        ctx.translate(st.x, st.y);

        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.8);
        glow.addColorStop(0, st.color || "#818cf8");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.rotate(elapsedTime * 1.4);
        ctx.fillStyle = "#312e81";
        ctx.strokeStyle = st.color || "#c4b5fd";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const px = Math.cos(ang) * r;
          const py = Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = st.color || "#c4b5fd";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    _drawUnlockedArchway(ctx, target, color, elapsedTime) {
      const pulse = 0.55 + 0.45 * Math.sin(elapsedTime * 2.2);
      ctx.save();
      ctx.translate(target.x, target.y);

      // Soft luminous floor outline indicating this barrier has been unlocked
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.35 + 0.25 * pulse;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      this._roundRect(ctx, -20, -20, 40, 40, 8);
      ctx.stroke();
      ctx.setLineDash([]);

      // Tiny glowing open-gate corner pips
      ctx.fillStyle = "#e0f2fe";
      ctx.globalAlpha = 0.85;
      [[-18, -18], [18, -18], [-18, 18], [18, 18]].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    _drawBarrierUnlockEffects(ctx, effects) {
      ctx.save();
      for (let i = 0; i < effects.length; i++) {
        const e = effects[i];
        const progress = 1 - Math.max(0, e.life / e.maxLife);
        const fade = Math.max(0, 1 - Math.pow(progress, 1.4));

        // 1. Glowing energy beam linking switch -> barrier
        ctx.save();
        ctx.globalAlpha = fade * 0.88;
        ctx.strokeStyle = e.color;
        ctx.shadowColor = e.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = Math.max(1.5, 5 * (1 - progress));
        ctx.beginPath();
        ctx.moveTo(e.fromX, e.fromY);
        ctx.lineTo(e.toX, e.toY);
        ctx.stroke();

        // Traveling bright orb racing along the beam during first 40%
        if (progress < 0.45) {
          const t = progress / 0.45;
          const ox = e.fromX + (e.toX - e.fromX) * t;
          const oy = e.fromY + (e.toY - e.fromY) * t;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(ox, oy, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 2. Expanding unlock shockwave ring at the barrier
        ctx.save();
        ctx.globalAlpha = fade * 0.9;
        ctx.strokeStyle = e.color;
        ctx.shadowColor = e.color;
        ctx.shadowBlur = 16;
        ctx.lineWidth = Math.max(1, 3.8 * (1 - progress));
        ctx.beginPath();
        ctx.arc(e.toX, e.toY, 12 + progress * 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 3. Floating "UNLOCKED!" toast rising above the opened barrier
        const toastY = e.toY - 24 - progress * 24;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.font = "700 10px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(8, 12, 32, 0.85)";
        ctx.fillText(e.label, e.toX + 1, toastY + 1);
        ctx.fillStyle = "#fff9d6";
        ctx.shadowColor = e.color;
        ctx.shadowBlur = 10;
        ctx.fillText(e.label, e.toX, toastY);
        ctx.restore();
      }
      ctx.restore();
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
      }
      ctx.restore();
    }

    _drawHeroBumpGlow(ctx, hero) {
      const intensity = hero.bumpGlow || 0;
      const color = hero.bumpColor || "#60a5fa";
      const radius = 26 + (1 - intensity) * 10;
      ctx.save();
      const grad = ctx.createRadialGradient(hero.x, hero.y, 4, hero.x, hero.y, radius);
      grad.addColorStop(0, "rgba(255,255,255,0.55)");
      grad.addColorStop(0.5, color);
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = intensity * 0.65;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hero.x, hero.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawRuneBarrier(ctx, cx, cy, ts, elapsedTime, flare, mainColor, lightColor, darkColor) {
      const f = flare || 0;
      const mc = mainColor || "#60a5fa";
      const lc = lightColor || "#bfdbfe";
      const dc = darkColor || "#1e3a8a";
      const pulse = 0.72 + 0.28 * Math.sin(elapsedTime * 4.2);
      const shake = f > 0 ? Math.sin(elapsedTime * 55) * f * 2.2 : 0;
      const half = ts * 0.46;

      ctx.save();
      ctx.translate(cx + shake, cy);

      if (f > 0.02) {
        const hitAura = ctx.createRadialGradient(0, 0, 6, 0, 0, half * 1.6);
        hitAura.addColorStop(0, lc);
        hitAura.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.globalAlpha = 0.55 * f;
        ctx.fillStyle = hitAura;
        ctx.beginPath();
        ctx.arc(0, 0, half * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = dc;
      ctx.globalAlpha = Math.min(0.85, 0.35 + pulse * 0.2 + f * 0.3);
      this._roundRect(ctx, -half, -half, half * 2, half * 2, 10);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = dc;
      ctx.strokeStyle = f > 0.1 ? "#ffffff" : lc;
      ctx.lineWidth = 1.6 + f * 0.8;
      ctx.fillRect(-half + 1, -half + 3, 7, half * 2 - 6);
      ctx.strokeRect(-half + 1, -half + 3, 7, half * 2 - 6);
      ctx.fillRect(half - 8, -half + 3, 7, half * 2 - 6);
      ctx.strokeRect(half - 8, -half + 3, 7, half * 2 - 6);

      ctx.strokeStyle = f > 0.2 ? "#ffffff" : lc;
      ctx.shadowColor = mc;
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

      ctx.fillStyle = dc;
      ctx.strokeStyle = lc;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = f > 0.2 ? "#ffffff" : mc;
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

      if (f > 0.02) {
        const hitAura = ctx.createRadialGradient(0, 0, 6, 0, 0, half * 1.6);
        hitAura.addColorStop(0, `rgba(245, 208, 254, ${0.55 * f})`);
        hitAura.addColorStop(1, "rgba(192, 132, 252, 0)");
        ctx.fillStyle = hitAura;
        ctx.beginPath();
        ctx.arc(0, 0, half * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, half * 1.15);
      grad.addColorStop(0, `rgba(192, 132, 252, ${Math.min(0.9, 0.44 * pulse + f * 0.4)})`);
      grad.addColorStop(1, "rgba(76, 29, 149, 0.24)");
      ctx.fillStyle = grad;
      this._roundRect(ctx, -half, -half, half * 2, half * 2, 10);
      ctx.fill();

      ctx.strokeStyle = f > 0.2 ? "#ffffff" : "#e879f9";
      ctx.shadowColor = "#c084fc";
      ctx.shadowBlur = 10 + f * 14;
      ctx.lineWidth = 2 + f * 1.2;
      this._roundRect(ctx, -half + 2, -half + 2, half * 2 - 4, half * 2 - 4, 9);
      ctx.stroke();
      ctx.shadowBlur = 0;

      const gemColors = ["#60a5fa", "#a78bfa", "#e879f9"];
      for (let i = 0; i < totalFairies; i++) {
        const gx = (i - (totalFairies - 1) / 2) * 11;
        const lit = i < rescuedCount;
        ctx.fillStyle = lit ? gemColors[i % gemColors.length] : "rgba(18, 12, 38, 0.85)";
        ctx.strokeStyle = lit ? "#ffffff" : "rgba(216, 180, 254, 0.65)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(gx, 0, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const remaining = Math.max(0, totalFairies - rescuedCount);
      ctx.font = "700 8px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f5d0fe";
      ctx.fillText(`${remaining} LEFT`, 0, 16);
      ctx.restore();
    }

    _drawStartMarker(ctx, spawn, elapsedTime) {
      if (!spawn) return;
      const pulse = 0.8 + 0.2 * Math.sin(elapsedTime * 2.6);
      ctx.save();
      ctx.translate(spawn.x, spawn.y);

      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 26 * pulse);
      glow.addColorStop(0, "rgba(147, 197, 253, 0.72)");
      glow.addColorStop(1, "rgba(147, 197, 253, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#93c5fd";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _drawGoalPortal(ctx, goal, elapsedTime, isOpen, rescuedCount, totalFairies) {
      if (!goal) return;
      const open = isOpen !== false;
      ctx.save();
      ctx.translate(goal.x, goal.y);

      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, open ? 36 : 26);
      if (open) {
        aura.addColorStop(0, "rgba(255,255,255,0.95)");
        aura.addColorStop(0.4, "rgba(96,165,250,0.75)");
        aura.addColorStop(0.75, "rgba(217,70,239,0.45)");
        aura.addColorStop(1, "rgba(217,70,239,0)");
      } else {
        aura.addColorStop(0, "rgba(216,180,254,0.45)");
        aura.addColorStop(0.55, "rgba(124,58,237,0.3)");
        aura.addColorStop(1, "rgba(124,58,237,0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, open ? 36 : 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(elapsedTime * (open ? 2.2 : 0.7));
      ctx.strokeStyle = open ? "#93c5fd" : "#a78bfa";
      ctx.lineWidth = open ? 2.8 : 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = open ? "#ffffff" : "#e9d5ff";
      ctx.beginPath();
      ctx.arc(0, 0, open ? 6.5 : 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "700 8px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = open ? "#e0f2fe" : "#e9d5ff";
      ctx.fillText(open ? "EXIT!" : `${rescuedCount || 0}/${totalFairies || 3}`, 0, 25);
      ctx.restore();
    }

    _drawFairies(ctx, fairies, elapsedTime) {
      if (!FairyRescue.FairySprite) return;
      fairies.forEach((f) => {
        const role = f.rescued ? "rescued" : "trapped";
        const popBounce = f.rescuePop ? Math.sin(f.rescuePop * Math.PI) * 0.42 : 0;
        FairyRescue.FairySprite.draw(ctx, f, elapsedTime, {
          role,
          vx: f.vx || 0,
          vy: f.vy || 0,
          scale: (f.rescued ? 0.8 : 0.96) + popBounce,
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

        ctx.globalAlpha = fade * 0.9;
        ctx.strokeStyle = a.color;
        ctx.shadowColor = a.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = Math.max(1, 3.6 * (1 - progress));
        ctx.beginPath();
        ctx.arc(a.x, a.y, 14 + progress * 48, 0, Math.PI * 2);
        ctx.stroke();

        const toastY = a.y - 26 - progress * 28;
        ctx.globalAlpha = fade;
        ctx.font = "700 11px 'Palatino Linotype', Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#f5f3ff";
        ctx.fillText(a.label, a.x, toastY);
        ctx.font = "700 10px 'Segoe UI', sans-serif";
        ctx.fillStyle = a.color;
        ctx.fillText(a.points, a.x, toastY + 12);
      }
      ctx.restore();
    }

    _drawBorderCrystals(ctx, elapsedTime) {
      this.borderCrystals.forEach((c) => {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.angle);
        ctx.scale(c.scale, c.scale);
        this._drawCrystalCluster(ctx, 0, 0, 18, c.paletteIndex, elapsedTime, c.phase);
        ctx.restore();
      });
    }

    _drawMist(ctx, elapsedTime) {
      ctx.save();
      this.mistBands.forEach((m) => {
        const dx = Math.sin(elapsedTime * m.speed) * 28;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.ellipse(m.x + dx, m.y, m.rx, m.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    _drawSparkles(ctx, elapsedTime) {
      ctx.save();
      this.sparkles.forEach((s, idx) => {
        const x = s.baseX + Math.sin(elapsedTime * s.speed + s.phase) * s.ampX;
        // Gently rise upward like enchanted cavern stardust
        const rise = (elapsedTime * (8 + (idx % 4) * 3) + s.phase * 25) % (this.height - 60);
        const y = (this.height - 30) - rise;
        const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(elapsedTime * 2.8 + s.phase));

        const g = ctx.createRadialGradient(x, y, 0.5, x, y, s.radius * 4.4);
        g.addColorStop(0, s.color);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = glow * 0.82;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, s.radius * 4.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = Math.min(1, glow + 0.15);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, s.radius * 0.52, 0, Math.PI * 2);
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
      grad.addColorStop(1, "rgba(4, 3, 18, 0.48)");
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

  FairyRescue.Level2CrystalCaveRenderer = Level2CrystalCaveRenderer;
})(window);
