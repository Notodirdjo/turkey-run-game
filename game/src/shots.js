// Tom's Great Escape — staged screenshot scenes.
// ?shot=title|run|danger|escaped (with &seed=N) puts the game into a
// fixed, deterministic pose of its own live code, so a screenshot is a
// real render of the game and reproducible. Nothing here is a mock: the
// same world, turkey, farmer and HUD draw the staged scene.

import { COLOURS, ESCAPE_DISTANCE_M, GAME_HEIGHT, GAME_WIDTH, GROUND_Y, RUN } from './config.js';

// Where each staged scene parks the turkey and the world.
export const SHOTS = {
  title: { label: 'Title screen' },
  run: { label: 'Mid-run with HUD' },
  danger: { label: 'Near miss: swinging knife, one heart left' },
  escaped: { label: 'Escaped: the pardon' },
};

export class ShotStager {
  constructor(game) {
    this.game = game;
  }

  // Returns true when a shot was staged (the game then renders it frozen).
  stage(name, seed) {
    const g = this.game;
    g.world.reset(seed);
    g.turkey.reset();
    g.farmer.reset();
    g.score = 0;
    g.cornCollected = 0;
    g.lives = RUN.maxLives;
    g.timeSeconds = 0;
    g.frozen = false;
    g.paused = false;

    if (name === 'title') {
      g.state = 'title';
      // A quiet farmyard behind the title, a few obstacles in view.
      g.world.scroll = 900;
      g.world.spawnGroup(g.speed);
      g.world.obstacles[0].x = g.world.scroll + 900;
      g.turkey.x = 1060;
      return true;
    }

    if (name === 'run') {
      g.state = 'playing';
      g.frozen = true; // frozen mid-run for the camera, no PAUSED banner
      g.score = 1240;
      g.cornCollected = 14;
      g.world.scroll = 2600; // 65 m in
      g.speed = 430;
      // A hay bale to jump, a corn arc above it, the farmer trailing.
      g.world.obstacles = [
        { kind: 'hay', x: g.world.scroll + 760, w: 74, h: 64, hit: false },
        { kind: 'fence', x: g.world.scroll + 1120, w: 92, h: 78, hit: false },
      ];
      g.world.corns = [
        { x: g.world.scroll + 700, y: GROUND_Y - 150, golden: false, taken: false, bob: 0 },
        { x: g.world.scroll + 734, y: GROUND_Y - 186, golden: false, taken: false, bob: 0 },
        { x: g.world.scroll + 768, y: GROUND_Y - 196, golden: true, taken: false, bob: 0 },
        { x: g.world.scroll + 802, y: GROUND_Y - 186, golden: false, taken: false, bob: 0 },
        { x: g.world.scroll + 836, y: GROUND_Y - 150, golden: false, taken: false, bob: 0 },
      ];
      // Tom caught mid-jump over the bale, wings out.
      g.turkey.y = GROUND_Y - 120;
      g.turkey.vy = -320;
      g.turkey.jumpsUsed = 1;
      g.farmer.gap = 210;
      return true;
    }

    if (name === 'danger') {
      g.state = 'playing';
      g.frozen = true;
      g.score = 4860;
      g.cornCollected = 37;
      g.lives = 1; // one heart: the red vignette shows
      g.world.scroll = 14200; // 355 m in, speed up
      g.speed = 610;
      // The oven ahead, the swinging knife sweeping low right at Tom,
      // the farmer almost on his tail.
      g.world.obstacles = [
        { kind: 'oven', x: g.world.scroll + 1080, w: 118, h: 132, hit: false },
        { kind: 'swing', x: g.world.scroll + 330, w: 70, h: 150, phase: 1.2, swingSpeed: 2.4, hit: false },
        { kind: 'knife', x: g.world.scroll + 900, w: 56, h: 92, hit: false },
      ];
      g.world.corns = [
        { x: g.world.scroll + 700, y: GROUND_Y - 34, golden: false, taken: false, bob: 0 },
        { x: g.world.scroll + 740, y: GROUND_Y - 34, golden: false, taken: false, bob: 0 },
      ];
      // Tom sliding under the knife at the last moment.
      g.turkey.sliding = true;
      g.turkey.slideTimer = 0.4;
      g.farmer.gap = 90;
      g.farmer.lunge = 0.7;
      return true;
    }

    if (name === 'escaped') {
      g.state = 'escaped';
      g.score = 9850;
      g.cornCollected = 63;
      g.timeSeconds = 74.3;
      g.topSpeed = 700;
      g.world.scroll = ESCAPE_DISTANCE_M * 40;
      g.speed = 700;
      g.world.obstacles = [
        { kind: 'hay', x: g.world.scroll + 950, w: 74, h: 64, hit: false },
      ];
      g.turkey.x = 470;
      g.turkey.y = GROUND_Y - 40;
      g.turkey.vy = -200;
      g.confetti = [];
      for (let i = 0; i < 90; i++) {
        g.confetti.push({
          x: (i * 137.5) % GAME_WIDTH,
          y: (i * 89.3) % 420,
          size: 5 + (i % 5) * 2,
          colour: ['#ffd76a', '#ff5a5a', '#8dff7a', '#7ab8ff', '#ff9e45'][i % 5],
          fall: 40 + (i % 7) * 12,
          sway: i,
        });
      }
      return true;
    }

    return false;
  }
}

// Confetti for the escaped screen: coloured paper and autumn leaves
// drifting down over the pardon.
export function drawConfetti(ctx, confetti, time, dt) {
  for (const piece of confetti) {
    piece.y += piece.fall * dt;
    piece.x += Math.sin(time * 2 + piece.sway) * 24 * dt;
    if (piece.y > GAME_HEIGHT) {
      piece.y = -10;
      piece.x = (piece.x + 260) % GAME_WIDTH;
    }
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.sway + time);
    ctx.fillStyle = piece.colour;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
  void COLOURS;
}
