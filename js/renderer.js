/* ==========================================================================
   Fairy Rescue - HTML5 Canvas Fantasy Background Renderer
   Renders layered sky, moon, twinkling stars, parallax hills/mountains,
   level-specific landmarks (meadow, forest, castle), drifting mist,
   glowing flora, and animated fireflies.
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});

  class FantasyRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = FairyRescue.CONFIG.CANVAS_WIDTH;
      this.height = FairyRescue.CONFIG.CANVAS_HEIGHT;

      this.stars = this._createStars(FairyRescue.CONFIG.STAR_COUNT);
      this.fireflies = this._createFireflies(FairyRescue.CONFIG.FIREFLY_COUNT);
      this.flora = this._createFlora(14);
      this.mistBands = [
        { y: 0.69, height: 54, speed: 9, offset: 0, alpha: 0.65 },
        { y: 0.78, height: 42, speed: -6, offset: 320, alpha: 0.45 }
      ];
    }

    resize(logicalWidth, logicalHeight, dpr) {
      this.width = logicalWidth;
      this.height = logicalHeight;
      this.canvas.width = Math.round(logicalWidth * dpr);
      this.canvas.height = Math.round(logicalHeight * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _createStars(count) {
      const stars = [];
      for (let i = 0; i < count; i++) {
        // Deterministic pseudo-random distribution for consistent beauty
        const seed = (i + 1) * 9301 + 49297;
        const r1 = Math.abs(Math.sin(seed * 0.013));
        const r2 = Math.abs(Math.cos(seed * 0.029));
        stars.push({
          x: r1,
          y: r2 * 0.56,
          size: 0.9 + (i % 4) * 0.55,
          phase: i * 1.13,
          speed: 1.0 + (i % 5) * 0.45
        });
      }
      return stars;
    }

    _createFireflies(count) {
      const list = [];
      for (let i = 0; i < count; i++) {
        list.push({
          x: Math.random() * this.width,
          y: this.height * (0.26 + Math.random() * 0.62),
          radius: 1.6 + Math.random() * 2.2,
          speedX: -12 + Math.random() * 24,
          speedY: -8 + Math.random() * 16,
          phase: Math.random() * Math.PI * 2,
          pulseSpeed: 1.5 + Math.random() * 2.2,
          colorIndex: i % 3
        });
      }
      return list;
    }

    _createFlora(count) {
      const items = [];
      for (let i = 0; i < count; i++) {
        items.push({
          xRatio: (i + 0.5) / count + ((i % 3) - 1) * 0.018,
          height: 16 + (i % 4) * 9,
          type: i % 2 === 0 ? "mushroom" : "blossom",
          colorIndex: i % 3,
          phase: i * 0.8
        });
      }
      return items;
    }

    update(dt) {
      for (let i = 0; i < this.fireflies.length; i++) {
        const f = this.fireflies[i];
        f.phase += dt * f.pulseSpeed;
        f.x += f.speedX * dt + Math.sin(f.phase * 0.7) * 6 * dt;
        f.y += f.speedY * dt + Math.cos(f.phase * 0.6) * 5 * dt;

        // Soft wrap inside scene bounds
        if (f.x < -16) f.x = this.width + 16;
        if (f.x > this.width + 16) f.x = -16;
        if (f.y < this.height * 0.18) f.y = this.height * 0.88;
        if (f.y > this.height * 0.92) f.y = this.height * 0.22;
      }
    }

    render(level, elapsedTime) {
      if (!level || !level.theme) return;
      const ctx = this.ctx;
      const theme = level.theme;

      ctx.clearRect(0, 0, this.width, this.height);

      // 1. Sky gradient & horizon aura
      this._drawSky(ctx, theme);

      // 2. Twinkling stars & glowing moon
      this._drawStars(ctx, elapsedTime);
      this._drawMoon(ctx, theme.moon, elapsedTime);

      // 3. Distant parallax mountains
      this._drawMountainLayer(ctx, theme.farMountains, 0.57, 68, 0.0062, 1.1);

      // 4. Midground level landmark (castle spires, tall pines, or gentle ridge)
      if (theme.landmark === "castle") {
        this._drawCastleSilhouette(ctx, theme);
      }
      this._drawMountainLayer(ctx, theme.midMountains, 0.66, 48, 0.0085, 2.7);

      // 5. Drifting magical mist (back band)
      this._drawMist(ctx, theme.mistColor, this.mistBands[0], elapsedTime);

      // 6. Near hills & framing silhouettes
      this._drawMountainLayer(ctx, theme.nearHills, 0.75, 26, 0.011, 4.4);
      if (theme.landmark === "forest") {
        this._drawPineForest(ctx, theme.treeColor, 0.78, 16, 1.0);
      } else {
        this._drawMeadowTrees(ctx, theme.treeColor);
      }

      // 7. Front mist ribbon
      this._drawMist(ctx, theme.mistColor, this.mistBands[1], elapsedTime);

      // 8. Ground terrain with luminous rim
      this._drawGround(ctx, theme);

      // 9. Glowing fantasy flora (mushrooms & blossoms)
      this._drawFlora(ctx, theme, elapsedTime);

      // 10. Animated fireflies & fairy dust sparkles
      this._drawFireflies(ctx, theme.fireflyColors);

      // 11. Subtle vignette for cinematic depth
      this._drawVignette(ctx);
    }

    _drawSky(ctx, theme) {
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      grad.addColorStop(0, theme.skyTop);
      grad.addColorStop(0.48, theme.skyMid);
      grad.addColorStop(0.84, theme.skyHorizon);
      grad.addColorStop(1, theme.groundBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Soft horizon aurora glow
      const glow = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.7,
        40,
        this.width * 0.5,
        this.height * 0.7,
        this.width * 0.62
      );
      glow.addColorStop(0, theme.skyGlow);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    _drawStars(ctx, elapsedTime) {
      ctx.save();
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsedTime * s.speed + s.phase));
        const x = s.x * this.width;
        const y = s.y * this.height;

        ctx.globalAlpha = twinkle;
        ctx.fillStyle = i % 5 === 0 ? "#a8f3ff" : "#fff6dc";
        ctx.beginPath();
        ctx.arc(x, y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMoon(ctx, moon, elapsedTime) {
      const cx = this.width * moon.x;
      const cy = this.height * moon.y;
      const pulse = 1 + Math.sin(elapsedTime * 0.8) * 0.04;

      ctx.save();
      // Outer halo
      const halo = ctx.createRadialGradient(cx, cy, moon.radius * 0.5, cx, cy, moon.radius * 3.8 * pulse);
      halo.addColorStop(0, moon.halo);
      halo.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, moon.radius * 3.8 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Moon disc
      ctx.fillStyle = moon.core;
      ctx.shadowColor = moon.core;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(cx, cy, moon.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawMountainLayer(ctx, color, baseYRatio, amp, freq, phase) {
      const baseY = this.height * baseYRatio;
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, this.height);

      for (let x = 0; x <= this.width; x += 24) {
        const ridge =
          Math.sin(x * freq + phase) * amp +
          Math.sin(x * freq * 2.1 + phase * 1.7) * (amp * 0.42);
        ctx.lineTo(x, baseY - Math.abs(ridge) + amp * 0.25);
      }

      ctx.lineTo(this.width, this.height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawCastleSilhouette(ctx, theme) {
      const cx = this.width * 0.5;
      const baseY = this.height * 0.67;

      ctx.save();
      ctx.fillStyle = "#19123a";

      // Main keep body
      ctx.fillRect(cx - 110, baseY - 125, 220, 140);

      // Towers (left outer, left inner, center spire, right inner, right outer)
      const towers = [
        { x: cx - 128, w: 36, h: 155, spire: 48 },
        { x: cx - 72, w: 42, h: 185, spire: 62 },
        { x: cx - 26, w: 52, h: 220, spire: 82 },
        { x: cx + 30, w: 42, h: 185, spire: 62 },
        { x: cx + 92, w: 36, h: 155, spire: 48 }
      ];

      towers.forEach((t) => {
        ctx.fillRect(t.x, baseY - t.h, t.w, t.h + 20);
        // Pointed turret roof
        ctx.beginPath();
        ctx.moveTo(t.x - 5, baseY - t.h);
        ctx.lineTo(t.x + t.w / 2, baseY - t.h - t.spire);
        ctx.lineTo(t.x + t.w + 5, baseY - t.h);
        ctx.closePath();
        ctx.fill();
      });

      // Warm glowing castle windows
      ctx.fillStyle = "#ffe8a3";
      ctx.shadowColor = theme.accentGlow;
      ctx.shadowBlur = 12;

      const windows = [
        [cx - 110, baseY - 122],
        [cx - 51, baseY - 150],
        [cx, baseY - 182],
        [cx, baseY - 135],
        [cx + 51, baseY - 150],
        [cx + 110, baseY - 122]
      ];
      windows.forEach(([wx, wy]) => {
        ctx.beginPath();
        ctx.arc(wx, wy, 4.2, Math.PI, 0);
        ctx.lineTo(wx + 4.2, wy + 11);
        ctx.lineTo(wx - 4.2, wy + 11);
        ctx.closePath();
        ctx.fill();
      });

      ctx.restore();
    }

    _drawPineForest(ctx, color, baseYRatio, count, scale) {
      const baseY = this.height * baseYRatio;
      ctx.save();
      ctx.fillStyle = color;

      for (let i = 0; i < count; i++) {
        const x = (i / (count - 1)) * this.width;
        const h = (84 + (i % 3) * 28 + (i % 5) * 9) * scale;
        const w = 32 + (i % 3) * 10;

        // Leave a slightly clearer vista in the center
        const distFromCenter = Math.abs(x - this.width * 0.5) / (this.width * 0.5);
        const heightFactor = 0.72 + distFromCenter * 0.42;
        const th = h * heightFactor;

        // Trunk
        ctx.fillRect(x - 4, baseY - 8, 8, 52);

        // Layered pine tiers
        for (let tier = 0; tier < 3; tier++) {
          const ty = baseY - th * (0.28 + tier * 0.25);
          const tw = w * (1.05 - tier * 0.22);
          ctx.beginPath();
          ctx.moveTo(x - tw, ty + th * 0.34);
          ctx.lineTo(x, ty - th * 0.22);
          ctx.lineTo(x + tw, ty + th * 0.34);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _drawMeadowTrees(ctx, color) {
      const trees = [
        { x: 64, trunkH: 138, crownR: 62 },
        { x: 146, trunkH: 96, crownR: 46 },
        { x: this.width - 140, trunkH: 102, crownR: 48 },
        { x: this.width - 56, trunkH: 146, crownR: 66 }
      ];
      const groundY = this.height * 0.86;

      ctx.save();
      ctx.fillStyle = color;

      trees.forEach((t) => {
        // Curved trunk
        ctx.beginPath();
        ctx.moveTo(t.x - 14, groundY);
        ctx.quadraticCurveTo(t.x - 7, groundY - t.trunkH * 0.5, t.x - 6, groundY - t.trunkH);
        ctx.lineTo(t.x + 8, groundY - t.trunkH);
        ctx.quadraticCurveTo(t.x + 9, groundY - t.trunkH * 0.5, t.x + 15, groundY);
        ctx.closePath();
        ctx.fill();

        // Lush rounded canopy silhouette
        ctx.beginPath();
        ctx.arc(t.x, groundY - t.trunkH - 8, t.crownR, 0, Math.PI * 2);
        ctx.arc(t.x - t.crownR * 0.58, groundY - t.trunkH + 8, t.crownR * 0.68, 0, Math.PI * 2);
        ctx.arc(t.x + t.crownR * 0.58, groundY - t.trunkH + 10, t.crownR * 0.64, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    _drawMist(ctx, mistColor, band, elapsedTime) {
      const baseY = this.height * band.y;
      ctx.save();
      ctx.fillStyle = mistColor;
      ctx.globalAlpha = band.alpha;

      const drift = (elapsedTime * band.speed + band.offset) % 360;
      for (let i = -1; i <= 4; i++) {
        const cx = i * 310 + drift;
        ctx.beginPath();
        ctx.ellipse(cx, baseY, 210, band.height * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawGround(ctx, theme) {
      const groundY = this.height * 0.84;

      ctx.save();
      const grad = ctx.createLinearGradient(0, groundY, 0, this.height);
      grad.addColorStop(0, theme.groundTop);
      grad.addColorStop(1, theme.groundBottom);
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(0, this.height);
      ctx.lineTo(0, groundY + 6);
      ctx.bezierCurveTo(
        this.width * 0.28,
        groundY - 16,
        this.width * 0.68,
        groundY + 18,
        this.width,
        groundY - 2
      );
      ctx.lineTo(this.width, this.height);
      ctx.closePath();
      ctx.fill();

      // Subtle glowing rim along the meadow crest
      ctx.strokeStyle = theme.grassHighlight;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, groundY + 6);
      ctx.bezierCurveTo(
        this.width * 0.28,
        groundY - 16,
        this.width * 0.68,
        groundY + 18,
        this.width,
        groundY - 2
      );
      ctx.stroke();
      ctx.restore();
    }

    _drawFlora(ctx, theme, elapsedTime) {
      const groundY = this.height * 0.875;

      ctx.save();
      for (let i = 0; i < this.flora.length; i++) {
        const item = this.flora[i];
        const x = item.xRatio * this.width;
        const y = groundY + Math.sin(item.xRatio * Math.PI * 2.2) * 8;
        const color = theme.floraColors[item.colorIndex % theme.floraColors.length];
        const glowPulse = 0.55 + 0.45 * Math.sin(elapsedTime * 1.6 + item.phase);

        // Stem
        ctx.strokeStyle = theme.grassHighlight;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + 10);
        ctx.lineTo(x, y - item.height * 0.55);
        ctx.stroke();

        // Glowing cap or blossom
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10 + glowPulse * 8;
        ctx.globalAlpha = 0.72 + glowPulse * 0.25;

        if (item.type === "mushroom") {
          ctx.beginPath();
          ctx.arc(x, y - item.height * 0.55, 7, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(x, y - item.height * 0.6, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawFireflies(ctx, colors) {
      ctx.save();
      for (let i = 0; i < this.fireflies.length; i++) {
        const f = this.fireflies[i];
        const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(f.phase));
        const color = colors[f.colorIndex % colors.length];

        // Soft halo
        const radial = ctx.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, f.radius * 4.5);
        radial.addColorStop(0, color);
        radial.addColorStop(1, "rgba(255, 255, 255, 0)");

        ctx.globalAlpha = glow * 0.75;
        ctx.fillStyle = radial;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Bright core
        ctx.globalAlpha = Math.min(1, glow + 0.15);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawVignette(ctx) {
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.48,
        this.width * 0.28,
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.66
      );
      grad.addColorStop(0, "rgba(0, 0, 0, 0)");
      grad.addColorStop(1, "rgba(5, 6, 20, 0.52)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  FairyRescue.FantasyRenderer = FantasyRenderer;
})(window);
