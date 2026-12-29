/* ==========================================================================
   Fairy Rescue - Level 3 Single-Screen Forbidden Fairy Kingdom Renderer
   Grand final-level environment in dark purple, royal blue, and radiant gold:
   towering magical castle silhouette, ancient glowing trees, crystal clusters,
   golden-trimmed enchanted pathways, glowing portals, barriers, and stardust.
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});

  class Level3KingdomRenderer {
    constructor(width, height) {
      this.width = width;
      this.height = height;

      this.crystalPalettes = [
        { dark: "#312e81", mid: "#6366f1", bright: "#c7d2fe", glow: "rgba(99, 102, 241, 0.55)" },
        { dark: "#581c87", mid: "#a855f7", bright: "#f3e8ff", glow: "rgba(192, 132, 252, 0.55)" },
        { dark: "#78350f", mid: "#f59e0b", bright: "#fef08a", glow: "rgba(251, 191, 36, 0.55)" }
      ];

      this.borderTrees = this._createBorderTrees();
      this.stardust = this._createStardust(42);
      this.stars = this._createStars(50);
    }

    _hash(a, b) {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
      return s - Math.floor(s);
    }

    _createBorderTrees() {
      const list = [];
      for (let i = 0; i < 8; i++) {
        const y = 76 + i * 58;
        list.push({ x: 26 + (i % 2) * 12, y, r: 26 + (i % 3) * 5, phase: i * 0.9 });
        list.push({ x: this.width - 26 - ((i + 1) % 2) * 12, y, r: 26 + ((i + 1) % 3) * 5, phase: i * 1.1 + 0.7 });
      }
      return list;
    }

    _createStardust(count) {
      const list = [];
      const colors = ["#fde68a", "#93c5fd", "#f0abfc", "#ffffff"];
      for (let i = 0; i < count; i++) {
        list.push({
          baseX: 40 + this._hash(i, 2.3) * (this.width - 80),
          speed: 7 + (i % 4) * 3,
          ampX: 14 + (i % 3) * 8,
          phase: this._hash(i, 6.7) * Math.PI * 2,
          radius: 1.4 + (i % 3) * 0.9,
          color: colors[i % colors.length]
        });
      }
      return list;
    }

    _createStars(count) {
      const list = [];
      for (let i = 0; i < count; i++) {
        list.push({
          x: this._hash(i, 1.1) * this.width,
          y: this._hash(i, 3.9) * 140,
          r: 0.9 + (i % 3) * 0.55,
          phase: i * 0.85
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
      const totalFairies = fairies.length || level.fairyTarget || 4;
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

      // 1. Royal dark-purple, blue & gold sky + magical castle silhouette
      this._drawBackdrop(ctx, elapsedTime);
      this._drawStars(ctx, elapsedTime);
      this._drawCastleBackdrop(ctx, elapsedTime);

      // 2. Golden kingdom frame
      this._drawKingdomFrame(ctx, maze);

      // 3. Enchanted royal pathways
      this._drawFloor(ctx, maze, activeGrid, elapsedTime);

      // 4. Switch links, rune switches & unlocked archway markers
      runeSwitches.forEach((sw) => {
        if (sw && !sw.activated) this._drawSwitchLink(ctx, sw, elapsedTime);
      });
      runeSwitches.forEach((sw) => {
        if (sw) {
          this._drawRuneSwitch(ctx, sw, elapsedTime);
          if (sw.activated && sw.targetBarrier) {
            this._drawUnlockedArchway(ctx, sw.targetBarrier, sw.color || "#fbbf24", elapsedTime);
          }
        }
      });

      // 5. Glowing Start Portal & Grand Exit Portal
      this._drawStartPortal(ctx, level.spawn, elapsedTime);
      this._drawExitPortal(ctx, level.goal, elapsedTime, exitOpen, rescuedCount, totalFairies);

      // 6. Maze objects: ancient trees, royal rune pillars, golden-amethyst crystals, barriers
      this._drawMazeObjects(ctx, maze, activeGrid, elapsedTime, rescuedCount, totalFairies, barrierEffects);

      // 7. Temporary barriers & moving magical stones
      if (tempBarriers.length) this._drawTempBarriers(ctx, tempBarriers, elapsedTime);
      if (movingStones.length) this._drawMovingStones(ctx, movingStones, elapsedTime);

      // 8. Barrier ripples & switch-to-barrier unlock energy beams
      if (barrierEffects && barrierEffects.ripples && barrierEffects.ripples.length) {
        this._drawRipples(ctx, barrierEffects.ripples);
      }
      if (barrierUnlockEffects.length) {
        this._drawUnlockEffects(ctx, barrierUnlockEffects);
      }

      // 9. Dust trail, trapped/following fairies, rescue bursts, and Hero Fairy
      if (runtime && runtime.dustTrail) runtime.dustTrail.render(ctx);
      this._drawFairies(ctx, fairies, elapsedTime);
      if (rescueAnimations.length) this._drawRescueAnimations(ctx, rescueAnimations);

      const hero = (runtime && runtime.player) || level.playerStart;
      if (hero && hero.bumpGlow > 0.02) this._drawHeroBumpGlow(ctx, hero);
      if (hero && FairyRescue.FairySprite) {
        FairyRescue.FairySprite.draw(ctx, hero, elapsedTime, {
          role: "hero",
          vx: hero.vx || 0,
          vy: hero.vy || 0,
          scale: 1.08,
          label: "HERO"
        });
      }

      // 10. Framing ancient trees & golden stardust
      this._drawBorderTrees(ctx, elapsedTime);
      this._drawStardust(ctx, elapsedTime);
      this._drawVignette(ctx);

      if (transitionAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = transitionAlpha;
        ctx.fillStyle = "#090418";
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      }
    }

    _drawBackdrop(ctx, elapsedTime) {
      const bg = ctx.createRadialGradient(this.width * 0.5, 90, 40, this.width * 0.5, this.height * 0.55, this.width * 0.72);
      bg.addColorStop(0, "#3b1b6b");
      bg.addColorStop(0.45, "#1d1042");
      bg.addColorStop(1, "#080416");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.width, this.height);

      // Soft golden-violet royal aura behind the castle center
      const pulse = 0.86 + 0.14 * Math.sin(elapsedTime * 0.8);
      const aura = ctx.createRadialGradient(this.width * 0.5, 86, 10, this.width * 0.5, 86, 290);
      aura.addColorStop(0, `rgba(251, 191, 36, ${0.22 * pulse})`);
      aura.addColorStop(0.5, `rgba(139, 92, 246, ${0.14 * pulse})`);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    _drawStars(ctx, elapsedTime) {
      ctx.save();
      this.stars.forEach((s, i) => {
        ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsedTime * 1.8 + s.phase));
        ctx.fillStyle = i % 3 === 0 ? "#fde68a" : i % 3 === 1 ? "#93c5fd" : "#f5d0fe";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    _drawCastleBackdrop(ctx, elapsedTime) {
      const cx = this.width * 0.5;
      const baseY = 74;
      ctx.save();
      ctx.fillStyle = "#160d36";

      // Grand royal spires peeking behind the northern kingdom wall
      const towers = [
        { x: cx - 210, w: 32, h: 42, spire: 28 },
        { x: cx - 120, w: 38, h: 52, spire: 34 },
        { x: cx - 30, w: 60, h: 64, spire: 42 },
        { x: cx + 82, w: 38, h: 52, spire: 34 },
        { x: cx + 178, w: 32, h: 42, spire: 28 }
      ];
      towers.forEach((t) => {
        ctx.fillRect(t.x, baseY - t.h, t.w, t.h + 10);
        ctx.beginPath();
        ctx.moveTo(t.x - 4, baseY - t.h);
        ctx.lineTo(t.x + t.w / 2, baseY - t.h - t.spire);
        ctx.lineTo(t.x + t.w + 4, baseY - t.h);
        ctx.closePath();
        ctx.fill();

        // Glowing golden star atop each castle spire
        const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * 2.5 + t.x * 0.05);
        ctx.fillStyle = "#fde68a";
        ctx.shadowColor = "#fbbf24";
        ctx.shadowBlur = 10 * pulse;
        ctx.beginPath();
        ctx.arc(t.x + t.w / 2, baseY - t.h - t.spire, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#160d36";
      });
      ctx.restore();
    }

    _drawKingdomFrame(ctx, maze) {
      const x = maze.offsetX - 8;
      const y = maze.offsetY - 8;
      const w = maze.cols * maze.tileSize + 16;
      const h = maze.rows * maze.tileSize + 16;
      ctx.save();
      ctx.shadowColor = "rgba(251, 191, 36, 0.36)";
      ctx.shadowBlur = 22;
      ctx.fillStyle = "#120a2c";
      this._roundRect(ctx, x, y, w, h, 20);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "rgba(251, 191, 36, 0.68)";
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

      const grad = ctx.createLinearGradient(ox, oy, ox + maze.cols * ts, oy + maze.rows * ts);
      grad.addColorStop(0, "#1e1648");
      grad.addColorStop(0.5, "#2b1b59");
      grad.addColorStop(1, "#181540");
      ctx.fillStyle = grad;
      ctx.fillRect(ox, oy, maze.cols * ts, maze.rows * ts);

      for (let r = 0; r < maze.rows; r++) {
        for (let c = 0; c < maze.cols; c++) {
          const tx = ox + c * ts;
          const ty = oy + r * ts;
          const tile = activeGrid[r][c];
          const n = this._hash(c, r);
          if (tile === 0) {
            ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(99, 102, 241, 0.22)" : "rgba(168, 85, 247, 0.14)";
            this._roundRect(ctx, tx + 2, ty + 2, ts - 4, ts - 4, 8);
            ctx.fill();
            // Subtle golden royal pathway inlay
            ctx.strokeStyle = "rgba(251, 191, 36, 0.16)";
            ctx.lineWidth = 1;
            this._roundRect(ctx, tx + 6, ty + 6, ts - 12, ts - 12, 6);
            ctx.stroke();

            if (n > 0.72) {
              ctx.fillStyle = "#fde68a";
              ctx.globalAlpha = 0.55 + 0.35 * Math.sin(elapsedTime * 2 + n * 10);
              ctx.beginPath();
              ctx.arc(tx + 12, ty + 12, 1.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;
            }
          } else if (tile === 4 || tile === 5 || tile === 6) {
            ctx.fillStyle = tile === 6 ? "rgba(251, 191, 36, 0.18)" : "rgba(96, 165, 250, 0.18)";
            this._roundRect(ctx, tx + 2, ty + 2, ts - 4, ts - 4, 8);
            ctx.fill();
          } else {
            ctx.fillStyle = "rgba(9, 4, 24, 0.52)";
            ctx.fillRect(tx, ty, ts, ts);
          }
        }
      }
      ctx.restore();
    }

    _drawSwitchLink(ctx, sw, elapsedTime) {
      const t = sw.targetBarrier;
      if (!t) return;
      ctx.save();
      ctx.setLineDash([4, 12]);
      ctx.lineDashOffset = -elapsedTime * 24;
      ctx.strokeStyle = sw.color || "#fbbf24";
      ctx.globalAlpha = 0.32;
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
      const color = active ? "#6ee7b7" : sw.color || "#fbbf24";
      ctx.save();
      ctx.translate(sw.x, sw.y);
      ctx.fillStyle = active ? "#1a3c35" : "#221647";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.rotate(active ? elapsedTime * 0.45 : elapsedTime * 1.6);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -8); ctx.lineTo(8, 0); ctx.lineTo(0, 8); ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      ctx.font = "700 7.5px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = active ? "#a7f3d0" : "#fef08a";
      ctx.fillText(active ? "OPEN" : "RUNE", 0, 23);

      if (!active && sw.inRange) {
        const floatY = -25 + Math.sin(elapsedTime * 5) * 2.5;
        ctx.fillStyle = "rgba(12, 8, 30, 0.92)";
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

    _drawUnlockedArchway(ctx, target, color, elapsedTime) {
      const pulse = 0.55 + 0.45 * Math.sin(elapsedTime * 2.2);
      ctx.save();
      ctx.translate(target.x, target.y);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.4 + 0.25 * pulse;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      this._roundRect(ctx, -20, -20, 40, 40, 8);
      ctx.stroke();
      ctx.setLineDash([]);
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
          const seed = this._hash(c + 4, r + 8);
          if (tile === 1) this._drawAncientTree(ctx, cx, cy, ts * 0.47, c + r, elapsedTime);
          else if (tile === 2) this._drawRoyalPillar(ctx, cx, cy, ts * 0.42, seed, elapsedTime);
          else if (tile === 3) this._drawCrystal(ctx, cx, cy, ts * 0.4, (c + r) % 3, elapsedTime, seed);
          else if (tile === 4) this._drawExitBarrier(ctx, cx, cy, ts, elapsedTime, rescuedCount, totalFairies, tileGlow[`${c},${r}`] || 0);
          else if (tile === 5) this._drawBarrier(ctx, cx, cy, ts, elapsedTime, tileGlow[`${c},${r}`] || 0, "#60a5fa", "#dbeafe", "#1e3a8a");
          else if (tile === 6) this._drawBarrier(ctx, cx, cy, ts, elapsedTime, tileGlow[`${c},${r}`] || 0, "#fbbf24", "#fef08a", "#78350f");
        }
      }
    }

    _drawAncientTree(ctx, cx, cy, r, idx, elapsedTime) {
      const sway = Math.sin(elapsedTime * 1.1 + idx) * 1.3;
      ctx.save();
      ctx.translate(cx + sway, cy);
      ctx.fillStyle = "#160d36";
      ctx.beginPath(); ctx.arc(0, 3, r * 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = idx % 2 === 0 ? "#312e81" : "#4c1d95";
      ctx.beginPath();
      ctx.arc(-6, 0, r * 0.56, 0, Math.PI * 2);
      ctx.arc(7, -1, r * 0.52, 0, Math.PI * 2);
      ctx.arc(0, -6, r * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.arc(-7, -5, 2.2, 0, Math.PI * 2);
      ctx.arc(8, -4, 1.9, 0, Math.PI * 2);
      ctx.arc(2, 6, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawRoyalPillar(ctx, cx, cy, r, seed, elapsedTime) {
      const pulse = 0.6 + 0.4 * Math.sin(elapsedTime * 2.2 + seed * 8);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = "#2d225c";
      ctx.strokeStyle = "rgba(251, 191, 36, 0.58)";
      ctx.lineWidth = 1.6;
      this._roundRect(ctx, -r * 0.85, -r * 0.85, r * 1.7, r * 1.7, 9);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = seed > 0.5 ? "#fde68a" : "#93c5fd";
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.4); ctx.lineTo(r * 0.3, 0); ctx.lineTo(0, r * 0.4); ctx.lineTo(-r * 0.3, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    _drawCrystal(ctx, cx, cy, r, palIdx, elapsedTime, seed) {
      const pal = this.crystalPalettes[palIdx % this.crystalPalettes.length];
      const glow = 0.72 + 0.28 * Math.sin(elapsedTime * 2.5 + seed * 10);
      ctx.save();
      ctx.translate(cx, cy + 4);
      const aura = ctx.createRadialGradient(0, -6, 2, 0, -6, r * 1.5);
      aura.addColorStop(0, pal.glow);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = glow * 0.65;
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, -6, r * 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;

      [
        { x: -8, h: 18, w: 5.5, rot: -0.35 },
        { x: 8, h: 16, w: 5, rot: 0.35 },
        { x: 0, h: 24, w: 7, rot: 0 }
      ].forEach((s) => {
        ctx.save();
        ctx.translate(s.x, 6);
        ctx.rotate(s.rot);
        ctx.fillStyle = pal.mid;
        ctx.strokeStyle = pal.bright;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(0, -s.h); ctx.lineTo(s.w, -s.h * 0.35); ctx.lineTo(s.w * 0.6, 2);
        ctx.lineTo(-s.w * 0.6, 2); ctx.lineTo(-s.w, -s.h * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();
    }

    _drawBarrier(ctx, cx, cy, ts, elapsedTime, flare, mc, lc, dc) {
      const f = flare || 0;
      const shake = f > 0 ? Math.sin(elapsedTime * 55) * f * 2.2 : 0;
      const half = ts * 0.46;
      ctx.save();
      ctx.translate(cx + shake, cy);
      ctx.fillStyle = dc;
      ctx.globalAlpha = Math.min(0.85, 0.4 + f * 0.35);
      this._roundRect(ctx, -half, -half, half * 2, half * 2, 10);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = f > 0.15 ? "#ffffff" : lc;
      ctx.shadowColor = mc;
      ctx.shadowBlur = 10 + f * 12;
      ctx.lineWidth = 2.2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(-half + 7, i * 10); ctx.lineTo(half - 7, i * 10); ctx.stroke();
      }
      ctx.restore();
    }

    _drawExitBarrier(ctx, cx, cy, ts, elapsedTime, rescuedCount, totalFairies, flare) {
      const f = flare || 0;
      const half = ts * 0.46;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = "rgba(76, 29, 149, 0.48)";
      this._roundRect(ctx, -half, -half, half * 2, half * 2, 10);
      ctx.fill();
      ctx.strokeStyle = f > 0.2 ? "#ffffff" : "#fde68a";
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 10 + f * 12;
      ctx.lineWidth = 2.2;
      this._roundRect(ctx, -half + 2, -half + 2, half * 2 - 4, half * 2 - 4, 9);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.font = "700 8px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef08a";
      ctx.fillText(`${Math.max(0, totalFairies - rescuedCount)} LEFT`, 0, 4);
      ctx.restore();
    }

    _drawTempBarriers(ctx, tempBarriers, elapsedTime) {
      tempBarriers.forEach((tb) => {
        const half = 20;
        ctx.save();
        ctx.translate(tb.x, tb.y);
        if (tb.active) {
          const flicker = tb.warning ? 0.5 + 0.5 * Math.sin(elapsedTime * 18) : 1;
          ctx.fillStyle = tb.color || "#fbbf24";
          ctx.globalAlpha = 0.28 * flicker;
          this._roundRect(ctx, -half, -half, half * 2, half * 2, 8);
          ctx.fill();
          ctx.strokeStyle = tb.warning ? "#ffffff" : (tb.color || "#fbbf24");
          ctx.globalAlpha = 0.85 * flicker;
          ctx.lineWidth = 2.2;
          this._roundRect(ctx, -half + 1, -half + 1, half * 2 - 2, half * 2 - 2, 8);
          ctx.stroke();
        } else {
          ctx.strokeStyle = tb.warning ? "#fde68a" : (tb.color || "#fbbf24");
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
        const r = st.radius || 14;
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(elapsedTime * 1.5);
        ctx.fillStyle = "#2e1065";
        ctx.strokeStyle = st.color || "#fbbf24";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
    }

    _drawRipples(ctx, ripples) {
      ctx.save();
      ripples.forEach((rip) => {
        const alpha = Math.max(0, rip.life / rip.maxLife);
        ctx.strokeStyle = rip.color;
        ctx.globalAlpha = alpha * 0.9;
        ctx.lineWidth = 2.6 * alpha + 0.8;
        ctx.beginPath(); ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.restore();
    }

    _drawUnlockEffects(ctx, effects) {
      ctx.save();
      effects.forEach((e) => {
        const p = 1 - Math.max(0, e.life / e.maxLife);
        const fade = Math.max(0, 1 - Math.pow(p, 1.4));
        ctx.globalAlpha = fade;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = Math.max(1.5, 4.5 * (1 - p));
        ctx.beginPath(); ctx.moveTo(e.fromX, e.fromY); ctx.lineTo(e.toX, e.toY); ctx.stroke();
        ctx.beginPath(); ctx.arc(e.toX, e.toY, 12 + p * 44, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.restore();
    }

    _drawHeroBumpGlow(ctx, hero) {
      ctx.save();
      ctx.globalAlpha = (hero.bumpGlow || 0) * 0.6;
      ctx.fillStyle = hero.bumpColor || "#fde68a";
      ctx.beginPath(); ctx.arc(hero.x, hero.y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    _drawStartPortal(ctx, spawn, elapsedTime) {
      if (!spawn) return;
      ctx.save();
      ctx.translate(spawn.x, spawn.y);
      ctx.rotate(elapsedTime * 1.1);
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    _drawExitPortal(ctx, goal, elapsedTime, isOpen, rescuedCount, totalFairies) {
      if (!goal) return;
      ctx.save();
      ctx.translate(goal.x, goal.y);
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, isOpen ? 38 : 26);
      aura.addColorStop(0, "#ffffff");
      aura.addColorStop(0.45, isOpen ? "rgba(251,191,36,0.75)" : "rgba(168,85,247,0.35)");
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, 0, isOpen ? 38 : 26, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.rotate(elapsedTime * (isOpen ? 2.4 : 0.8));
      ctx.strokeStyle = isOpen ? "#fde68a" : "#c084fc";
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      ctx.font = "700 8px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef08a";
      ctx.fillText(isOpen ? "CROWN!" : `${rescuedCount}/${totalFairies}`, 0, 26);
      ctx.restore();
    }

    _drawFairies(ctx, fairies, elapsedTime) {
      if (!FairyRescue.FairySprite) return;
      fairies.forEach((f) => {
        const popBounce = f.rescuePop ? Math.sin(f.rescuePop * Math.PI) * 0.42 : 0;
        FairyRescue.FairySprite.draw(ctx, f, elapsedTime, {
          role: f.rescued ? "rescued" : "trapped",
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
      animations.forEach((a) => {
        const p = 1 - Math.max(0, a.life / a.maxLife);
        const fade = Math.max(0, 1 - Math.pow(p, 1.5));
        ctx.globalAlpha = fade;
        ctx.strokeStyle = a.color;
        ctx.lineWidth = Math.max(1, 3.6 * (1 - p));
        ctx.beginPath(); ctx.arc(a.x, a.y, 14 + p * 46, 0, Math.PI * 2); ctx.stroke();
        ctx.font = "700 11px 'Palatino Linotype', Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#fef9c3";
        ctx.fillText(a.label, a.x, a.y - 26 - p * 26);
      });
      ctx.restore();
    }

    _drawBorderTrees(ctx, elapsedTime) {
      this.borderTrees.forEach((t, i) => {
        this._drawAncientTree(ctx, t.x, t.y, t.r, i, elapsedTime);
      });
    }

    _drawStardust(ctx, elapsedTime) {
      ctx.save();
      this.stardust.forEach((s, idx) => {
        const x = s.baseX + Math.sin(elapsedTime * 0.7 + s.phase) * s.ampX;
        const y = (this.height - 20) - ((elapsedTime * s.speed + s.phase * 30) % (this.height - 40));
        ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsedTime * 2.5 + s.phase));
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(x, y, s.radius, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }

    _drawVignette(ctx) {
      const grad = ctx.createRadialGradient(this.width * 0.5, this.height * 0.5, this.width * 0.34, this.width * 0.5, this.height * 0.5, this.width * 0.66);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(6, 2, 18, 0.5)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  FairyRescue.Level3KingdomRenderer = Level3KingdomRenderer;
})(window);
