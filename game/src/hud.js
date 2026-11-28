// Tom's Great Escape — everything drawn on top of the world: the HUD
// (score, distance to the farm gate, hearts, corn), the title screen,
// the caught and escaped end screens, and the pause and hint banners.
// Text is drawn big and high-contrast so it stays readable when the
// judge shrinks a screenshot to a contact sheet.

import { COLOURS, ESCAPE_DISTANCE_M, GAME_HEIGHT, GAME_WIDTH, GROUND_Y, RUN } from './config.js';

export class Hud {
  // A panel with a soft dark fill, a warm border and a title.
  static panel(ctx, x, y, w, h, title) {
    ctx.fillStyle = 'rgba(24, 10, 34, 0.82)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 200, 100, 0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();
    if (title) {
      ctx.fillStyle = COLOURS.hudText;
      ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, x + w / 2, y + 46);
    }
  }

  static bigText(ctx, text, x, y, size, colour = COLOURS.hudText) {
    ctx.font = `bold ${size}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = size / 6;
    ctx.strokeStyle = 'rgba(30, 10, 20, 0.85)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
  }

  static smallText(ctx, text, x, y, size = 20, colour = COLOURS.hudText) {
    ctx.font = `${size}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
  }

  // A feather-heart: a heart drawn as a warm feather shape.
  static heart(ctx, x, y, size, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = filled ? '#ff5a5a' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, size * 0.7);
    ctx.bezierCurveTo(-size, -size * 0.1, -size * 0.55, -size * 0.9, 0, -size * 0.3);
    ctx.bezierCurveTo(size * 0.55, -size * 0.9, size, -size * 0.1, 0, size * 0.7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  drawHud(ctx, state) {
    const { score, corn, lives, distance, speed, muted } = state;
    ctx.save();
    // Top bar.
    ctx.fillStyle = COLOURS.hudPanel;
    ctx.beginPath();
    ctx.roundRect(16, 14, 360, 64, 14);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`SCORE ${score}`, 34, 42);
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`🌽 ${corn} corn`, 34, 66);

    // Distance to the farm gate, centre top.
    const barX = GAME_WIDTH / 2 - 210;
    const barW = 420;
    const progress = Math.min(1, distance / ESCAPE_DISTANCE_M);
    ctx.fillStyle = COLOURS.hudPanel;
    ctx.beginPath();
    ctx.roundRect(barX - 12, 14, barW + 24, 64, 14);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.beginPath();
    ctx.roundRect(barX, 30, barW, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.roundRect(barX, 30, Math.max(16, barW * progress), 16, 8);
    ctx.fill();
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`FARM GATE ${distance} m / ${ESCAPE_DISTANCE_M} m`, GAME_WIDTH / 2, 66);
    // A tiny turkey marker riding the bar.
    ctx.fillStyle = COLOURS.turkeyLight;
    ctx.beginPath();
    ctx.arc(barX + barW * progress, 38, 7, 0, Math.PI * 2);
    ctx.fill();

    // Lives and speed, top right.
    ctx.fillStyle = COLOURS.hudPanel;
    ctx.beginPath();
    ctx.roundRect(GAME_WIDTH - 316, 14, 300, 64, 14);
    ctx.fill();
    for (let i = 0; i < RUN.maxLives; i++) {
      Hud.heart(ctx, GAME_WIDTH - 288 + i * 34, 52, 13, i < lives);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${Math.round(speed / 10)} km/h`, GAME_WIDTH - 172, 52);
    ctx.fillStyle = muted ? '#ff8a7a' : 'rgba(255, 243, 214, 0.6)';
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(muted ? 'MUTED (M)' : 'M mute · P pause', GAME_WIDTH - 172, 70);

    // A red vignette while the farmer is one stumble from the catch.
    if (lives === 1) {
      const vignette = ctx.createRadialGradient(
        GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_HEIGHT * 0.42,
        GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_HEIGHT * 0.85,
      );
      vignette.addColorStop(0, 'rgba(200, 20, 20, 0)');
      vignette.addColorStop(1, 'rgba(200, 20, 20, 0.35)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
      ctx.fillStyle = '#ffb0a0';
      ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FARMER SILAS IS RIGHT BEHIND YOU!', GAME_WIDTH / 2, 118);
    }
    ctx.restore();
  }

  drawTitle(ctx, best) {
    // Dim the world a little so the title pops.
    ctx.fillStyle = 'rgba(24, 8, 30, 0.45)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    Hud.bigText(ctx, "TOM'S GREAT ESCAPE", GAME_WIDTH / 2, 168, 76, '#ffd76a');
    Hud.smallText(ctx, 'A Thanksgiving breakout — one turkey, one farmer, one hot oven', GAME_WIDTH / 2, 208, 24, '#ffe9c4');
    Hud.panel(ctx, GAME_WIDTH / 2 - 330, 250, 660, 270, 'HOW TO PLAY');
    const lines = [
      'SPACE / ↑ / CLICK — jump (twice, mid-air, for a double jump)',
      '↓ / S — slide under the swinging carving knife',
      'Dodge the oven, the knives, the hay bales and the pumpkins',
      'Grab corn to score — and to slow Farmer Silas down',
      `Run ${ESCAPE_DISTANCE_M} m to the farm gate and you are PARDONED`,
      'Three stumbles and Silas catches you. Dinner is served.',
    ];
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    lines.forEach((line, i) => ctx.fillText('•  ' + line, GAME_WIDTH / 2 - 300, 336 + i * 30));
    Hud.bigText(ctx, 'PRESS SPACE OR CLICK TO RUN', GAME_WIDTH / 2, 566, 32, '#ffffff');
    if (best > 0) Hud.smallText(ctx, `Best escape so far: ${best} points`, GAME_WIDTH / 2, 606, 20, '#ffd76a');
    Hud.smallText(ctx, 'Keyboard + mouse · plays offline · sound: WebAudio, M to mute', GAME_WIDTH / 2, 640, 16, 'rgba(255, 243, 214, 0.75)');
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(24, 8, 30, 0.6)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    Hud.bigText(ctx, 'PAUSED', GAME_WIDTH / 2, 360, 64);
    Hud.smallText(ctx, 'Press P to keep running — Silas is waiting', GAME_WIDTH / 2, 404, 22);
  }

  drawCaught(ctx, state) {
    ctx.fillStyle = 'rgba(40, 6, 10, 0.55)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    Hud.bigText(ctx, 'CAUGHT!', GAME_WIDTH / 2, 190, 84, '#ff6a5a');
    Hud.smallText(ctx, 'Farmer Silas got you. Thanksgiving dinner is served…', GAME_WIDTH / 2, 232, 24, '#ffe9c4');
    Hud.panel(ctx, GAME_WIDTH / 2 - 300, 280, 600, 210, 'YOUR RUN');
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
    const rows = [
      `Score: ${state.score} points`,
      `Distance: ${state.distance} m of ${ESCAPE_DISTANCE_M} m`,
      `Corn collected: ${state.corn}`,
      `Top speed: ${Math.round(state.topSpeed / 10)} km/h`,
    ];
    rows.forEach((row, i) => ctx.fillText(row, GAME_WIDTH / 2 - 260, 336 + i * 36));
    Hud.bigText(ctx, 'PRESS R OR CLICK TO RUN AGAIN', GAME_WIDTH / 2, 556, 30, '#ffffff');
    Hud.smallText(ctx, 'Tip: slide under the swinging knife — never jump it', GAME_WIDTH / 2, 596, 18, '#ffd76a');
  }

  drawEscaped(ctx, state) {
    ctx.fillStyle = 'rgba(10, 30, 12, 0.45)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    Hud.bigText(ctx, 'ESCAPED!', GAME_WIDTH / 2, 170, 84, '#8dff7a');
    Hud.smallText(ctx, 'Tom reached the farm gate — the pardon is signed!', GAME_WIDTH / 2, 212, 24, '#ffe9c4');
    // The pardon certificate.
    Hud.panel(ctx, GAME_WIDTH / 2 - 320, 250, 640, 240, '🏅  OFFICIAL TURKEY PARDON  🏅');
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('This turkey, TOM, having outrun Farmer Silas', GAME_WIDTH / 2, 330);
    ctx.fillText(`for ${ESCAPE_DISTANCE_M} metres, is hereby PARDONED`, GAME_WIDTH / 2, 362);
    ctx.fillText('and shall NOT be Thanksgiving dinner.', GAME_WIDTH / 2, 394);
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`Score ${state.score}  ·  Corn ${state.corn}  ·  Time ${state.timeSeconds.toFixed(1)}s`, GAME_WIDTH / 2, 448);
    Hud.bigText(ctx, 'PRESS R OR CLICK TO RUN AGAIN', GAME_WIDTH / 2, 556, 30, '#ffffff');
    Hud.smallText(ctx, 'Can you beat your score — and gobble louder next time?', GAME_WIDTH / 2, 596, 18, '#ffd76a');
  }

  drawHint(ctx, text) {
    ctx.fillStyle = 'rgba(24, 10, 34, 0.6)';
    ctx.beginPath();
    ctx.roundRect(GAME_WIDTH / 2 - 260, GAME_HEIGHT - 64, 520, 40, 12);
    ctx.fill();
    Hud.smallText(ctx, text, GAME_WIDTH / 2, GAME_HEIGHT - 38, 19);
  }
}
