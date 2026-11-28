// Tom's Great Escape — Farmer Silas, the chase.
// He runs behind Tom with a carving knife in one hand and a straw hat
// that never falls off. How close he is shows the lives left: three
// hearts and he is a distant grumble; one heart and he is close enough
// to smell the gravy. When the hearts run out, he makes the catch.

import { COLOURS, FARMER, GROUND_Y } from './config.js';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = FARMER.startGap; // px behind the turkey
    this.runPhase = 0;
    this.lunge = 0; // extra forward lean right after a stumble
    this.caughtPose = false; // arms up in triumph on the caught screen
  }

  get x() {
    return FARMER.startGap - this.gap + 0; // screen x, set by the game
  }

  // Called by the game with the turkey's screen x: the farmer trails it.
  screenX(turkeyX) {
    return turkeyX - this.gap;
  }

  stumble() {
    this.gap = Math.max(FARMER.minGap, this.gap - FARMER.lungeOnStumble);
    this.lunge = 1;
  }

  cornEaten() {
    this.gap = Math.min(FARMER.startGap + 40, this.gap + FARMER.driftBackPerCorn);
  }

  update(dt, speed) {
    this.runPhase += dt * (speed / 24);
    if (this.lunge > 0) this.lunge = Math.max(0, this.lunge - dt * 1.6);
  }

  draw(ctx, turkeyX, time, caught = false) {
    const x = this.screenX(turkeyX);
    // Off the left edge he is simply out of frame; the game still draws
    // him when he is close enough to matter.
    if (x < -140 && !caught) return;
    const y = GROUND_Y;
    const swing = Math.sin(this.runPhase) * 0.8;
    const lean = 0.18 + this.lunge * 0.25;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0); // keep him upright; lean comes from the body parts

    // Legs: blue overalls pumping.
    ctx.strokeStyle = COLOURS.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const s = swing * side;
      ctx.beginPath();
      ctx.moveTo(-4 + side * 8, -52);
      ctx.lineTo(-4 + side * 8 + s * 16, -26);
      ctx.lineTo(-4 + side * 8 + s * 22, 0);
      ctx.stroke();
    }
    // Boots.
    ctx.fillStyle = '#4a2c14';
    for (const side of [-1, 1]) {
      const s = swing * side;
      ctx.beginPath();
      ctx.ellipse(-2 + side * 8 + s * 22, -4, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body: red plaid shirt under blue overall straps, leaning forward.
    ctx.save();
    ctx.translate(0, -78);
    ctx.rotate(lean);
    ctx.fillStyle = COLOURS.farmerShirt;
    ctx.beginPath();
    ctx.roundRect(-20, -22, 40, 48, 10);
    ctx.fill();
    // Plaid lines.
    ctx.strokeStyle = 'rgba(90, 20, 10, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, -8);
    ctx.lineTo(20, -8);
    ctx.moveTo(-20, 8);
    ctx.lineTo(20, 8);
    ctx.moveTo(-6, -22);
    ctx.lineTo(-6, 26);
    ctx.moveTo(8, -22);
    ctx.lineTo(8, 26);
    ctx.stroke();
    // Overall straps and bib.
    ctx.fillStyle = COLOURS.farmerOveralls;
    ctx.fillRect(-14, -22, 7, 26);
    ctx.fillRect(7, -22, 7, 26);
    ctx.fillRect(-16, 2, 32, 22);
    // Buttons.
    ctx.fillStyle = '#e8c93a';
    ctx.beginPath();
    ctx.arc(-10, 8, 2.5, 0, Math.PI * 2);
    ctx.arc(10, 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Back arm pumping.
    ctx.strokeStyle = COLOURS.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-14, -92);
    ctx.lineTo(-30 - swing * 10, -66);
    ctx.stroke();

    // Front arm: raised high, waving the carving knife.
    const armWave = caught ? -1.2 : Math.sin(this.runPhase * 0.5) * 0.15 - 0.5;
    ctx.save();
    ctx.translate(14, -94);
    ctx.rotate(armWave);
    ctx.strokeStyle = COLOURS.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(16, -14);
    ctx.stroke();
    // The carving knife: silver blade, dark handle, glinting.
    ctx.save();
    ctx.translate(16, -14);
    ctx.rotate(-0.7);
    ctx.fillStyle = COLOURS.knifeHandle;
    ctx.fillRect(-4, 0, 8, 14);
    ctx.fillStyle = COLOURS.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.lineTo(2, -30);
    ctx.lineTo(-2, -34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.lineTo(0, -26);
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Head: round, red-cheeked, moustached, furious.
    ctx.save();
    ctx.translate(4, -108);
    ctx.fillStyle = '#e8b184';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    // Moustache.
    ctx.fillStyle = '#5e3a1a';
    ctx.beginPath();
    ctx.ellipse(-6, 4, 7, 3, -0.2, 0, Math.PI * 2);
    ctx.ellipse(6, 4, 7, 3, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Angry brows and eyes.
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-9, -7);
    ctx.lineTo(-2, -4);
    ctx.moveTo(9, -7);
    ctx.lineTo(2, -4);
    ctx.stroke();
    ctx.fillStyle = '#1c1210';
    ctx.beginPath();
    ctx.arc(-5, -2, 1.8, 0, Math.PI * 2);
    ctx.arc(5, -2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat: wide brim and a domed crown, slightly askew.
    ctx.fillStyle = COLOURS.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -10, 24, 6, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -16, 13, 9, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6a2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -11, 13, 3, -0.08, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }
}
