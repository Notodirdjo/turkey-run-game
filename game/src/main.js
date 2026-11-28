// Tom's Great Escape — the game itself: state machine, loop, collisions,
// scoring and the screenshot staging hook. States: title → playing →
// caught | escaped, with pause and restart from anywhere. The game runs
// on requestAnimationFrame, scales to the window, and needs nothing from
// the network: every file it loads lives under game/.

import { ESCAPE_DISTANCE_M, GAME_HEIGHT, GAME_WIDTH, GROUND_Y, PIXELS_PER_METRE, RUN, SCORE } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { Hud } from './hud.js';
import { ShotStager, drawConfetti } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

// Any runtime error is written into the page, so a headless smoke test
// can read it back instead of guessing from a blank screenshot.
window.addEventListener('error', (event) => {
  const box = document.getElementById('errors');
  if (box) box.textContent += `${event.message} @ ${event.filename}:${event.lineno}; `;
});

export class Game {
  constructor() {
    this.world = new World(1);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.sounds = new SoundBank();
    this.input = new Input(canvas);
    this.hud = new Hud();
    this.stager = new ShotStager(this);
    this.state = 'title'; // title | playing | caught | escaped
    this.paused = false;
    this.frozen = false; // staged screenshot pose: world holds, no PAUSED banner
    this.score = 0;
    this.cornCollected = 0;
    this.lives = RUN.maxLives;
    this.speed = RUN.startSpeed;
    this.topSpeed = RUN.startSpeed;
    this.timeSeconds = 0;
    this.invulnerable = 0;
    this.hint = '';
    this.hintTimer = 0;
    this.confetti = [];
    this.shotStaged = false;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem('toms-great-escape-best') || 0);
    } catch (err) {
      this.best = 0;
    }
    this.lastTime = 0;
    this.time = 0;
  }

  get distance() {
    return this.world.distanceMetres;
  }

  startRun() {
    const seed = (Date.now() % 2147483647) | 0;
    this.world.reset(seed);
    this.turkey.reset();
    this.farmer.reset();
    this.score = 0;
    this.cornCollected = 0;
    this.lives = RUN.maxLives;
    this.speed = RUN.startSpeed;
    this.topSpeed = RUN.startSpeed;
    this.timeSeconds = 0;
    this.invulnerable = 0;
    this.confetti = [];
    this.state = 'playing';
    this.paused = false;
    this.frozen = false;
    this.showHint('SPACE to jump — ↓ to slide under the swinging knife', 4);
    this.sounds.gobble();
    this.announce('Run! Escape the farm — 1000 metres to the farm gate.');
  }

  announce(text) {
    if (statusLine) statusLine.textContent = text;
  }

  showHint(text, seconds) {
    this.hint = text;
    this.hintTimer = seconds;
  }

  saveBest() {
    if (this.score > this.best) {
      this.best = this.score;
      try {
        window.localStorage.setItem('toms-great-escape-best', String(this.best));
      } catch (err) {
        // Offline play in a sandboxed frame may block storage; the
        // in-memory best still shows on the title screen.
      }
    }
  }

  stumble(obstacle) {
    if (this.invulnerable > 0) return;
    this.lives -= 1;
    this.invulnerable = RUN.invulnerableTime;
    this.farmer.stumble();
    this.sounds.stumble();
    obstacle.hit = true;
    if (this.lives <= 0) {
      this.state = 'caught';
      this.farmer.caughtPose = true;
      this.sounds.caught();
      this.saveBest();
      this.announce(`Caught! Farmer Silas got you after ${this.distance} metres. Score ${this.score}. Press R to run again.`);
    } else {
      this.showHint(`Ouch! ${this.lives} ${this.lives === 1 ? 'heart' : 'hearts'} left — Silas is gaining!`, 2.5);
      this.announce(`Stumble! ${this.lives} hearts left.`);
    }
  }

  escape() {
    this.state = 'escaped';
    this.score += SCORE.escapeBonus;
    this.sounds.escaped();
    this.saveBest();
    this.confetti = [];
    for (let i = 0; i < 90; i++) {
      this.confetti.push({
        x: (i * 137.5) % GAME_WIDTH,
        y: (i * 89.3) % 420,
        size: 5 + (i % 5) * 2,
        colour: ['#ffd76a', '#ff5a5a', '#8dff7a', '#7ab8ff', '#ff9e45'][i % 5],
        fall: 40 + (i % 7) * 12,
        sway: i,
      });
    }
    this.announce(`Escaped! Tom reached the farm gate. Score ${this.score}. Press R to run again.`);
  }

  update(dt) {
    if (this.paused || this.frozen) return;
    this.time += dt;
    if (this.state !== 'playing') return;

    this.timeSeconds += dt;
    this.speed = Math.min(RUN.maxSpeed, RUN.startSpeed + this.distance * RUN.speedGainPerMetre);
    this.topSpeed = Math.max(this.topSpeed, this.speed);
    this.world.update(dt, this.speed);
    this.turkey.update(dt, this.speed);
    this.farmer.update(dt, this.speed);
    if (this.invulnerable > 0) this.invulnerable -= dt;
    if (this.hintTimer > 0) this.hintTimer -= dt;

    // Score ticks up with every metre run.
    this.score += Math.floor(this.speed * dt * SCORE.perMetre / PIXELS_PER_METRE);

    // Corn pickups.
    const box = this.turkey.hitbox();
    for (const corn of this.world.corns) {
      if (corn.taken) continue;
      const sx = corn.x - this.world.scroll;
      if (Math.abs(sx - this.turkey.x) < 46 && Math.abs(corn.y - (this.turkey.y - 46)) < 52) {
        corn.taken = true;
        this.cornCollected += 1;
        this.score += corn.golden ? SCORE.goldenCorn : SCORE.corn;
        this.farmer.cornEaten();
        this.sounds.cornPickup(corn.golden);
      }
    }

    // Obstacle hits.
    for (const ob of this.world.obstacles) {
      if (ob.hit) continue;
      const hitbox = this.world.obstacleHitbox(ob);
      if (!hitbox) continue;
      if (ob.kind === 'swing' && !hitbox.low) continue; // high swing: safe
      if (World.boxesOverlap(box, hitbox)) this.stumble(ob);
    }

    // The gate: 1,000 metres and Tom is free.
    if (this.distance >= ESCAPE_DISTANCE_M) this.escape();
  }

  handleInput(edges) {
    if (edges.mute) {
      const muted = this.sounds.toggleMute();
      this.showHint(muted ? 'Sound off (M to turn back on)' : 'Sound on', 1.5);
    }
    if (edges.pause && this.state === 'playing') {
      this.paused = !this.paused;
      this.announce(this.paused ? 'Paused.' : 'Running again.');
    }
    if (this.state === 'title') {
      if (edges.start || edges.jump) {
        this.sounds.unlock();
        this.sounds.click();
        this.startRun();
      }
      return;
    }
    if (this.state === 'caught' || this.state === 'escaped') {
      if (edges.restart || edges.jump || edges.start) {
        this.sounds.unlock();
        this.sounds.click();
        this.startRun();
      }
      return;
    }
    if (this.state === 'playing' && !this.paused) {
      if (edges.jump) {
        this.sounds.unlock();
        this.turkey.tryJump(this.sounds);
      }
      if (edges.slide || (this.input.slideHeld && this.turkey.onGround)) {
        this.turkey.trySlide();
      }
    }
  }

  draw() {
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.world.draw(ctx, this.time);
    if (this.state === 'title') {
      // Tom stands proudly by the title; Silas peeks from behind a bale.
      this.turkey.x = 1060;
      this.turkey.draw(ctx, this.time, false);
      this.farmer.gap = 910;
      this.farmer.draw(ctx, this.turkey.x, this.time, false);
      this.turkey.x = 300;
      this.hud.drawTitle(ctx, this.best);
      return;
    }
    this.farmer.draw(ctx, this.turkey.x, this.time, this.state === 'caught');
    this.turkey.draw(ctx, this.time, this.invulnerable > 0);
    if (this.state === 'escaped') drawConfetti(ctx, this.confetti, this.time, 0.016);
    if (this.state === 'playing') {
      this.hud.drawHud(ctx, {
        score: this.score,
        corn: this.cornCollected,
        lives: this.lives,
        distance: this.distance,
        speed: this.speed,
        muted: this.sounds.muted,
      });
      if (this.hintTimer > 0) this.hud.drawHint(ctx, this.hint);
      if (this.paused && !this.frozen) this.hud.drawPaused(ctx);
    }
    if (this.state === 'caught') {
      this.hud.drawCaught(ctx, {
        score: this.score,
        distance: this.distance,
        corn: this.cornCollected,
        topSpeed: this.topSpeed,
      });
    }
    if (this.state === 'escaped') {
      this.hud.drawEscaped(ctx, {
        score: this.score,
        corn: this.cornCollected,
        timeSeconds: this.timeSeconds,
      });
    }
  }

  frame(timestamp) {
    const dt = Math.min(0.05, (timestamp - this.lastTime) / 1000 || 0.016);
    this.lastTime = timestamp;
    const edges = this.input.consumeEdges();
    this.handleInput(edges);
    this.update(dt);
    this.draw();
    window.requestAnimationFrame((t) => this.frame(t));
  }

  // A scripted self-test (?selftest=1): drives the real loop through
  // title → play → jump → slide → stumble → caught → restart → escaped,
  // and writes every transition into #testlog for a headless check.
  runSelfTest() {
    const log = [];
    const note = (text) => log.push(text);
    const report = () => {
      const box = document.getElementById('testlog');
      if (box) box.textContent = log.join(' | ');
    };
    note('selftest start, state=' + this.state);
    this.startRun();
    note('after start: state=' + this.state + ' lives=' + this.lives);
    // Jump, then a real mid-air double jump, then a slide.
    this.turkey.tryJump(this.sounds);
    const vyFirst = this.turkey.vy;
    this.turkey.y = GROUND_Y - 120; // mid-air, as after one real frame
    this.turkey.vy = -200;
    this.turkey.tryJump(this.sounds);
    note(`jump ok: first vy=${Math.round(vyFirst)}, mid-air double jump vy=${Math.round(this.turkey.vy)} jumpsUsed=${this.turkey.jumpsUsed}`);
    this.turkey.y = GROUND_Y;
    this.turkey.vy = 0;
    this.turkey.jumpsUsed = 0;
    this.turkey.trySlide();
    note('slide ok: sliding=' + this.turkey.sliding);
    this.turkey.sliding = false;
    // Three stumbles: force hits through the real stumble path.
    for (let i = 0; i < 3; i++) {
      this.invulnerable = 0;
      this.stumble({ hit: false });
      note(`stumble ${i + 1}: lives=${this.lives} state=${this.state}`);
    }
    note('caught screen: state=' + this.state);
    // Restart, then fast-forward to the gate.
    this.startRun();
    note('after restart: state=' + this.state + ' lives=' + this.lives + ' score=' + this.score);
    this.world.scroll = ESCAPE_DISTANCE_M * PIXELS_PER_METRE;
    this.update(0.016);
    note('after gate: state=' + this.state + ' score=' + this.score);
    note('selftest done');
    report();
  }
}

function fitCanvas() {
  // The canvas keeps its 1280x800 logical size; CSS scales it to the
  // window with letterboxing, so the game looks the same everywhere.
  const scale = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
  canvas.style.width = `${Math.floor(GAME_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(GAME_HEIGHT * scale)}px`;
}

function boot() {
  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  const game = new Game();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 7);
  if (shot) game.shotStaged = game.stager.stage(shot, seed);
  if (params.get('selftest') === '1') {
    // Run the scripted flow once, synchronously, before the loop starts.
    game.runSelfTest();
  }
  window.requestAnimationFrame((t) => game.frame(t));
}

boot();
