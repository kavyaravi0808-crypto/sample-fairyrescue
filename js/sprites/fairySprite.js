/* ==========================================================================
   Fairy Rescue - 2D Animated Fairy Character Sprites & Dust Trail
   Draws crisp, magical, easily identifiable 2D fairy characters on Canvas
   with fluttering layered wings, flowing dresses, hair/crowns, magic wands,
   glowing halos, trapped crystal bubbles, and trailing fairy-dust sparkles.
   ========================================================================== */

(function (global) {
  "use strict";

  const FairyRescue = (global.FairyRescue = global.FairyRescue || {});

  /**
   * Draws a single expressive 2D fairy character centered at (x, y).
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} fairy
   * @param {number} elapsedTime - Continuous animation time in seconds.
   * @param {object} [opts] - { role: 'hero'|'trapped'|'rescued', vx, vy, scale, showLabel }
   */
  function drawFairy(ctx, fairy, elapsedTime, opts) {
    const options = opts || {};
    const role = options.role || (fairy.rescued ? "rescued" : "trapped");
    const isHero = role === "hero";
    const isTrapped = role === "trapped";
    const vx = options.vx || 0;
    const vy = options.vy || 0;
    const speed = Math.hypot(vx, vy);
    const moving = speed > 6;
    const phase = (fairy.id || 0) * 1.7 + (isHero ? 0.4 : 0);

    const scale = options.scale || (isHero ? 1.08 : 0.98);
    const palette = fairy.palette || {
      glow: fairy.color || "#ffe680",
      wingOuter: fairy.wingColor || "#fff3b0",
      wingInner: "#ffffff",
      dress: fairy.color || "#ffd166",
      dressTrim: "#fff9db",
      hair: "#f6c453",
      skin: "#ffe8d6"
    };

    // Movement-driven hover bob, lean angle, and wing beat frequency
    const bobAmp = isTrapped ? 3.2 : moving ? 2.2 : 3.8;
    const bobFreq = isTrapped ? 2.6 : moving ? 6.5 : 3.1;
    const bobY = Math.sin(elapsedTime * bobFreq + phase) * bobAmp;

    const wingFreq = moving ? 24 : isTrapped ? 14 : 17;
    const wingBeat = Math.sin(elapsedTime * wingFreq + phase);
    const wingOpen = 0.72 + 0.28 * wingBeat;
    const tilt = Math.max(-0.28, Math.min(0.28, vx * 0.0022)) + Math.sin(elapsedTime * 2 + phase) * 0.04;
    const facing = vx < -12 ? -1 : vx > 12 ? 1 : 1;

    ctx.save();
    ctx.translate(fairy.x, fairy.y);

    // 1. Ground beacon ring for instant visibility during gameplay
    _drawGroundBeacon(ctx, palette.glow, elapsedTime, phase, isHero, isTrapped);

    // Apply bob + scale for character body
    ctx.save();
    ctx.translate(0, bobY);
    ctx.scale(scale, scale);

    // 2. Radiant magical aura glow behind fairy
    const auraRadius = isHero ? 30 : 27;
    const auraPulse = 0.85 + 0.15 * Math.sin(elapsedTime * 3.4 + phase);
    const aura = ctx.createRadialGradient(0, -1, 2, 0, -1, auraRadius * auraPulse);
    aura.addColorStop(0, palette.glow);
    aura.addColorStop(0.42, _hexWithAlpha(palette.glow, isHero ? 0.55 : 0.45));
    aura.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -1, auraRadius * auraPulse, 0, Math.PI * 2);
    ctx.fill();

    // 3. Soft dark outline halo under body so fairy pops cleanly over bright grass/paths
    ctx.fillStyle = "rgba(7, 16, 30, 0.34)";
    ctx.beginPath();
    ctx.ellipse(0, 1, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4. Fairy body group (tilts slightly with movement velocity)
    ctx.save();
    ctx.rotate(tilt);

    // Flowing fluttering translucent wings (drawn behind torso)
    _drawWings(ctx, palette, wingOpen, elapsedTime, phase);

    // Tiny legs/boots gently tucked in flight
    ctx.strokeStyle = "#f9e7dc";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-2.5, 7);
    ctx.lineTo(-3.5 + (moving ? -vx * 0.01 : 0), 12);
    ctx.moveTo(2.5, 7);
    ctx.lineTo(3.5 + (moving ? -vx * 0.01 : 0), 11.5);
    ctx.stroke();

    // Flowing petal dress / tunic
    const dressSway = Math.sin(elapsedTime * (moving ? 9 : 3.2) + phase) * 1.6;
    ctx.fillStyle = palette.dress;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, -1.5);
    ctx.lineTo(4, -1.5);
    ctx.quadraticCurveTo(8, 5, 8.5 + dressSway, 9.5);
    ctx.quadraticCurveTo(0, 7.5, -8.5 + dressSway, 9.5);
    ctx.quadraticCurveTo(-8, 5, -4, -1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dress luminous belt trim
    ctx.strokeStyle = palette.dressTrim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4.2, -0.5);
    ctx.lineTo(4.2, -0.5);
    ctx.stroke();

    // Arms & glowing hero wand
    ctx.strokeStyle = palette.skin;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-4.2, -0.5);
    ctx.lineTo(-8.2, 2.5);
    ctx.moveTo(4.2, -0.5);
    ctx.lineTo(8.5 * facing, -3.2);
    ctx.stroke();

    if (isHero) {
      const wx = 8.5 * facing;
      const wy = -3.2;
      const tipX = 14.5 * facing;
      const tipY = -9.5;
      ctx.strokeStyle = "#f7c95c";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Wand star tip
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#ffe680";
      ctx.shadowBlur = 10;
      _drawStar(ctx, tipX, tipY, 4, 4.8, 1.8, elapsedTime * 2.6);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Flowing hair back layer
    ctx.fillStyle = palette.hair;
    ctx.beginPath();
    ctx.arc(0, -6.5, 6.4, Math.PI * 0.72, Math.PI * 2.28);
    ctx.quadraticCurveTo(6.8, -1, 5.2 + dressSway * 0.5, 2.2);
    ctx.quadraticCurveTo(0, 0.2, -5.2 + dressSway * 0.5, 2.2);
    ctx.quadraticCurveTo(-6.8, -1, -5.8, -5.5);
    ctx.closePath();
    ctx.fill();

    // Cute fairy head
    ctx.fillStyle = palette.skin;
    ctx.beginPath();
    ctx.arc(0, -6.2, 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Hair bangs framing forehead
    ctx.fillStyle = palette.hair;
    ctx.beginPath();
    ctx.arc(0, -7.2, 5.3, Math.PI, 0);
    ctx.quadraticCurveTo(3.2, -6.8, 1.5, -8.3);
    ctx.quadraticCurveTo(-0.5, -6.6, -2.5, -8.1);
    ctx.quadraticCurveTo(-4, -6.8, -5.3, -7.2);
    ctx.closePath();
    ctx.fill();

    // Expressive eyes & rosy cheeks
    const eyeShift = moving ? Math.sign(vx) * 0.8 : 0;
    ctx.fillStyle = "#1f2438";
    ctx.beginPath();
    ctx.arc(-1.8 + eyeShift, -5.7, 0.95, 0, Math.PI * 2);
    ctx.arc(1.8 + eyeShift, -5.7, 0.95, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 130, 165, 0.65)";
    ctx.beginPath();
    ctx.arc(-3.1 + eyeShift, -4.6, 1.05, 0, Math.PI * 2);
    ctx.arc(3.1 + eyeShift, -4.6, 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Crown for Hero Fairy / tiny blossom hairpin for Trapped Fairies
    if (isHero) {
      ctx.fillStyle = "#ffe680";
      ctx.strokeStyle = "#fff9dc";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-4, -10.8);
      ctx.lineTo(-2.5, -14.2);
      ctx.lineTo(0, -12.0);
      ctx.lineTo(2.5, -14.2);
      ctx.lineTo(4, -10.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = palette.glow;
      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(4.2, -9.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore(); // end tilt

    // 5. Orbiting fairy sparkles
    for (let i = 0; i < 3; i++) {
      const ang = elapsedTime * (isHero ? 2.4 : 1.7) + phase + (i * Math.PI * 2) / 3;
      const sx = Math.cos(ang) * (isHero ? 16 : 14);
      const sy = Math.sin(ang * 1.15) * 11 - 1;
      const sparkAlpha = 0.45 + 0.55 * Math.sin(elapsedTime * 5 + i * 2.1);
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = sparkAlpha;
      _drawStar(ctx, sx, sy, 4, 2.6, 0.9, ang);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 6. Shimmering enchanted crystal bubble cage for trapped fairies
    if (isTrapped) {
      _drawTrappedBubble(ctx, palette.glow, elapsedTime, phase);
    }

    ctx.restore(); // end bob/scale

    // 7. Clear identification pill label (Hero / Fairy name)
    if (options.showLabel !== false) {
      const label = options.label || (isHero ? "YOU" : fairy.name || "Fairy");
      _drawBadge(ctx, label, isHero ? 25 : 27, palette.glow, isHero);
    }

    // 8. Gentle floating pointer chevron above the Hero Fairy
    if (isHero) {
      const ptrY = -28 + Math.sin(elapsedTime * 4) * 2.5;
      ctx.fillStyle = "#ffe680";
      ctx.shadowColor = "#ffe680";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, ptrY + 5);
      ctx.lineTo(-4.5, ptrY);
      ctx.lineTo(4.5, ptrY);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  function _drawGroundBeacon(ctx, color, elapsedTime, phase, isHero, isTrapped) {
    const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * (isTrapped ? 3.2 : 2.4) + phase);
    const radius = isHero ? 16 : 19 + pulse * 3;

    ctx.save();
    ctx.translate(0, 10);
    ctx.strokeStyle = color;
    ctx.lineWidth = isHero ? 2 : 1.7;
    ctx.globalAlpha = isTrapped ? 0.52 * pulse : 0.72;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function _drawWings(ctx, palette, wingOpen, elapsedTime, phase) {
    ctx.save();
    const shimmer = 0.8 + 0.2 * Math.sin(elapsedTime * 8 + phase);

    // Draw symmetric left (-1) and right (1) wings
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.scale(side, 1);

      // Upper grand iridescent wing
      ctx.save();
      ctx.rotate(-0.42 + (1 - wingOpen) * 0.48);
      const uGrad = ctx.createLinearGradient(0, 0, 19, -12);
      uGrad.addColorStop(0, _hexWithAlpha(palette.wingInner, 0.92));
      uGrad.addColorStop(0.55, _hexWithAlpha(palette.wingOuter, 0.82 * shimmer));
      uGrad.addColorStop(1, _hexWithAlpha(palette.glow, 0.45));

      ctx.fillStyle = uGrad;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(2, -2);
      ctx.bezierCurveTo(10, -14, 21, -13, 18.5, -3.5);
      ctx.bezierCurveTo(16, 2.2, 8, 1.8, 2, -0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Delicate wing vein accent
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(3, -1.5);
      ctx.quadraticCurveTo(11, -7.5, 16, -6);
      ctx.stroke();
      ctx.restore();

      // Lower dainty secondary wing
      ctx.save();
      ctx.rotate(0.28 + (1 - wingOpen) * 0.28);
      ctx.fillStyle = _hexWithAlpha(palette.wingOuter, 0.74 * shimmer);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(2, 1);
      ctx.bezierCurveTo(10, 0, 14.5, 6.5, 10.5, 9.5);
      ctx.bezierCurveTo(6.5, 11.2, 3.2, 6, 2, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    });

    ctx.restore();
  }

  function _drawTrappedBubble(ctx, glowColor, elapsedTime, phase) {
    const shimmer = 0.68 + 0.32 * Math.sin(elapsedTime * 3.1 + phase);

    ctx.save();
    // Soft translucent glass fill
    const bGrad = ctx.createRadialGradient(-5, -6, 2, 0, 0, 19);
    bGrad.addColorStop(0, "rgba(255, 255, 255, 0.24)");
    bGrad.addColorStop(0.7, _hexWithAlpha(glowColor, 0.14));
    bGrad.addColorStop(1, "rgba(225, 250, 255, 0.42)");
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(0, -1, 18.5, 0, Math.PI * 2);
    ctx.fill();

    // Glowing bubble rim
    ctx.strokeStyle = _hexWithAlpha("#e6fbff", 0.75 * shimmer + 0.2);
    ctx.lineWidth = 1.6;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(0, -1, 18.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Delicate enchanted vine ribbon bands signifying captivity
    ctx.strokeStyle = "rgba(110, 247, 198, 0.6)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(0, -1, 18.5, -0.55, 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -1, 18.5, 2.25, 3.65);
    ctx.stroke();

    // Glossy specular bubble highlights
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.beginPath();
    ctx.ellipse(-6.5, -8.5, 4.2, 2.1, -0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-10.5, -4, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function _drawBadge(ctx, text, yOffset, accentColor, isHero) {
    ctx.save();
    ctx.font = "700 8.5px 'Segoe UI', sans-serif";
    const textWidth = ctx.measureText(text).width;
    const padX = 6;
    const pillW = textWidth + padX * 2;
    const pillH = 13;

    ctx.fillStyle = isHero ? "rgba(20, 34, 24, 0.88)" : "rgba(10, 18, 34, 0.84)";
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect
      ? ctx.roundRect(-pillW / 2, yOffset - pillH / 2, pillW, pillH, 6.5)
      : ctx.rect(-pillW / 2, yOffset - pillH / 2, pillW, pillH);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isHero ? "#fff6c2" : "#f5fbff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, yOffset + 0.5);
    ctx.restore();
  }

  function _drawStar(ctx, cx, cy, spikes, outerR, innerR, rot) {
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const ang = rot + (i * Math.PI) / spikes;
      const r = i % 2 === 0 ? outerR : innerR;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function _hexWithAlpha(hex, alpha) {
    if (!hex || hex[0] !== "#" || (hex.length !== 7 && hex.length !== 4)) {
      return `rgba(255, 255, 255, ${alpha})`;
    }
    let r, g, b;
    if (hex.length === 4) {
      r = parseInt(hex[1] + hex[1], 16);
      g = parseInt(hex[2] + hex[2], 16);
      b = parseInt(hex[3] + hex[3], 16);
    } else {
      r = parseInt(hex.slice(1, 3), 16);
      g = parseInt(hex.slice(3, 5), 16);
      b = parseInt(hex.slice(5, 7), 16);
    }
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /**
   * Lightweight particle system for trailing fairy-dust sparkles behind moving fairies.
   */
  class FairyDustTrail {
    constructor(maxParticles) {
      this.maxParticles = maxParticles || 45;
      this.particles = [];
    }

    emit(x, y, color, count) {
      const n = count || 1;
      for (let i = 0; i < n; i++) {
        if (this.particles.length >= this.maxParticles) {
          this.particles.shift();
        }
        this.particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 18 - 8,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9,
          size: 1.6 + Math.random() * 2.2,
          color: color || "#ffe680"
        });
      }
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    render(ctx) {
      if (!this.particles.length) return;
      ctx.save();
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const ratio = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = ratio * 0.9;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * ratio + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    clear() {
      this.particles.length = 0;
    }
  }

  FairyRescue.FairySprite = {
    draw: drawFairy,
    Trail: FairyDustTrail
  };
})(window);
