// Tom's Great Escape — Tom the turkey: his drawing and his physics.
// He is drawn entirely with canvas paths: a fan tail, a round brown body,
// a red wattle and a yellow beak, with legs that pump as he runs, tuck
// when he jumps, and stretch flat when he slides under a swinging knife.

import { COLOURS, GROUND_Y, RUN, TURKEY_X } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = TURKEY_X;
    this.y = GROUND_Y; // feet on the dirt
    this.vy = 0;
    this.jumpsUsed = 0;
    this.sliding = false;
    this.slideTimer = 0;
    this.slideCooldown = 0;
    this.runPhase = 0; // drives the leg pump
    this.squash = 0; // landing squash, decays to 0
  }

  get onGround() {
    return this.y >= GROUND_Y;
  }

  get width() {
    return this.sliding ? 108 : 78;
  }

  get height() {
    return this.sliding ? 46 : 92;
  }

  // The box the world tests against obstacles: smaller than the drawing,
  // so near misses feel fair and the screenshots read as close calls.
  hitbox() {
    if (this.sliding) return { x: this.x - 52, y: this.y - 42, w: 104, h: 40 };
    return { x: this.x - 30, y: this.y - 84, w: 62, h: 82 };
  }

  tryJump(sounds) {
    if (this.sliding) return false;
    if (this.onGround) {
      this.vy = RUN.jumpVelocity;
      this.jumpsUsed = 1;
      this.squash = 0;
      sounds.jump();
      return true;
    }
    if (this.jumpsUsed < 2) {
      this.vy = RUN.doubleJumpVelocity;
      this.jumpsUsed = 2;
      sounds.doubleJump();
      return true;
    }
    return false;
  }

  trySlide() {
    if (!this.onGround || this.slideCooldown > 0) return false;
    this.sliding = true;
    this.slideTimer = RUN.slideTime;
    return true;
  }

  update(dt, speed) {
    this.runPhase += dt * (speed / 28);
    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.sliding = false;
        this.slideCooldown = RUN.slideCooldown;
      }
    }
    if (this.slideCooldown > 0) this.slideCooldown -= dt;
    if (!this.onGround || this.vy !== 0) {
      this.vy += RUN.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.jumpsUsed = 0;
        this.squash = 1; // a little landing squash
      }
    }
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 4);
  }

  draw(ctx, time, invulnerable) {
    ctx.save();
    if (invulnerable && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35; // hurt flashing
    const squashY = 1 - this.squash * 0.18;
    const squashX = 1 + this.squash * 0.18;
    ctx.translate(this.x, this.y);
    ctx.scale(squashX, squashY);
    if (this.sliding) this.drawSliding(ctx, time);
    else this.drawRunning(ctx, time);
    ctx.restore();
  }

  drawRunning(ctx, time) {
    const airborne = !this.onGround;
    const legSwing = airborne ? 0.5 : Math.sin(this.runPhase) * 0.7;
    const bob = airborne ? 0 : Math.abs(Math.sin(this.runPhase)) * 3;

    // Fan tail: five feathers fanning up behind him.
    ctx.save();
    ctx.translate(-26, -58 - bob);
    ctx.rotate(-0.25);
    for (let i = 0; i < 5; i++) {
      const angle = -0.9 + i * 0.45;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = i % 2 === 0 ? COLOURS.turkeyBody : COLOURS.turkeyLight;
      ctx.beginPath();
      ctx.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLOURS.featherTip;
      ctx.beginPath();
      ctx.ellipse(0, -50, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Legs: orange sticks pumping while he runs, tucked while airborne.
    ctx.strokeStyle = COLOURS.beak;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const legLift = airborne ? 14 : 0;
    for (const side of [-1, 1]) {
      const swing = legSwing * side;
      ctx.beginPath();
      ctx.moveTo(-6 + side * 10, -28 - bob);
      ctx.lineTo(-6 + side * 10 + swing * 14, -legLift);
      ctx.stroke();
      // Three-toed foot.
      ctx.beginPath();
      ctx.moveTo(-6 + side * 10 + swing * 14, -legLift);
      ctx.lineTo(-12 + side * 10 + swing * 14, 0);
      ctx.moveTo(-6 + side * 10 + swing * 14, -legLift);
      ctx.lineTo(0 + side * 10 + swing * 14, 0);
      ctx.stroke();
    }

    // Body: a plump brown oval, tilted forward as he runs.
    ctx.save();
    ctx.translate(0, -52 - bob);
    ctx.rotate(airborne ? -0.12 : 0.08);
    ctx.fillStyle = COLOURS.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    // Belly highlight.
    ctx.fillStyle = COLOURS.turkeyLight;
    ctx.beginPath();
    ctx.ellipse(6, 8, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing, darker and swept back.
    ctx.fillStyle = COLOURS.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(-6, -2, 20, 13, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLOURS.turkeyLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, -8);
    ctx.quadraticCurveTo(-2, 2, 12, -6);
    ctx.stroke();
    ctx.restore();

    // Neck and head, up front and alert.
    ctx.save();
    ctx.translate(24, -82 - bob);
    ctx.fillStyle = COLOURS.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, 8, 9, 16, 0.15, 0, Math.PI * 2);
    ctx.fill();
    // Head.
    ctx.fillStyle = COLOURS.turkeyLight;
    ctx.beginPath();
    ctx.arc(4, -6, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = COLOURS.beak;
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(28, -4);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.fill();
    // Wattle: the red dangle that says "turkey".
    ctx.fillStyle = COLOURS.wattle;
    ctx.beginPath();
    ctx.ellipse(16, 4, 4, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Eye, wide and worried, with a white glint.
    ctx.fillStyle = '#1c1210';
    ctx.beginPath();
    ctx.arc(8, -10, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(9.2, -11.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawSliding(ctx, time) {
    // Low and stretched: body flat, tail up, beak forward, feet skidding.
    ctx.save();
    ctx.translate(0, -22);
    ctx.rotate(-0.06);
    // Tail feathers up behind.
    ctx.fillStyle = COLOURS.turkeyBody;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(-44, -8);
      ctx.rotate(-0.7 + i * 0.35);
      ctx.beginPath();
      ctx.ellipse(0, -18, 7, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Flat body.
    ctx.fillStyle = COLOURS.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 52, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.turkeyLight;
    ctx.beginPath();
    ctx.ellipse(8, 4, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head stretched forward.
    ctx.fillStyle = COLOURS.turkeyLight;
    ctx.beginPath();
    ctx.arc(48, -8, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.beak;
    ctx.beginPath();
    ctx.moveTo(58, -10);
    ctx.lineTo(72, -6);
    ctx.lineTo(58, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLOURS.wattle;
    ctx.beginPath();
    ctx.ellipse(58, 2, 3.5, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1210';
    ctx.beginPath();
    ctx.arc(51, -12, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Skid dust.
    ctx.fillStyle = 'rgba(190, 150, 100, 0.5)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-56 - i * 10, -4 - Math.sin(time * 9 + i) * 3, 4 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
