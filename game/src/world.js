// Tom's Great Escape — the farmyard at dusk: parallax sky, sun, barn,
// fence and cornfield, the dirt path, falling leaves, and everything Tom
// has to dodge: hay bales, fences, the hot oven, ground knives, swinging
// knives and rolling pumpkins, plus the corn that scores and slows the
// farmer. Spawning is seeded, so screenshots are reproducible.

import { COLOURS, GAME_HEIGHT, GAME_WIDTH, GROUND_Y, RUN, SCORE, SPAWN } from './config.js';

// A tiny seeded random generator: the same seed draws the same farm, so a
// screenshot taken with ?shot=run&seed=7 always shows the same scene.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(seed = 1) {
    this.random = mulberry32(seed);
    this.scroll = 0; // px of world travelled
    this.obstacles = []; // {kind, x, w, h, ...} in world coordinates
    this.corns = []; // {x, y, golden, taken}
    this.leaves = [];
    this.nextSpawnAt = SPAWN.firstObstacleAt;
    this.time = 0;
    for (let i = 0; i < 26; i++) {
      this.leaves.push({
        x: this.random() * GAME_WIDTH,
        y: this.random() * GAME_HEIGHT,
        size: 5 + this.random() * 7,
        speed: 22 + this.random() * 30,
        sway: this.random() * Math.PI * 2,
        colour: ['#e8862e', '#d94f30', '#e8b93a', '#a83232'][i % 4],
      });
    }
  }

  reset(seed = 1) {
    this.random = mulberry32(seed);
    this.scroll = 0;
    this.obstacles = [];
    this.corns = [];
    this.nextSpawnAt = SPAWN.firstObstacleAt;
    this.time = 0;
  }

  get distanceMetres() {
    return Math.floor(this.scroll / 40);
  }

  // ---- spawning ---------------------------------------------------------

  spawnGroup(speed) {
    const r = this.random;
    const x = this.scroll + GAME_WIDTH + 120;
    const roll = r();
    let kind;
    if (roll < 0.24) kind = 'hay';
    else if (roll < 0.44) kind = 'fence';
    else if (roll < 0.62) kind = 'oven';
    else if (roll < 0.78) kind = 'knife';
    else if (roll < 0.9) kind = 'swing';
    else kind = 'pumpkin';
    const gap = SPAWN.minGap + r() * (SPAWN.maxGap - SPAWN.minGap);
    this.nextSpawnAt = this.scroll + GAME_WIDTH + gap;

    const group = { kind, x };
    if (kind === 'hay') {
      group.w = 74;
      group.h = 64;
    } else if (kind === 'fence') {
      group.w = 92;
      group.h = 78;
    } else if (kind === 'oven') {
      group.w = 118;
      group.h = 132;
    } else if (kind === 'knife') {
      group.w = 56;
      group.h = 92;
    } else if (kind === 'swing') {
      group.w = 70;
      group.h = 150;
      group.phase = r() * Math.PI * 2;
      group.swingSpeed = 2.2 + r() * 0.8;
    } else {
      group.w = 64;
      group.h = 58;
      group.rollPhase = 0;
    }
    group.hit = false;
    this.obstacles.push(group);

    // A corn arc over (or just past) the obstacle, so jumping pays.
    if (r() < SPAWN.cornArcChance) {
      const golden = r() < SPAWN.goldenCornChance;
      const baseY = kind === 'oven' ? GROUND_Y - 190 : GROUND_Y - 130;
      for (let i = 0; i < 4; i++) {
        this.corns.push({
          x: x + 10 + i * 34,
          y: baseY - Math.sin((i / 3) * Math.PI) * 46,
          golden: golden && i === 2,
          taken: false,
          bob: r() * Math.PI * 2,
        });
      }
    }
    // A lone corn on the ground now and then, for the flat stretches.
    if (r() < 0.3) {
      this.corns.push({ x: x + 220, y: GROUND_Y - 34, golden: false, taken: false, bob: r() * Math.PI * 2 });
    }
  }

  update(dt, speed) {
    this.time += dt;
    this.scroll += speed * dt;
    if (this.scroll >= this.nextSpawnAt - GAME_WIDTH) this.spawnGroup(speed);
    for (const leaf of this.leaves) {
      leaf.y += leaf.speed * dt;
      leaf.x += Math.sin(this.time * 1.4 + leaf.sway) * 18 * dt;
      leaf.sway += dt * 0.4;
      if (leaf.y > GAME_HEIGHT + 12) {
        leaf.y = -12;
        leaf.x = this.random() * GAME_WIDTH;
      }
      if (leaf.x < -12) leaf.x = GAME_WIDTH + 12;
    }
    for (const ob of this.obstacles) {
      if (ob.kind === 'swing') ob.phase += ob.swingSpeed * dt;
      if (ob.kind === 'pumpkin') ob.rollPhase += dt * (speed / 32);
    }
    // Drop what is far behind.
    this.obstacles = this.obstacles.filter((ob) => ob.x - this.scroll > -220);
    this.corns = this.corns.filter((c) => !c.taken && c.x - this.scroll > -80);
  }

  // ---- collision --------------------------------------------------------

  // Returns the obstacle the turkey just hit, or null. The swinging knife
  // is only dangerous while it sweeps low; jumping it is never the answer.
  obstacleHitbox(ob) {
    const sx = ob.x - this.scroll;
    if (ob.kind === 'hay') return { x: sx - 34, y: GROUND_Y - 60, w: 68, h: 60 };
    if (ob.kind === 'fence') return { x: sx - 44, y: GROUND_Y - 74, w: 88, h: 74 };
    if (ob.kind === 'oven') return { x: sx - 56, y: GROUND_Y - 128, w: 112, h: 128 };
    if (ob.kind === 'knife') return { x: sx - 22, y: GROUND_Y - 88, w: 44, h: 88 };
    if (ob.kind === 'pumpkin') return { x: sx - 28, y: GROUND_Y - 54, w: 56, h: 54 };
    if (ob.kind === 'swing') {
      const angle = Math.sin(ob.phase) * 0.85;
      const bladeX = sx + Math.sin(angle) * 118;
      const bladeY = GROUND_Y - 150 + Math.cos(angle) * 118;
      // Only the blade hurts, and only while it hangs low.
      return { x: bladeX - 12, y: bladeY - 8, w: 24, h: 66, low: bladeY > GROUND_Y - 90 };
    }
    return null;
  }

  static boxesOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // ---- drawing ----------------------------------------------------------

  draw(ctx, time) {
    this.drawSky(ctx, time);
    this.drawBarnAndFence(ctx);
    this.drawGround(ctx);
    this.drawCornfield(ctx);
    for (const corn of this.corns) this.drawCorn(ctx, corn);
    for (const ob of this.obstacles) this.drawObstacle(ctx, ob);
    this.drawLeaves(ctx);
  }

  drawSky(ctx, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    gradient.addColorStop(0, COLOURS.skyTop);
    gradient.addColorStop(0.45, COLOURS.skyMid);
    gradient.addColorStop(0.8, COLOURS.skyLow);
    gradient.addColorStop(1, '#ffb347');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GAME_WIDTH, GROUND_Y + 4);

    // The low sun, big and warm, with a soft halo.
    const sunX = 960;
    const sunY = 470;
    const halo = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 220);
    halo.addColorStop(0, 'rgba(255, 190, 90, 0.75)');
    halo.addColorStop(1, 'rgba(255, 140, 60, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
    ctx.fillStyle = COLOURS.sunCore;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
    ctx.fill();

    // A few slow clouds, tinted pink by the dusk.
    ctx.fillStyle = 'rgba(255, 190, 170, 0.5)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 340 + time * 6) % (GAME_WIDTH + 300)) - 150;
      const cy = 90 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 90, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 50, cy + 8, 60, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Early stars pricking through the purple top of the sky.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 24; i++) {
      const sx = (i * 197.3) % GAME_WIDTH;
      const sy = (i * 89.7) % 150;
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.8 + i));
      ctx.globalAlpha = twinkle * 0.8;
      ctx.fillRect(sx, sy, 2.5, 2.5);
    }
    ctx.globalAlpha = 1;
  }

  drawBarnAndFence(ctx) {
    // The barn sits far back, barely moving: parallax layer one.
    const barnX = 150 - (this.scroll * 0.06) % 1600;
    ctx.save();
    ctx.translate(barnX, 0);
    ctx.fillStyle = COLOURS.barnRed;
    ctx.fillRect(0, 420, 240, 150);
    ctx.fillStyle = COLOURS.barnRoof;
    ctx.beginPath();
    ctx.moveTo(-16, 424);
    ctx.lineTo(120, 340);
    ctx.lineTo(256, 424);
    ctx.closePath();
    ctx.fill();
    // White trim and the big barn door.
    ctx.strokeStyle = 'rgba(255, 240, 220, 0.8)';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 420, 240, 150);
    ctx.fillStyle = '#5e1f1f';
    ctx.fillRect(92, 470, 56, 100);
    ctx.strokeStyle = 'rgba(255, 240, 220, 0.8)';
    ctx.beginPath();
    ctx.moveTo(120, 470);
    ctx.lineTo(120, 570);
    ctx.stroke();
    // Hayloft window, glowing warm.
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(104, 400, 32, 28);
    ctx.restore();

    // A second, smaller barn far to the right.
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.translate(barnX + 900, 40);
    ctx.scale(0.7, 0.7);
    ctx.fillStyle = COLOURS.barnRed;
    ctx.fillRect(0, 420, 240, 150);
    ctx.fillStyle = COLOURS.barnRoof;
    ctx.beginPath();
    ctx.moveTo(-16, 424);
    ctx.lineTo(120, 340);
    ctx.lineTo(256, 424);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // The fence line: parallax layer two, posts and two rails.
    ctx.strokeStyle = COLOURS.fenceBrown;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const offset = this.scroll * 0.35 % 130;
    for (let x = -offset; x < GAME_WIDTH + 130; x += 130) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y - 58);
      ctx.lineTo(x, GROUND_Y - 4);
      ctx.stroke();
    }
    ctx.lineWidth = 5;
    for (const railY of [GROUND_Y - 50, GROUND_Y - 26]) {
      ctx.beginPath();
      ctx.moveTo(0, railY);
      ctx.lineTo(GAME_WIDTH, railY);
      ctx.stroke();
    }
  }

  drawGround(ctx) {
    // Grass strip, then the dirt path Tom runs on.
    ctx.fillStyle = COLOURS.grassDark;
    ctx.fillRect(0, GROUND_Y, GAME_WIDTH, GAME_HEIGHT - GROUND_Y);
    ctx.fillStyle = COLOURS.grassLight;
    ctx.fillRect(0, GROUND_Y, GAME_WIDTH, 14);
    // The dirt path with a moving dashed centre line.
    ctx.fillStyle = COLOURS.dirt;
    ctx.beginPath();
    ctx.ellipse(GAME_WIDTH / 2, GROUND_Y + 86, GAME_WIDTH * 0.62, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.dirtDark;
    const dashOffset = this.scroll % 90;
    for (let x = -dashOffset; x < GAME_WIDTH; x += 90) {
      ctx.beginPath();
      ctx.ellipse(x, GROUND_Y + 86, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass tufts and pebbles scrolling past.
    ctx.strokeStyle = COLOURS.grassLight;
    ctx.lineWidth = 3;
    const tuftOffset = this.scroll % 170;
    for (let x = -tuftOffset; x < GAME_WIDTH; x += 170) {
      const tx = x + ((x * 37) % 60);
      ctx.beginPath();
      ctx.moveTo(tx, GROUND_Y + 26);
      ctx.lineTo(tx - 6, GROUND_Y + 10);
      ctx.moveTo(tx, GROUND_Y + 26);
      ctx.lineTo(tx + 6, GROUND_Y + 10);
      ctx.stroke();
    }
  }

  drawCornfield(ctx) {
    // Corn stalks in the mid-ground, swaying gently, behind the path.
    const offset = this.scroll * 0.55 % 90;
    for (let x = -offset; x < GAME_WIDTH + 90; x += 90) {
      const sway = Math.sin(this.time * 1.2 + x * 0.05) * 6;
      const baseY = GROUND_Y + 4;
      ctx.strokeStyle = COLOURS.cornHusk;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + sway, baseY - 60, x + sway * 1.6, baseY - 110);
      ctx.stroke();
      // Leaves.
      ctx.fillStyle = '#4c7a33';
      ctx.beginPath();
      ctx.ellipse(x - 12, baseY - 60, 16, 6, -0.5, 0, Math.PI * 2);
      ctx.ellipse(x + 14, baseY - 84, 16, 6, 0.5, 0, Math.PI * 2);
      ctx.fill();
      // A cob on every other stalk.
      if (Math.floor((x + offset) / 90) % 2 === 0) {
        ctx.fillStyle = COLOURS.cornGold;
        ctx.beginPath();
        ctx.ellipse(x + sway, baseY - 88, 7, 14, 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawCorn(ctx, corn) {
    const sx = corn.x - this.scroll;
    if (sx < -40 || sx > GAME_WIDTH + 40) return;
    const bobY = corn.y + Math.sin(this.time * 3 + corn.bob) * 5;
    ctx.save();
    ctx.translate(sx, bobY);
    if (corn.golden) {
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
      glow.addColorStop(0, 'rgba(255, 220, 90, 0.55)');
      glow.addColorStop(1, 'rgba(255, 220, 90, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-34, -34, 68, 68);
    }
    ctx.rotate(0.5);
    // Husk leaves.
    ctx.fillStyle = COLOURS.cornHusk;
    ctx.beginPath();
    ctx.ellipse(-10, 4, 12, 5, -0.7, 0, Math.PI * 2);
    ctx.ellipse(10, 4, 12, 5, 0.7, 0, Math.PI * 2);
    ctx.fill();
    // The cob.
    ctx.fillStyle = corn.golden ? '#ffd94a' : COLOURS.cornGold;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    // Kernel rows.
    ctx.strokeStyle = 'rgba(160, 110, 20, 0.7)';
    ctx.lineWidth = 1.5;
    for (let r = -1; r <= 1; r++) {
      ctx.beginPath();
      ctx.moveTo(r * 5, -13);
      ctx.lineTo(r * 5, 13);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawObstacle(ctx, ob) {
    const sx = ob.x - this.scroll;
    if (sx < -220 || sx > GAME_WIDTH + 220) return;
    ctx.save();
    ctx.translate(sx, 0);
    if (ob.kind === 'hay') this.drawHay(ctx);
    else if (ob.kind === 'fence') this.drawFenceObstacle(ctx);
    else if (ob.kind === 'oven') this.drawOven(ctx);
    else if (ob.kind === 'knife') this.drawGroundKnife(ctx);
    else if (ob.kind === 'swing') this.drawSwingingKnife(ctx, ob);
    else if (ob.kind === 'pumpkin') this.drawPumpkin(ctx, ob);
    ctx.restore();
  }

  drawHay(ctx) {
    ctx.fillStyle = '#d9a83c';
    ctx.beginPath();
    ctx.arc(0, GROUND_Y - 32, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87c1e';
    ctx.lineWidth = 3;
    for (let r = 10; r <= 30; r += 10) {
      ctx.beginPath();
      ctx.arc(0, GROUND_Y - 32, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Loose straws sticking out.
    ctx.strokeStyle = '#e8c95a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI + (i / 6) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 34, GROUND_Y - 32 + Math.sin(a) * 34);
      ctx.lineTo(Math.cos(a) * 44, GROUND_Y - 32 + Math.sin(a) * 44);
      ctx.stroke();
    }
  }

  drawFenceObstacle(ctx) {
    ctx.fillStyle = COLOURS.fenceBrown;
    for (const px of [-40, 0, 40]) {
      ctx.beginPath();
      ctx.roundRect(px - 7, GROUND_Y - 78, 14, 78, 5);
      ctx.fill();
      // Pointed post tops.
      ctx.beginPath();
      ctx.moveTo(px - 7, GROUND_Y - 78);
      ctx.lineTo(px, GROUND_Y - 90);
      ctx.lineTo(px + 7, GROUND_Y - 78);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(-52, GROUND_Y - 66, 104, 9);
    ctx.fillRect(-52, GROUND_Y - 38, 104, 9);
  }

  drawOven(ctx) {
    // The farmhouse oven, still hot: cream enamel, a glowing round door
    // and a chimney puffing smoke. The thing Tom is running from.
    ctx.fillStyle = COLOURS.ovenCream;
    ctx.beginPath();
    ctx.roundRect(-58, GROUND_Y - 128, 116, 128, 14);
    ctx.fill();
    ctx.strokeStyle = COLOURS.ovenTrim;
    ctx.lineWidth = 4;
    ctx.stroke();
    // Chimney with smoke puffs.
    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(28, GROUND_Y - 158, 22, 34);
    ctx.fillStyle = 'rgba(220, 220, 220, 0.65)';
    for (let i = 0; i < 3; i++) {
      const puffY = GROUND_Y - 172 - i * 16 - (this.time * 22 % 16);
      ctx.beginPath();
      ctx.arc(39 + Math.sin(this.time + i) * 6, puffY, 8 + i * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // The round oven door, glowing orange inside.
    const glow = ctx.createRadialGradient(0, GROUND_Y - 72, 4, 0, GROUND_Y - 72, 34);
    glow.addColorStop(0, '#ffdf6b');
    glow.addColorStop(0.6, '#ff7a2a');
    glow.addColorStop(1, '#c23b1e');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, GROUND_Y - 72, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLOURS.ovenTrim;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, GROUND_Y - 72, 30, 0, Math.PI * 2);
    ctx.stroke();
    // Door handle and heat waves.
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, GROUND_Y - 100);
    ctx.lineTo(14, GROUND_Y - 100);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 140, 60, 0.7)';
    ctx.lineWidth = 2;
    for (const hx of [-24, 0, 24]) {
      ctx.beginPath();
      ctx.moveTo(hx, GROUND_Y - 132);
      ctx.quadraticCurveTo(hx + 6, GROUND_Y - 142, hx, GROUND_Y - 152);
      ctx.stroke();
    }
    // Little legs and a warning star.
    ctx.fillStyle = COLOURS.ovenTrim;
    ctx.fillRect(-50, GROUND_Y - 6, 10, 6);
    ctx.fillRect(40, GROUND_Y - 6, 10, 6);
  }

  drawGroundKnife(ctx) {
    // A carving knife stabbed blade-down into the dirt, leaning at Tom.
    ctx.save();
    ctx.translate(0, GROUND_Y - 44);
    ctx.rotate(0.5);
    ctx.fillStyle = COLOURS.knifeHandle;
    ctx.beginPath();
    ctx.roundRect(-7, -52, 14, 26, 5);
    ctx.fill();
    ctx.fillStyle = COLOURS.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-8, -26);
    ctx.lineTo(8, -26);
    ctx.lineTo(3, 46);
    ctx.lineTo(-1, 52);
    ctx.lineTo(-5, 46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-4, -20);
    ctx.lineTo(-1, 40);
    ctx.stroke();
    ctx.restore();
    // A little dirt mound where it struck.
    ctx.fillStyle = COLOURS.dirtDark;
    ctx.beginPath();
    ctx.ellipse(0, GROUND_Y - 2, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSwingingKnife(ctx, ob) {
    // A knife on a rope from a wooden beam: it sweeps in an arc and is
    // only dangerous while it hangs low. Slide under it, never jump it.
    const angle = Math.sin(ob.phase) * 0.85;
    const beamY = GROUND_Y - 150;
    ctx.strokeStyle = '#6e4525';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-46, beamY - 26);
    ctx.lineTo(46, beamY - 26);
    ctx.stroke();
    for (const px of [-40, 40]) {
      ctx.fillStyle = '#6e4525';
      ctx.fillRect(px - 5, beamY - 26, 10, 30);
    }
    const bladeX = Math.sin(angle) * 118;
    const bladeY = beamY + Math.cos(angle) * 118;
    // Rope.
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, beamY - 22);
    ctx.lineTo(bladeX, bladeY - 30);
    ctx.stroke();
    // Knife, hanging point-down.
    ctx.save();
    ctx.translate(bladeX, bladeY - 28);
    ctx.rotate(angle * 0.4);
    ctx.fillStyle = COLOURS.knifeHandle;
    ctx.beginPath();
    ctx.roundRect(-6, -14, 12, 20, 4);
    ctx.fill();
    ctx.fillStyle = COLOURS.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-7, 6);
    ctx.lineTo(7, 6);
    ctx.lineTo(2, 44);
    ctx.lineTo(-2, 48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3, 10);
    ctx.lineTo(0, 38);
    ctx.stroke();
    ctx.restore();
    // A faint "danger zone" arc so players can read the swing.
    ctx.strokeStyle = 'rgba(255, 80, 60, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(0, beamY - 22, 118, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawPumpkin(ctx, ob) {
    // A pumpkin rolling toward Tom: jump it before it bumps him.
    const rot = ob.rollPhase;
    ctx.save();
    ctx.translate(0, GROUND_Y - 30);
    ctx.rotate(rot);
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85c14';
    ctx.lineWidth = 3;
    for (const off of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.ellipse(off, 0, 8, 27, 0, 0, Math.PI);
      ctx.stroke();
    }
    // Stem.
    ctx.strokeStyle = '#4c7a33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.quadraticCurveTo(6, -36, 12, -34);
    ctx.stroke();
    ctx.restore();
  }

  drawLeaves(ctx) {
    for (const leaf of this.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.sway);
      ctx.fillStyle = leaf.colour;
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
